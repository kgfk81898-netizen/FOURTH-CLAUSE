#!/usr/bin/env python3
"""First executable department workflow: Character Director + parallel specialist workers.

Workers produce reviewable production specifications. This stage does not claim to
create a rigged 3D asset; asset-generation tools are integrated in a later stage.
"""
from __future__ import annotations
import concurrent.futures
import json
import os
import urllib.request
from pathlib import Path

MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
MAX_WORKERS = 6
SCREENPLAY_RULE = "FOURTH CLAUSE Part One only. Do not invent Part Two material."
WORKERS = {
    "Concept Artist": "Create a precise visual identity and full-body design brief: silhouette, face, hair, age range, clothing, materials, palette, distinguishing details, front/side/back consistency. Do not invent screenplay facts.",
    "Character Technical Artist": "Create a production-ready 3D modeling specification: proportions, topology priorities, mesh parts, material slots, LOD needs, scale and Unity import constraints. No claim that a mesh file exists.",
    "Rigger": "Specify a humanoid rig, hierarchy, skeleton naming, skinning requirements, facial rig needs and validation tests suitable for Unity Humanoid where appropriate.",
    "Animator": "Specify a minimum animation set, state transitions, root-motion policy, clips, blending and acceptance checks. Do not claim animation files exist.",
    "Unity Integration Artist": "Specify prefab structure, materials, Animator Controller setup, avatar configuration, colliders, component boundaries and integration checks for Unity 6 URP.",
    "Character QA": "Create a defect checklist and measurable acceptance criteria for identity consistency, deformation, clipping, animation, scale, import and runtime performance.",
}

def ask(role: str, duty: str, task: str, context: str, key: str) -> tuple[str, str]:
    prompt = (
        f"You are {role}, reporting to the Character Director. {duty}\n"
        f"Project constraints: {SCREENPLAY_RULE} Target Unity 6 URP, PC and Android. "
        "Be concrete and production-oriented. Separate known facts from assumptions. "
        "Never claim to have created, imported, opened, compiled or tested an asset. "
        "Return: deliverable, decisions, dependencies, acceptance checks, risks.\n\n"
        f"CHARACTER TASK:\n{task}\n\nPROJECT CONTEXT:\n{context}"
    )
    body = json.dumps({"model": MODEL, "temperature": 0.2, "messages": [
        {"role": "system", "content": "You are a specialist game-production employee. Never fabricate repository state or asset outputs."},
        {"role": "user", "content": prompt}
    ]}).encode()
    req = urllib.request.Request("https://api.openai.com/v1/chat/completions", data=body,
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=150) as response:
        data = json.loads(response.read().decode())
    return role, data["choices"][0]["message"]["content"].strip()

def main() -> int:
    key = os.getenv("OPENAI_API_KEY")
    task = os.getenv("TEAM_TASK", "").strip()
    if not key:
        raise SystemExit("OPENAI_API_KEY is missing; no worker was started.")
    if not task:
        raise SystemExit("TEAM_TASK is required.")
    context = (
        "Project: FOURTH CLAUSE, Part One. Character: Cole Mercer. "
        "Current Unity project is a greybox foundation; professional character model, rig and animations are not confirmed present. "
        "Do not assume screenplay details not supplied in this task."
    )
    results, failures = {}, {}
    # Independent specialist work is parallel; the Director consolidates after all return.
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        futures = {pool.submit(ask, role, duty, task, context, key): role for role, duty in WORKERS.items()}
        for future in concurrent.futures.as_completed(futures):
            role = futures[future]
            try:
                name, output = future.result()
                results[name] = output
            except Exception as exc:
                failures[role] = str(exc)
    lines = [
        "# FOURTH CLAUSE — Character Department Production Pack", "",
        f"**Character task:** {task}", f"**Model:** {MODEL}", f"**Parallel worker slots:** {MAX_WORKERS}", "",
        "> Stage output: specialist production specifications only. No 3D mesh, rig, animation or Unity prefab is claimed to have been generated.", "",
        "## Employee deliverables", ""
    ]
    for role in WORKERS:
        lines += [f"### {role}", "", results.get(role, "FAILED: " + failures.get(role, "No result")), ""]
    lines += ["## Character Director handoff", "",
        "- Resolve conflicting proportions, clothing and technical requirements.",
        "- Approve one identity sheet before generating 3D geometry.",
        "- Generate/import the model only after the design brief is approved.",
        "- Rig and animate only the approved mesh; run deformation and runtime checks.",
        "- Hand off to Unity integration only when QA criteria are met.", "",
        "## Execution record", "",
        f"- Successful worker calls: {len(results)}/{len(WORKERS)}",
        f"- Failed worker calls: {len(failures)}",
        "- No automatic merge or asset approval."
    ]
    out = Path("production/character")
    out.mkdir(parents=True, exist_ok=True)
    (out / "character-production-pack.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Character department completed {len(results)}/{len(WORKERS)} worker assignments.")
    return 0 if results else 1

if __name__ == "__main__":
    raise SystemExit(main())
