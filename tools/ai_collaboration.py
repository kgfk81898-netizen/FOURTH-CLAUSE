#!/usr/bin/env python3
"""Cross-model design review: Gemini proposes, OpenAI critiques, Gemini synthesizes."""
from __future__ import annotations
import json, os, sys
from pathlib import Path
from ai_provider import chat_with_provider

def ask(provider: str, model_env: str, messages: list[dict]) -> str:
    key_env = {"gemini":"GEMINI_API_KEY","openai":"OPENAI_API_KEY"}[provider]
    if not os.getenv(key_env, "").strip():
        raise RuntimeError(f"{key_env} is missing")
    answer = chat_with_provider(provider, messages, timeout=180)
    return answer

def main() -> int:
    task = os.getenv("COLLAB_TASK", "Review the current FOURTH CLAUSE development priorities and propose one safe, verifiable next step.")
    context_paths = [
        "docs/AI_DEVELOPMENT_TEAM.md",
        "docs/VISUAL-REFERENCE-PACK.md",
        "docs/WASHINGTON-FULL-CITY-WORLD-ADDENDUM.md",
        "UnityProject/Assets/Scripts/RuntimeBootstrap.cs",
        "UnityProject/Assets/Scripts/ThirdPersonMotor.cs",
        "UnityProject/Assets/Scripts/ThirdPersonCamera.cs",
    ]
    chunks=[]
    for rel in context_paths:
        p=Path(rel)
        if p.exists():
            chunks.append(f"\n--- {rel} ---\n{p.read_text(encoding='utf-8')[:10000]}")
    context="\n".join(chunks)[:45000]
    report=["# FOURTH CLAUSE — Cross-model collaboration", "", f"**Task:** {task}", "",
            "**Process:** Gemini proposal → OpenAI independent critique → Gemini synthesis.", "",
            "> This workflow calls model APIs. It does not connect to or reproduce the user's live ChatGPT session. OpenAI API billing and quota are separate from a ChatGPT subscription.", ""]
    try:
        proposal=ask("gemini","GEMINI_MODEL",[
            {"role":"system","content":"You are the lead game-development planner. Be evidence-based. Do not claim tests or edits. Propose one bounded, verifiable task."},
            {"role":"user","content":f"TASK:\n{task}\n\nREPOSITORY CONTEXT:\n{context}"}
        ])
        report += ["## 1. Gemini proposal", "", proposal, ""]
    except Exception as e:
        report += ["## Gemini proposal — FAILED", "", str(e), ""]
        Path("ai-team-session").mkdir(exist_ok=True)
        Path("ai-team-session/CROSS-MODEL-REVIEW.md").write_text("\n".join(report),encoding="utf-8")
        return 2
    try:
        critique=ask("openai","OPENAI_MODEL",[
            {"role":"system","content":"You are an independent senior reviewer. Challenge assumptions, identify technical risks, and suggest corrections. Do not invent repository facts."},
            {"role":"user","content":f"Review this Gemini proposal critically. Return strengths, errors/unsupported claims, risks, and an improved recommendation.\n\nTASK:\n{task}\n\nREPOSITORY CONTEXT:\n{context}\n\nGEMINI PROPOSAL:\n{proposal}"}
        ])
        report += ["## 2. OpenAI independent critique", "", critique, ""]
    except Exception as e:
        report += ["## OpenAI critique — FAILED", "", str(e), "",
                   "Gemini completed its proposal, but cross-model review could not finish. Check OPENAI_API_KEY, API project billing, quota, and model access.", ""]
        Path("ai-team-session").mkdir(exist_ok=True)
        Path("ai-team-session/CROSS-MODEL-REVIEW.md").write_text("\n".join(report),encoding="utf-8")
        return 3
    try:
        synthesis=ask("gemini","GEMINI_MODEL",[
            {"role":"system","content":"You are the technical chair. Reconcile the proposal and critique. Clearly separate agreed points, disagreements, and final recommendation. Do not claim code was changed or tests were run."},
            {"role":"user","content":f"TASK:\n{task}\n\nGEMINI PROPOSAL:\n{proposal}\n\nOPENAI CRITIQUE:\n{critique}\n\nProduce a concise joint decision with acceptance criteria and unresolved risks."}
        ])
        report += ["## 3. Gemini synthesis", "", synthesis, ""]
    except Exception as e:
        report += ["## Final synthesis — FAILED", "", str(e), ""]
        Path("ai-team-session").mkdir(exist_ok=True)
        Path("ai-team-session/CROSS-MODEL-REVIEW.md").write_text("\n".join(report),encoding="utf-8")
        return 4
    Path("ai-team-session").mkdir(exist_ok=True)
    Path("ai-team-session/CROSS-MODEL-REVIEW.md").write_text("\n".join(report),encoding="utf-8")
    print("Cross-model collaboration completed: Gemini proposal, OpenAI critique, Gemini synthesis.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
