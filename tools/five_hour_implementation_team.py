#!/usr/bin/env python3
"""Bounded AI implementation loop for FOURTH CLAUSE.

The model may propose unified diffs only for a narrow allowlist. Every patch is
validated with git apply --check and the repository's structural validator.
This does not replace Unity Editor compilation or device testing.
"""
from __future__ import annotations
import json, os, re, subprocess, sys, time, urllib.error, urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path.cwd()
MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
DURATION = int(os.getenv("TEAM_DURATION_SECONDS", "18000"))
INTERVAL = int(os.getenv("TEAM_INTERVAL_SECONDS", "1500"))
MAX_PATCH_BYTES = 120_000
MAX_FILES = 8
ALLOWED_PREFIXES = ("UnityProject/Assets/Scripts/", "docs/")
DENIED_PARTS = ("/Editor/", "/Plugins/", "/StreamingAssets/", "/Resources/")
OUT = ROOT / "ai-team-session"
OUT.mkdir(exist_ok=True)

def run(args, **kw):
    return subprocess.run(args, cwd=ROOT, text=True, capture_output=True, **kw)

def api(messages: list[dict], key: str) -> str:
    payload = json.dumps({"model": MODEL, "temperature": 0.1, "messages": messages}).encode()
    req = urllib.request.Request("https://api.openai.com/v1/chat/completions", data=payload,
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=180) as response:
            data = json.loads(response.read().decode())
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode(errors="replace")[:3000]
        raise RuntimeError(f"OpenAI HTTP {exc.code}: {detail}") from exc
    return data["choices"][0]["message"]["content"].strip()

def repo_context() -> str:
    paths = [
        "docs/AI_DEVELOPMENT_TEAM.md",
        "UnityProject/Assets/Scripts/RuntimeBootstrap.cs",
        "UnityProject/Assets/Scripts/ThirdPersonMotor.cs",
        "UnityProject/Assets/Scripts/ThirdPersonCamera.cs",
    ]
    chunks = []
    for rel in paths:
        p = ROOT / rel
        if p.exists():
            chunks.append(f"\n--- {rel} ---\n{p.read_text(encoding='utf-8')[:14000]}")
    return "\n".join(chunks)

def extract_patch(text: str) -> str:
    match = re.search(r"```diff\s*(.*?)\s*```", text, re.S)
    if match:
        return match.group(1).strip() + "\n"
    if text.lstrip().startswith("diff --git "):
        return text.strip() + "\n"
    return ""

def validate_paths(patch: str) -> None:
    if len(patch.encode()) > MAX_PATCH_BYTES:
        raise ValueError("Patch exceeds 120 KB.")
    paths = re.findall(r"^(?:\+\+\+|---) [ab]/(.+)$", patch, re.M)
    unique = set(paths)
    if not unique:
        raise ValueError("No standard unified-diff file paths found.")
    if len(unique) > MAX_FILES:
        raise ValueError(f"Patch touches more than {MAX_FILES} files.")
    for path in unique:
        if not path.startswith(ALLOWED_PREFIXES):
            raise ValueError(f"Path outside allowlist: {path}")
        if any(part in path for part in DENIED_PARTS) or ".." in Path(path).parts:
            raise ValueError(f"Blocked path: {path}")
        if path.endswith((".unity", ".prefab", ".asset", ".meta", ".asmdef")):
            raise ValueError(f"Unity serialized/config asset edits require a human: {path}")

