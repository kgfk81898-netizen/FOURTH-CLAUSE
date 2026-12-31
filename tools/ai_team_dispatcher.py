#!/usr/bin/env python3
"""Run bounded specialist reviews for a FOURTH CLAUSE task and write a team report."""
from __future__ import annotations
import concurrent.futures
import os
from pathlib import Path
from ai_provider import chat_completion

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
        path = ROOT / rel
        if path.exists():
            chunks.append(f"\n--- {rel} ---\n{path.read_text(encoding='utf-8')[:12000]}")
    return "\n".join(chunks)

def ask(role: str, responsibility: str, task: str, context: str) -> tuple[str, str, str]:
    print(f"[{role}] Request started.", flush=True)
    prompt = (
        f"You are the {role} on the FOURTH CLAUSE development team. {responsibility}\n"
        "Be direct, evidence-based, and concise. Distinguish facts from assumptions. "
        "Do not claim to have run Unity or tested a device. Do not edit files. "
        "Respect the project rule: Part One only. Return: assessment, concrete next actions, "
        "acceptance criteria, dependencies/blockers, and files likely to change.\n\n"
        f"USER TASK:\n{task}\n\nPROJECT CONTEXT:\n{context}"
    )
    answer, provider = chat_completion([
        {"role": "system", "content": "You are a specialist game-development agent. Do not fabricate repository facts or test results."},
        {"role": "user", "content": prompt},
    ], timeout=max(30, int(os.getenv("AI_REQUEST_TIMEOUT_SECONDS", "300"))))
    print(f"[{role}] Response received from {provider}.", flush=True)
    return role, answer, provider

def main() -> int:
    if not any(os.getenv(name) for name in ("GEMINI_API_KEY", "DEEPSEEK_API_KEY", "OPENAI_API_KEY")):
        print("No AI provider key is configured. Add GEMINI_API_KEY to GitHub Actions secrets.")
        return 2
    task = os.getenv("TEAM_TASK", "").strip()
    if not task:
        raise SystemExit("TEAM_TASK is required. Dispatch the workflow with a concrete task.")
    context = read_context()
    results, failures, providers = {}, {}, {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(2, int(os.getenv('AI_AGENT_CONCURRENCY', '2'))))) as pool:
        jobs = {pool.submit(ask, role, duty, task, context): role for role, duty in ROLES.items()}
        for future in concurrent.futures.as_completed(jobs):
            role = jobs[future]
            try:
                name, answer, provider = future.result()
                results[name] = answer
                providers[name] = provider
            except Exception as exc:
                failures[role] = str(exc)
    lines = [
        "# FOURTH CLAUSE — Specialist Team Review", "",
        f"**Task:** {task}", "",
        f"**Primary provider:** {os.getenv('AI_PRIMARY_PROVIDER', 'gemini')}", "",
        f"**Providers used:** {', '.join(sorted(set(providers.values()))) or 'none'}", "",
        "> This is a multi-role AI review, not a Unity build or play-test. The agents do not modify the repository.", ""
    ]
    for role in ROLES:
        if role in results:
            lines += [f"## {role} ({providers[role]})", "", results[role], ""]
        elif role in failures:
            lines += [f"## {role} — failed", "", failures[role], ""]
    lines += ["## Director's integration checklist", "",
              "- Resolve conflicting recommendations before implementation.",
              "- Convert the selected action into one bounded pull request.",
              "- Require structural validation and Unity Editor evidence where applicable.",
              "- Do not merge until acceptance criteria pass.", ""]
    Path("team-review.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"Completed {len(results)} of {len(ROLES)} specialist reviews; failed {len(failures)}.", flush=True)
    return 0 if len(results) == len(ROLES) else 2

if __name__ == "__main__":
    raise SystemExit(main())
