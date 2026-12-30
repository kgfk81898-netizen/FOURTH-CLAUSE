#!/usr/bin/env python3
"""License-free structural checks for the FOURTH CLAUSE Unity project."""
from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1] / "UnityProject"
errors, warnings, passed = [], [], []

def check(condition, ok, bad):
    (passed if condition else errors).append(ok if condition else bad)

manifest_path = ROOT / "Packages/manifest.json"
try:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    check("dependencies" in manifest, "Package manifest parsed", "Package manifest has no dependencies")
    check(manifest.get("dependencies", {}).get("com.unity.test-framework") == "1.4.5",
          "Unity Test Framework 1.4.5 is declared",
          "Unity Test Framework 1.4.5 is missing from manifest")
except Exception as exc:
    manifest = {}
    errors.append(f"Cannot parse Packages/manifest.json: {exc}")

version = (ROOT / "ProjectSettings/ProjectVersion.txt").read_text(encoding="utf-8")
check(bool(re.search(r"m_EditorVersion:\s*6000\.0\.32f1", version)),
      "Unity editor version is pinned to 6000.0.32f1",
      "Unity editor version is missing or differs from workflow")

scene = ROOT / "Assets/Scenes/Main.unity"
scene_meta = Path(str(scene) + ".meta")
check(scene.exists(), "Main scene exists", "Missing Assets/Scenes/Main.unity")
check(scene_meta.exists(), "Main scene .meta exists", "Missing Main.unity.meta")
if scene.exists() and scene_meta.exists():
    scene_text = scene.read_text(encoding="utf-8")
    meta_text = scene_meta.read_text(encoding="utf-8")
    guid_match = re.search(r"^guid:\s*([0-9a-f]{32})\s*$", meta_text, re.M)
    check(bool(guid_match), "Main scene has a valid GUID", "Main scene meta has no valid 32-character GUID")
    if guid_match:
        build_settings = (ROOT / "ProjectSettings/EditorBuildSettings.asset").read_text(encoding="utf-8")
        check(guid_match.group(1) in build_settings,
              "Build settings reference the Main scene GUID",
              "Build settings do not reference the Main scene GUID")

script_paths = [
    ROOT / "Assets/Scripts/RuntimeBootstrap.cs",
    ROOT / "Assets/Scripts/ThirdPersonMotor.cs",
    ROOT / "Assets/Scripts/ThirdPersonCamera.cs",
]
for path in script_paths:
    check(path.exists(), f"{path.name} exists", f"Missing {path.relative_to(ROOT)}")
    meta = Path(str(path) + ".meta")
    check(meta.exists(), f"{path.name}.meta exists", f"Missing {meta.relative_to(ROOT)}")
    if path.exists():
        text = path.read_text(encoding="utf-8")
        # Lightweight sanity check only; Unity's compiler remains authoritative.
        check(text.count("{") == text.count("}"),
              f"{path.name}: brace counts balanced",
              f"{path.name}: unbalanced brace counts")
        check("namespace FourthClause" in text,
              f"{path.name}: expected namespace found",
              f"{path.name}: expected namespace FourthClause not found")

if scene.exists():
    scene_text = scene.read_text(encoding="utf-8")
    boot_meta = Path(str(script_paths[0]) + ".meta")
    if boot_meta.exists():
        boot_guid = re.search(r"^guid:\s*([0-9a-f]{32})\s*$", boot_meta.read_text(encoding="utf-8"), re.M)
        check(bool(boot_guid) and boot_guid.group(1) in scene_text,
              "Main scene references RuntimeBootstrap script",
              "Main scene does not reference RuntimeBootstrap script GUID")

report = ["# FOURTH CLAUSE Unity structural validation", ""]
report += [f"- Passed: {len(passed)}", f"- Errors: {len(errors)}", ""]
report += ["## Passed checks"] + [f"- {item}" for item in passed] + [""]
report += ["## Errors"] + ([f"- {item}" for item in errors] if errors else ["- None"]) + [""]
report += ["## Scope", "These checks validate project structure and references only. They do not compile C# or prove the scene runs in Unity."]
Path("unity-structural-report.md").write_text("\n".join(report) + "\n", encoding="utf-8")
print("\n".join(report))
sys.exit(1 if errors else 0)
