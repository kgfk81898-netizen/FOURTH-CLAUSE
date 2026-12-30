#!/usr/bin/env python3
"""Run bounded specialist reviews for a FOURTH CLAUSE task and write a team report.

This first team runner is deliberately advisory: it does not edit source or merge PRs.
"""
from __future__ import annotations
import concurrent.futures
import json
import os
import urllib.request
from pathlib import Path

MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
ROOT = Path.cwd()
ROLES = {
    "Technical Lead": "Review Unity architecture, dependencies, scene integrity and technical risks. Propose the smallest next engineering task.",
    "Gameplay Engineer": "Review player/gameplay code and the requested task. Propose a concrete gameplay implementation plan, but do not invent existing systems.",
    "Environment & Art Pipeline": "Review environment/character asset pipeline needs. Propose practical asset and scene work that can be validated; do not pretend to generate assets.",
    "QA Engineer": "Review test coverage and failure risks. Define reproducible acceptance checks and identify what cannot currently be tested.",
    "Narrative & Mission Designer": "Keep all recommendations faithful to Part One of FOURTH CLAUSE. Turn relevant work into mission/story requirements; never introduce Part Two."
}
CONTEXT_FILES = [
    "docs/AI_DEVELOPMENT_TEAM.md",
    "UnityProject/Packages/manifest.json",
    "UnityProject/ProjectSettings/ProjectVersion.txt",
    "UnityProject/Assets/Scripts/RuntimeBootstrap.cs",
    "UnityProject/Assets/Scripts/ThirdPersonMotor.cs",
    "UnityProject/Assets/Scripts/ThirdPersonCamera.cs",
]

def read_context() -> str:
    chunks = []
    for rel in CONTEXT_FILES:
        p = ROOT / rel
        if p.exists():
            chunks.append(f"\n--- {rel} ---\n{p.read_text(encoding='utf-8')[:12000]}")
    return "\n".join(chunks)

def ask(role: str, responsibility: str, task: str, context: str, key: str) -> tuple[str, str]:
    prompt = (
        f"You are the {role} on the FOURTH CLAUSE development team. {responsibility}\n"
        "Be direct, evidence-based, and concise. Distinguish facts from assumptions. "
        "Do not claim to have run Unity or tested a device. Do not edit files. "
        "Respect the project rule: Part One only. Return: assessment, concrete next actions, "
        "acceptance criteria, dependencies/blockers, and files likely to change.\n\n"
        f"USER TASK:\n{task}\n\nPROJECT CONTEXT:\n{context}"
    )
    body = json.dumps({
        "model": MODEL,
        "messages": [
            {"role": "system", "content": "You are a specialist game-development agent. Do not fabricate repository facts or test results."},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.2
    }).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions", data=body,
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=120) as response:
        data = json.loads(response.read().decode())
    return role, data["choices"][0]["message"]["content"].strip()

def main() -> int:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        print("OPENAI_API_KEY is not configured. Add it as a GitHub Actions secret to activate specialist agents.")
        return 2
    task = os.getenv("TEAM_TASK", "").strip()
    if not task:
        raise SystemExit("TEAM_TASK is required. Dispatch the workflow with a concrete task.")
    context = read_context()
    results = {}
    failures = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=len(ROLES)) as pool:
        jobs = {pool.submit(ask, role, duty, task, context, key): role for role, duty in ROLES.items()}
        for future in concurrent.futures.as_completed(jobs):
            role = jobs[future]
            try:
                name, answer = future.result()
                results[name] = answer
            except Exception as exc:
                failures[role] = str(exc)
    order = list(ROLES)
    lines = [
        "# FOURTH CLAUSE — Specialist Team Review", "",
        f"**Task:** {task}", "",
        f"**Model:** {MODEL}", "",
        "> This is a multi-role AI review, not a Unity build or play-test. The agents do not modify the repository. The Director must select and authorize implementation work.", ""
    ]
    for role in order:
        if role in results:
            lines += [f"## {role}", "", results[role], ""]
        elif role in failures:
            lines += [f"## {role} — failed", "", failures[role], ""]
    lines += ["## Director's integration checklist", "",
              "- Resolve conflicting recommendations before implementation.",
              "- Convert the selected action into one bounded pull request.",
              "- Require structural validation and Unity Editor evidence where applicable.",
              "- Do not merge until acceptance criteria pass.", ""]
    Path("team-review.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"Completed {len(results)} of {len(ROLES)} specialist reviews.")
    return 0 if results else 1

if __name__ == "__main__":
    raise SystemExit(main())