def main() -> int:
    key = os.getenv("OPENAI_API_KEY")
    task = os.getenv("TEAM_TASK", "").strip()
    if not key or not task:
        print("OPENAI_API_KEY and TEAM_TASK are required.")
        return 2
    started = time.monotonic()
    deadline = started + DURATION
    cycle = 0
    records = []
    context = repo_context()

    while time.monotonic() < deadline:
        cycle += 1
        print(f"Implementation cycle {cycle}: running five specialist reviews before implementation.", flush=True)
        specialist_env = os.environ.copy()
        specialist_env["TEAM_TASK"] = task + f"\nImplementation cycle {cycle}: review current repository state and identify the single safest high-value change."
        specialist_run = run([sys.executable, "tools/ai_team_dispatcher.py"], env=specialist_env)
        specialist_report_path = ROOT / "team-review.md"
        specialist_report = specialist_report_path.read_text(encoding="utf-8") if specialist_report_path.exists() else "No specialist report was produced."
        if re.search(r"HTTP Error 429|insufficient_quota|quota exceeded|billing hard limit", specialist_report, re.IGNORECASE):
            records.append(f"## Cycle {cycle}\n\nSpecialist team stopped because the API quota/rate limit is blocked.\n\n{specialist_report[:4000]}")
            break
        print(f"Specialist review completed with exit code {specialist_run.returncode}.", flush=True)
        prompt = (
            "You are the implementation lead for FOURTH CLAUSE Part One, Unity 6 URP, PC and Android. "
            "Inspect the supplied repository context and the five specialist reviews. Implement exactly one small, useful, safe source change for the task. "
            "Return ONLY a unified git diff inside a diff code fence, or the exact text NO_SAFE_CHANGE if no safe change can be justified. "
            "Never edit scenes, prefabs, .asset, .meta, packages, project settings, workflows, secrets, or files outside UnityProject/Assets/Scripts/ and docs/. "
            "Do not add dependencies. Preserve existing architecture and compile compatibility. Do not claim tests were run. "
            "Include only complete, coherent changes; do not use placeholders.\n"
            f"Cycle: {cycle}\nTask: {task}\n\nFive specialist reviews:\n{specialist_report[:18000]}\n\nCurrent context:\n{context}"
        )
        try:
            answer = api([
                {"role":"system","content":"Return a minimal, valid unified diff or NO_SAFE_CHANGE. Never include shell commands."},
                {"role":"user","content":prompt}
            ], key)
            patch = extract_patch(answer)
            if not patch:
                status = "NO_SAFE_CHANGE" if "NO_SAFE_CHANGE" in answer else "NO_VALID_DIFF"
                record = f"## Cycle {cycle}\n\n{status}\n\n{answer[:5000]}\n"
            else:
                validate_paths(patch)
                patch_file = OUT / f"cycle-{cycle:02d}.patch"
                patch_file.write_text(patch, encoding="utf-8")
                check = run(["git", "apply", "--check", str(patch_file)])
                if check.returncode:
                    raise RuntimeError("git apply --check rejected patch: " + check.stderr[:2500])
                applied = run(["git", "apply", str(patch_file)])
                if applied.returncode:
                    raise RuntimeError("git apply failed: " + applied.stderr[:2500])
                validation = run([sys.executable, "tools/validate_unity_project.py"])
                report = ROOT / "unity-structural-report.md"
                report_text = report.read_text(encoding="utf-8") if report.exists() else validation.stdout
                if validation.returncode:
                    run(["git", "apply", "--reverse", str(patch_file)])
                    raise RuntimeError("Structural validation failed; patch was reverted.\n" + report_text[:4000])
                diffstat = run(["git", "diff", "--stat"]).stdout
                record = f"## Cycle {cycle}\n\nPatch applied and structural validation passed.\n\n{diffstat}\n\n{report_text[:4000]}\n"
                context = repo_context()
        except Exception as exc:
            record = f"## Cycle {cycle}\n\nFAILED: {exc}\n"
            if "HTTP 429" in str(exc) or "insufficient_quota" in str(exc).lower():
                records.append(record)
                break
        records.append(record)
        (OUT / "IMPLEMENTATION-LOG.md").write_text(
            "# FOURTH CLAUSE — Implementation session\n\n"
            f"Task: {task}\nModel: {MODEL}\n\n" + "\n".join(records),
            encoding="utf-8"
        )
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            break
        time.sleep(min(INTERVAL, remaining))

    # Only commit source/docs changes that survived validation.
    run(["git", "config", "user.name", "github-actions[bot]"])
    run(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])
    staged = run(["git", "add", "--", "UnityProject/Assets/Scripts", "docs"])
    if staged.returncode:
        print(staged.stderr)
        return 1
    staged_diff = run(["git", "diff", "--cached", "--quiet"])
    if staged_diff.returncode == 1:
        commit = run(["git", "commit", "-m", "AI team: validated implementation session"])
        if commit.returncode:
            print(commit.stdout, commit.stderr)
            return 1
        push = run(["git", "push", "-u", "origin", "HEAD"])
        if push.returncode:
            print(push.stderr)
            return 1
    elif staged_diff.returncode == 0:
        print("No source changes passed validation; nothing was committed.")
    else:
        print(staged_diff.stderr)
        return 1
    print(f"Finished {cycle} implementation cycles.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
