#!/usr/bin/env python3
"""Autonomous repair assistant: diagnose failed Unity CI runs and open a reviewed PR."""
from __future__ import annotations
import json, os, re, subprocess, sys, urllib.request, urllib.error
from pathlib import Path

MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
ALLOWED = {
    "UnityProject/Assets/Scripts/RuntimeBootstrap.cs",
    "UnityProject/Assets/Scripts/ThirdPersonMotor.cs",
    "UnityProject/Assets/Scripts/ThirdPersonCamera.cs",
}
ROOT = Path.cwd()

def run(*args, check=True):
    p = subprocess.run(args, cwd=ROOT, text=True, stdout=subprocess.PIPE,
                       stderr=subprocess.STDOUT)
    if check and p.returncode:
        raise RuntimeError(f"Command failed: {' '.join(args)}\n{p.stdout[-6000:]}")
    return p.stdout.strip()

def github_api(path):
    return run("gh", "api", path)

def latest_failed_run():
    raw = github_api("repos/" + os.environ["GITHUB_REPOSITORY"] +
                     "/actions/workflows/unity-ci.yml/runs?per_page=30")
    data = json.loads(raw)
    runs = data.get("workflow_runs", [])
    if not runs:
        print("No failed Unity CI run found; nothing to repair.")
        return None
    # Only diagnose failures on the current default branch to avoid duplicate PRs.
    default_branch = json.loads(github_api("repos/" + os.environ["GITHUB_REPOSITORY"]))["default_branch"]
    runs = [r for r in runs if r.get("head_branch") == default_branch and r.get("conclusion") == "failure"]
    return runs[0] if runs else None

def failed_logs(run_id):
    return run("gh", "run", "view", str(run_id), "--log-failed", check=False)[-18000:]

def ask_model(logs, files):
    key = os.environ["OPENAI_API_KEY"]
    prompt = (
      "You are a cautious Unity 6 C# repair agent. Diagnose the CI failure from the logs. "
      "Return ONLY JSON: {\"summary\": string, \"patch\": string}. "
      "patch must be a unified git diff, or an empty string if evidence is insufficient. "
      "Only modify these existing files: " + ", ".join(sorted(ALLOWED)) + ". "
      "Do not add features, packages, assets, workflows, secrets, or change project settings. "
      "Make the smallest evidence-based fix. Never claim a test passed.\n\n"
      "FAILED CI LOGS:\n" + logs[:18000] + "\n\nCURRENT SOURCE FILES:\n" +
      "\n".join("\n--- " + name + " ---\n" + content for name, content in files.items())
    )
    body = json.dumps({
      "model": MODEL,
      "messages": [
        {"role":"system","content":"You produce minimal, safe unified diffs for Unity C# CI failures. Output valid JSON only."},
        {"role":"user","content":prompt}
      ],
      "temperature":0.1,
      "response_format":{"type":"json_object"}
    }).encode()
    req = urllib.request.Request("https://api.openai.com/v1/chat/completions", data=body,
      headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"})
    with urllib.request.urlopen(req, timeout=90) as response:
        result=json.loads(response.read().decode())
    return json.loads(result["choices"][0]["message"]["content"])

def main():
    if not os.getenv("OPENAI_API_KEY"):
        print("OPENAI_API_KEY secret is not configured; agent will not call a model.")
        return 0
    failed=latest_failed_run()
    if not failed:
        return 0
    head=failed.get("head_sha","")
    if head == os.getenv("GITHUB_SHA",""):
        print("The failed run belongs to this agent invocation; skipping.")
        return 0
    logs=failed_logs(failed["id"])
    if not logs or "no failed jobs" in logs.lower():
        print("No readable failed-step logs; skipping.")
        return 0
    files={}
    for name in sorted(ALLOWED):
        path=ROOT/name
        if path.exists():
            files[name]=path.read_text(encoding="utf-8")
    diagnosis=ask_model(logs,files)
    summary=str(diagnosis.get("summary","No diagnosis returned"))[:1200]
    patch=str(diagnosis.get("patch",""))
    print("Diagnosis: "+summary)
    if not patch.strip():
        print("Model found no safe evidence-based patch.")
        return 0
    # Reject path traversal or edits outside the explicit allow-list.
    changed=re.findall(r"^(?:\+\+\+|---) [ab]/([^\t\n]+)",patch,re.M)
    paths={p for p in changed if p != "/dev/null"}
    if not paths or not paths.issubset(ALLOWED):
        raise RuntimeError("Model patch attempted to touch disallowed paths: "+repr(sorted(paths)))
    patch_file=ROOT/"agent-repair.patch"
    patch_file.write_text(patch,encoding="utf-8")
    run("git","apply","--check",str(patch_file))
    run("git","apply",str(patch_file))
    patch_file.unlink(missing_ok=True)
    if run("git","status","--porcelain") == "":
        print("Patch made no changes.")
        return 0
    branch="ai-repair/unity-"+str(failed["id"])
    run("git","config","user.name","fourth-clause-repair-bot")
    run("git","config","user.email","fourth-clause-repair-bot@users.noreply.github.com")
    run("git","checkout","-b",branch)
    run("git","add",*sorted(ALLOWED))
    run("git","commit","-m","AI-assisted Unity CI repair")
    run("git","push","origin",branch)
    title="AI repair: Unity CI failure #"+str(failed["run_number"])
    body=("Automated diagnosis of failed Unity CI run ["+str(failed["id"])+"]"
          "(https://github.com/"+os.environ["GITHUB_REPOSITORY"]+
          "/actions/runs/"+str(failed["id"])+").\n\n**Diagnosis**\n"+summary+
          "\n\nThis is a proposed change only. Review the diff and require CI to pass before merging.")
    run("gh","pr","create","--title",title,"--body",body,"--base",
        json.loads(github_api("repos/"+os.environ["GITHUB_REPOSITORY"]))["default_branch"])
    print("Opened a repair PR. It has not been merged.")
    return 0

if __name__ == "__main__":
    try: sys.exit(main())
    except Exception as exc:
        print("Repair agent stopped safely: "+str(exc),file=sys.stderr)
        sys.exit(1)
