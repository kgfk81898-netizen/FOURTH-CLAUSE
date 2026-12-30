#!/usr/bin/env python3
"""Run bounded FOURTH CLAUSE specialist-review cycles for up to five hours.

This orchestrates the existing advisory agents. It does not edit game source,
create commits, or claim that Unity builds/tests have run.
"""
from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

DURATION_SECONDS = int(os.getenv("TEAM_DURATION_SECONDS", "18000"))
INTERVAL_SECONDS = int(os.getenv("TEAM_INTERVAL_SECONDS", "1500"))
ROOT = Path.cwd()
OUT = ROOT / "ai-team-session"
OUT.mkdir(exist_ok=True)

def main() -> int:
    if not os.getenv("OPENAI_API_KEY"):
        print("OPENAI_API_KEY is missing; refusing to start.")
        return 2
    task = os.getenv("TEAM_TASK", "").strip()
    if not task:
        print("TEAM_TASK is required.")
        return 2

    started = time.monotonic()
    deadline = started + DURATION_SECONDS
    cycle = 0
    index = []

    while time.monotonic() < deadline:
        cycle += 1
        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        print(f"Starting specialist review cycle {cycle} at {stamp}", flush=True)

        env = os.environ.copy()
        env["TEAM_TASK"] = (
            task + f"\\n\\nSESSION INSTRUCTION: This is review cycle {cycle}. "
            "Reinspect the current checked-out repository state. Identify what changed "
            "since the prior cycle if prior reports are available in ai-team-session. "
            "Do not claim that any proposed change was implemented unless it exists in the repository."
        )
        result = subprocess.run(
            [sys.executable, "tools/ai_team_dispatcher.py"],
            cwd=ROOT, env=env, text=True, capture_output=True
        )
        report = ROOT / "team-review.md"
        report_text = report.read_text(encoding="utf-8") if report.exists() else (
            "No team-review.md was produced.\\n"
        )
        cycle_path = OUT / f"cycle-{cycle:02d}-{stamp}.md"
        cycle_path.write_text(
            f"# Cycle {cycle}\\n\\n"
            f"Exit code: {result.returncode}\\n\\n"
            f"## Runner output\\n\\n```text\\n{result.stdout}\\n{result.stderr}\\n```\\n\\n"
            f"## Specialist report\\n\\n{report_text}",
            encoding="utf-8"
        )
        index.append(f"- Cycle {cycle}: [{cycle_path.name}]({cycle_path.name}) (exit {result.returncode})")
        print(result.stdout, flush=True)
        if result.stderr:
            print(result.stderr, file=sys.stderr, flush=True)

        combined = OUT / "SESSION-INDEX.md"
        combined.write_text(
            "# FOURTH CLAUSE — Five-hour AI team session\\n\\n"
            f"Started: {datetime.fromtimestamp(started, timezone.utc).isoformat()}\\n\\n"
            + "\\n".join(index) + "\\n",
            encoding="utf-8"
        )

        # Stop rather than repeatedly spending API calls when billing/quota is blocked.
        if re.search(r"HTTP Error 429|insufficient_quota|quota exceeded|billing hard limit",
                     report_text, re.IGNORECASE):
            print("Stopping: provider returned a quota/rate-limit error. Check API billing/limits.", flush=True)
            return 3

        if time.monotonic() + INTERVAL_SECONDS >= deadline:
            break
        time.sleep(INTERVAL_SECONDS)

    elapsed = int(time.monotonic() - started)
    (OUT / "SESSION-INDEX.md").write_text(
        (OUT / "SESSION-INDEX.md").read_text(encoding="utf-8")
        + f"\\nElapsed seconds: {elapsed}\\n",
        encoding="utf-8"
    )
    print(f"Session finished after {elapsed} seconds and {cycle} review cycles.", flush=True)
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
