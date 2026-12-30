#!/usr/bin/env python3
"""Parallel production floor: four departments, four specialist workers each."""
from __future__ import annotations
import concurrent.futures
import json
import os
import urllib.request
from pathlib import Path

MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
DEPARTMENTS = {
    "Environment Department": {
        "director": "Environment Director",
        "workers": {
            "Level Designer": "Design a playable blockout plan for a specific Part One location, with scale, traversal, landmarks and encounter flow.",
            "World Builder": "Specify modular building, street, prop and set-dressing assets, naming and Unity prefab structure.",
            "Lighting Artist": "Specify lighting, weather, fog, exposure and mood setup for Unity 6 URP with performance constraints.",
            "Environment QA": "Define measurable checks for collision, navigation, visual readability, occlusion and mobile performance."
        }
    },
    "Gameplay Department": {
        "director": "Gameplay Director",
        "workers": {
            "Player Engineer": "Specify or implement-ready plan for player movement, controls, camera and accessibility requirements.",
            "Interaction Engineer": "Specify interaction framework, prompts, input handling and reusable interactable components.",
            "Mission Systems Engineer": "Specify mission state, objectives, triggers, checkpoints and failure/retry flow for Part One.",
            "Gameplay QA": "Define reproducible tests, edge cases and acceptance criteria for the requested gameplay task."
        }
    },
    "AI and Simulation Department": {
        "director": "AI and Simulation Director",
        "workers": {
            "NPC Behaviour Engineer": "Specify NPC state machines, perception, reactions and believable civilian behaviour.",
            "Traffic Engineer": "Specify vehicle traffic paths, intersections, yielding, spawning and despawning.",
            "Crowd Simulation Engineer": "Specify lightweight crowd movement, avoidance, density controls and scalable simulation.",
            "Simulation QA": "Define deterministic tests, performance budgets and failure cases for AI/simulation."
        }
    },
    "Technical and QA Department": {
        "director": "Technical Director",
        "workers": {
            "Unity Build Engineer": "Identify Unity 6 URP build and project-structure work needed, with concrete validation steps.",
            "Android Performance Engineer": "Define Android profiling, quality tiers, memory and frame-time budgets; do not claim device tests.",
            "Automation Engineer": "Design CI checks and automated Unity tests that can actually be executed by configured runners.",
            "Integration QA": "Find integration risks, dependency order and a strict acceptance checklist across departments."
        }
    }
}
RULE = "FOURTH CLAUSE Part One only. Never invent or implement Part Two."
def call_worker(dept, director, role, duty, task, key):
    prompt = (
        f"You are {role}, reporting to {director} in {dept}. {duty}\n"
        f"Project constraints: {RULE} Unity 6 URP; PC and Android target. "
        "Work only on the requested task. Distinguish screenplay facts from assumptions. "
        "Do not claim to edit files, create assets, run Unity, compile or test a device. "
        "Return: deliverable, concrete work breakdown, dependencies, acceptance criteria, risks and handoff."
        f"\n\nTASK:\n{task}"
    )
    payload=json.dumps({"model":MODEL,"temperature":0.2,"messages":[
        {"role":"system","content":"You are a specialist production employee. Never fabricate completed work or test evidence."},
        {"role":"user","content":prompt}
    ]}).encode()
    req=urllib.request.Request("https://api.openai.com/v1/chat/completions",data=payload,
        headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=150) as response:
        data=json.loads(response.read().decode())
    return dept,role,data["choices"][0]["message"]["content"].strip()

def main():
    global key
    key=os.getenv("OPENAI_API_KEY")
    task=os.getenv("TEAM_TASK","").strip()
    if not key: raise SystemExit("OPENAI_API_KEY is missing; workers were not started.")
    if not task: raise SystemExit("TEAM_TASK is required.")
    jobs=[]
    for dept, spec in DEPARTMENTS.items():
        for role,duty in spec["workers"].items():
            jobs.append((dept,spec["director"],role,duty))
    results,errors={},{}
    with concurrent.futures.ThreadPoolExecutor(max_workers=len(jobs)) as pool:
        futures={pool.submit(call_worker,d,director,r,duty,task,key):(d,r)
                 for d,director,r,duty in jobs}
        for future in concurrent.futures.as_completed(futures):
            dept,role=futures[future]
            try:
                _,_,answer=future.result()
                results[(dept,role)]=answer
            except Exception as exc:
                errors[(dept,role)]=str(exc)
    lines=["# FOURTH CLAUSE — Parallel Production Floor","",f"**Task:** {task}",
           f"**Model:** {MODEL}",f"**Parallel worker slots:** {len(jobs)}",
           f"**Successful workers:** {len(results)}/{len(jobs)}","",
           "> Department employees worked in parallel on production plans and acceptance criteria. This report is not proof that Unity assets or source files were created.",""]
    for dept,spec in DEPARTMENTS.items():
        lines += [f"## {dept}",f"**Manager:** {spec['director']}",""]
        for role in spec["workers"]:
            lines += [f"### {role}","","".join([results.get((dept,role),"FAILED: "+errors.get((dept,role),"No output"))]),""]
        lines += ["### Manager handoff","- Resolve conflicts between employee deliverables.",
                  "- Select tasks whose dependencies are satisfied.",
                  "- Assign independent tasks concurrently; serialize shared-file and integration work.",
                  "- Reject deliverables without reproducible acceptance evidence.",""]
    lines += ["## Studio Director decision gate","- Choose one coherent implementation slice.",
              "- Split it into independent bounded tasks and run those tasks concurrently.",
              "- Keep shared scene, prefab and script edits isolated to avoid collisions.",
              "- Require CI and Unity Editor evidence before integration.",""]
    out=Path("production/floor");out.mkdir(parents=True,exist_ok=True)
    (out/"parallel-production-report.md").write_text("\n".join(lines)+"\n",encoding="utf-8")
    return 0 if results else 1
if __name__=="__main__": raise SystemExit(main())
