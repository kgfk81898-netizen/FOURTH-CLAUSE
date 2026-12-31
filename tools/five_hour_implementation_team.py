#!/usr/bin/env python3
"""Guarded AI implementation loop. Only allowlisted source/docs diffs are applied."""
from __future__ import annotations
import os, re, subprocess, sys, time
from pathlib import Path
from ai_provider import chat_completion

ROOT = Path.cwd()
DURATION = int(os.getenv("TEAM_DURATION_SECONDS", "18000"))
INTERVAL = int(os.getenv("TEAM_INTERVAL_SECONDS", "1500"))
MAX_PATCH_BYTES = 120_000
MAX_FILES = 8
ALLOWED_PREFIXES = ("UnityProject/Assets/Scripts/", "UnityProject/Assets/Scenes/", "UnityProject/Assets/Prefabs/", "UnityProject/Assets/Art/", "docs/")
DENIED_PARTS = ("/Editor/", "/Plugins/", "/StreamingAssets/", "/Resources/")
OUT = ROOT / "ai-team-session"
OUT.mkdir(exist_ok=True)

def run(args, **kw):
    return subprocess.run(args, cwd=ROOT, text=True, capture_output=True, **kw)

def repo_context() -> str:
    paths = [
        "docs/AI_DEVELOPMENT_TEAM.md",
        "docs/VISUAL-REFERENCE-PACK.md",
        "docs/WASHINGTON-FULL-CITY-WORLD-ADDENDUM.md",
        "UnityProject/Assets/Scripts/RuntimeBootstrap.cs",
        "UnityProject/Assets/Scripts/ThirdPersonMotor.cs",
        "UnityProject/Assets/Scripts/ThirdPersonCamera.cs",
        "UnityProject/Assets/Scenes/Main.unity",
        "docs/CITY-WORLD-BUILD-PLAN.md",
    ]
    chunks = []
    for rel in paths:
        path = ROOT / rel
        if path.exists():
            chunks.append(f"\n--- {rel} ---\n{path.read_text(encoding='utf-8')[:14000]}")
    return "\n".join(chunks)

def extract_patch(answer: str) -> str:
    match = re.search(r"```diff\s*(.*?)\s*```", answer, re.S)
    if match:
        return match.group(1).strip() + "\n"
    if answer.lstrip().startswith("diff --git "):
        return answer.strip() + "\n"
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
        if not path.endswith((".cs", ".unity", ".prefab", ".asset", ".meta", ".md", ".json", ".txt")):
            raise ValueError(f"Unsupported generated file type: {path}")

def write_log(task: str, records: list[str]) -> None:
    (OUT / "IMPLEMENTATION-LOG.md").write_text(
        "# FOURTH CLAUSE — Implementation session\n\n"
        f"Task: {task}\nPrimary provider: {os.getenv('AI_PRIMARY_PROVIDER','gemini')}\n"
        f"Fallback provider: {os.getenv('AI_FALLBACK_PROVIDER','none')}\n\n"
        + "\n".join(records), encoding="utf-8")

