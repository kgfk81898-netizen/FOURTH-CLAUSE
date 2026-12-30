#!/usr/bin/env python3
"""Advisory AI review of Android emulator screenshots using the OpenAI Responses API."""
import base64
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

SCREEN_DIR = Path(sys.argv[1] if len(sys.argv) > 1 else "test-results/screenshots")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "test-results/ai-visual-review.md")
API_KEY = os.environ.get("OPENAI_API_KEY", "")
MODEL = os.environ.get("OPENAI_VISION_MODEL", "gpt-4.1-mini")


def fail_report(message: str) -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("# AI visual review unavailable\n\n" + message + "\n", encoding="utf-8")


def main() -> int:
    images = sorted(SCREEN_DIR.rglob("*.png"))
    if not images:
        fail_report("No emulator PNG screenshots were produced. AI review was not run.")
        return 0
    if not API_KEY:
        fail_report("OPENAI_API_KEY is not configured. Add it as a GitHub Actions repository secret to enable screenshot analysis.")
        return 0

    content = [{
        "type": "input_text",
        "text": (
            "You are reviewing screenshots from the Android build of FOURTH CLAUSE, "
            "a Three.js/Capacitor third-person action game. Inspect each screenshot. "
            "Report only visible evidence. Evaluate: app launch/boot error overlay, "
            "whether a rendered 3D world is visible rather than a blank canvas, "
            "start screen and whether it appears dismissed in later screenshots, "
            "landscape layout, HUD clipping/readability, mission panel size, joystick "
            "and action button visibility/placement, road markings, vehicle placement, "
            "lighting/readability, obvious debug lines/crosshairs, and major rendering "
            "artifacts. For each finding state severity BLOCKER/MAJOR/MINOR, screenshot "
            "filename, evidence, and a likely next diagnostic. Separate confirmed "
            "observations from uncertain guesses. Do not infer that gameplay works from "
            "a screenshot alone. End with a concise verdict and tests still needed."
        )
    }]
    included = 0
    for path in images:
        raw = path.read_bytes()
        if len(raw) > 12 * 1024 * 1024:
            print(f"Skipping oversized screenshot: {path}", file=sys.stderr)
            continue
        encoded = base64.b64encode(raw).decode("ascii")
        content.append({"type": "input_text", "text": f"Screenshot: {path.name}"})
        content.append({
            "type": "input_image",
            "image_url": f"data:image/png;base64,{encoded}",
            "detail": "high"
        })
        included += 1

    if not included:
        fail_report("No usable PNG screenshots were available for AI review.")
        return 0

    payload = {
        "model": MODEL,
        "input": [{"role": "user", "content": content}],
        "max_output_tokens": 1600
    }
    request = urllib.request.Request(
        "https://api.openai.com/v1/responses",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json"
        },
        method="POST"
    )
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            result = json.loads(response.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        fail_report(f"OpenAI vision request failed: {type(exc).__name__}: {exc}. The emulator test result is unchanged.")
        return 0

    texts = []
    for item in result.get("output", []):
        for part in item.get("content", []):
            if part.get("type") == "output_text" and part.get("text"):
                texts.append(part["text"])
    answer = "\n\n".join(texts).strip()
    if not answer:
        fail_report("The API returned no readable visual-review text. Inspect the workflow logs.")
        return 0

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        "# AI visual review (advisory)\n\n"
        f"- Model: {MODEL}\n"
        f"- Screenshots reviewed: {included}\n"
        "- This report is not a gameplay pass/fail verdict.\n\n"
        + answer + "\n",
        encoding="utf-8"
    )
    print(f"AI visual report written to {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