def main() -> int:
    if not any(os.getenv(name) for name in ("GEMINI_API_KEY", "DEEPSEEK_API_KEY", "OPENAI_API_KEY")):
        print("No AI provider key is configured. Add GEMINI_API_KEY or OPENAI_API_KEY.")
        return 2
    task = os.getenv("TEAM_TASK", "").strip()
    if not task:
        task = "Review the FOURTH CLAUSE development backlog and implement one safe, verifiable improvement."
    records = []
    print("Preflight: checking primary AI provider credentials and response.", flush=True)
    try:
        preflight_answer, preflight_provider = chat_completion([
            {"role": "system", "content": "Reply with exactly READY."},
            {"role": "user", "content": "Provider connectivity check. Reply READY."},
        ], timeout=max(30, int(os.getenv("AI_REQUEST_TIMEOUT_SECONDS", "300"))))
        if "READY" not in preflight_answer.upper():
            raise RuntimeError(f"Provider preflight returned an unexpected response from {preflight_provider}.")
        print(f"Preflight passed: {preflight_provider} responded.", flush=True)
    except Exception as exc:
        records.append(f"## Provider preflight failed\n\n{exc}")
        write_log(task, records)
        print(f"Provider preflight failed; stopping before specialist calls: {exc}", flush=True)
        return 2
    deadline = time.monotonic() + DURATION
    cycle = 0
    context = repo_context()
    while time.monotonic() < deadline:
        cycle += 1
        print(f"Implementation cycle {cycle}: specialist review then guarded implementation.", flush=True)
        specialist_env = os.environ.copy()
        specialist_env["TEAM_TASK"] = task + f"\nCycle {cycle}: identify the single safest high-value change."
        print(f"Cycle {cycle}: launching five specialist reviews (request timeout {os.getenv('AI_REQUEST_TIMEOUT_SECONDS', '300')}s; retries {os.getenv('AI_MAX_RETRIES', '2')}).", flush=True)
        # Inherit stdout/stderr so GitHub Actions shows per-agent progress live.
        specialist_run = subprocess.run(
            [sys.executable, "tools/ai_team_dispatcher.py"],
            cwd=ROOT, text=True, env=specialist_env,
        )
        report_path = ROOT / "team-review.md"
        report = report_path.read_text(encoding="utf-8") if report_path.exists() else "No specialist report was produced."
        if specialist_run.returncode != 0:
            record = (
                f"## Cycle {cycle} — specialist review incomplete\n\n"
                f"Dispatcher exit code: {specialist_run.returncode}\n"
                f"All five specialist reviews are required before implementation.\n\n"
                f"Report:\n{report[:10000]}"
            )
            records.append(record)
            write_log(task, records)
            print("Specialist gate failed: refusing implementation because all five reviews did not succeed.", flush=True)
            return 2
        prompt = (
            "You are the implementation lead for FOURTH CLAUSE Part One, Unity 6 URP, PC and Android. "
            "Use the five specialist reviews and repository context. Implement exactly one small, useful, safe source change. "
            "Return ONLY a unified git diff inside a diff code fence, or the exact text NO_SAFE_CHANGE. "
            "You MAY edit Unity C# scripts, Main.unity, prefabs, art-side text/config assets, their required .meta files, and docs. "
            "For every new or moved Unity asset, include a valid matching .meta file and preserve GUID references. "
            "Prioritize building the explorable Washington city: street network, blocks, building placement, lighting, "
            "landmarks, traffic/pedestrian systems and streaming/performance. Use procedural runtime generation when "
            "binary art assets cannot be produced as text. Never fabricate downloaded models or claim assets exist. "
            "Do not edit packages, project settings, workflows, secrets, or files outside the allowlist. Preserve architecture. "
            "Do not claim tests were run. No placeholders.\n"
            f"Cycle: {cycle}\nTask: {task}\n\nSpecialist reviews:\n{report[:18000]}\n\nRepository context:\n{context}"
        )
        try:
            answer, provider = chat_completion([
                {"role":"system","content":"Return a minimal valid unified diff or NO_SAFE_CHANGE. Never include shell commands."},
                {"role":"user","content":prompt},
            ], timeout=max(30, int(os.getenv("AI_REQUEST_TIMEOUT_SECONDS", "300"))))
            patch = extract_patch(answer)
            if not patch:
                record = f"## Cycle {cycle} ({provider})\n\n{answer[:5000]}\n"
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
                report_file = ROOT / "unity-structural-report.md"
                validation_text = report_file.read_text(encoding="utf-8") if report_file.exists() else validation.stdout
                if validation.returncode:
                    run(["git", "apply", "--reverse", str(patch_file)])
                    raise RuntimeError("Structural validation failed; patch reverted.\n" + validation_text[:4000])
                record = f"## Cycle {cycle} ({provider})\n\nPatch applied; structural validation passed.\n\n{run(['git','diff','--stat']).stdout}\n{validation_text[:4000]}"
                context = repo_context()
        except Exception as exc:
            record = f"## Cycle {cycle}\n\nFAILED: {exc}\n"
            if "429" in str(exc) or "quota" in str(exc).lower():
                records.append(record)
                write_log(task, records)
                break
        records.append(record)
        write_log(task, records)
        sleep_for = max(0, min(INTERVAL, deadline - time.monotonic()))
        print(f"Cycle {cycle} saved. Next implementation cycle in {int(sleep_for)} seconds.", flush=True)
        time.sleep(sleep_for)
    run(["git", "config", "user.name", "github-actions[bot]"])
    run(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])
    staged = run(["git", "add", "--", "docs"])
    if staged.returncode:
        print(staged.stderr); return 1
    for asset_path in ("UnityProject/Assets/Scripts", "UnityProject/Assets/Scenes", "UnityProject/Assets/Prefabs", "UnityProject/Assets/Art"):
        if (ROOT / asset_path).exists():
            staged = run(["git", "add", "--", asset_path])
            if staged.returncode:
                print(staged.stderr); return 1
    if staged.returncode:
        print(staged.stderr); return 1
    staged_diff = run(["git", "diff", "--cached", "--quiet"])
    if staged_diff.returncode == 1:
        commit = run(["git", "commit", "-m", "AI team: validated implementation session"])
        if commit.returncode: print(commit.stderr); return 1
        push = run(["git", "push", "-u", "origin", "HEAD"])
        if push.returncode: print(push.stderr); return 1
    elif staged_diff.returncode != 0:
        print(staged_diff.stderr); return 1
    print(f"Finished {cycle} implementation cycles.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
