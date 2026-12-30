#!/usr/bin/env python3
"""Validate incoming character assets before they are admitted to Unity.

Supported intake formats: GLB (binary glTF), FBX (binary or ASCII), OBJ.
This is a file-integrity gate, not a visual, rig, animation or Unity-import test.
"""
from __future__ import annotations
import argparse
import json
import struct
import sys
from pathlib import Path

MAX_BYTES = 512 * 1024 * 1024
MIN_BYTES = 256

def inspect(path: Path) -> dict:
    result = {"file": str(path), "format": path.suffix.lower(), "bytes": path.stat().st_size, "checks": [], "errors": []}
    size = result["bytes"]
    if size < MIN_BYTES:
        result["errors"].append("File is suspiciously small or empty.")
    if size > MAX_BYTES:
        result["errors"].append("File exceeds the 512 MiB intake limit.")
    with path.open("rb") as stream:\n        data = stream.read(min(size, 2 * 1024 * 1024))
    ext = path.suffix.lower()
    if ext == ".glb":
        if len(data) < 20:
            result["errors"].append("GLB header is truncated.")
        else:
            magic, version, declared_length = struct.unpack("<4sII", data[:12])
            if magic != b"glTF":
                result["errors"].append("Invalid GLB magic; expected glTF.")
            if version != 2:
                result["errors"].append(f"Unsupported GLB version {version}; expected 2.")
            if declared_length != size:
                result["errors"].append(f"GLB declared length {declared_length} does not match file size {size}.")
            if magic == b"glTF" and version == 2 and declared_length == size:
                result["checks"].append("GLB v2 header and declared length are valid.")
    elif ext == ".fbx":
        binary = data.startswith(b"Kaydara FBX Binary")
        ascii_fbx = data.lstrip().startswith(b"; FBX")
        if not (binary or ascii_fbx):
            result["errors"].append("FBX signature not recognized (binary or ASCII).")
        else:
            result["checks"].append("FBX signature recognized.")
    elif ext == ".obj":
        try:
            text = path.read_text(encoding="utf-8", errors="strict")
            vertices = sum(1 for line in text.splitlines() if line.startswith("v "))
            faces = sum(1 for line in text.splitlines() if line.startswith("f "))
            if vertices < 3 or faces < 1:
                result["errors"].append(f"OBJ needs vertices and faces; found {vertices} vertices and {faces} faces.")
            else:
                result["checks"].append(f"OBJ geometry markers found: {vertices} vertices, {faces} faces.")
        except UnicodeDecodeError:
            result["errors"].append("OBJ is not valid UTF-8 text.")
    else:
        result["errors"].append("Unsupported extension. Use .glb, .fbx or .obj.")
    result["accepted"] = not result["errors"]
    return result

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("paths", nargs="+", help="Character asset files to validate")
    parser.add_argument("--report", default="character-asset-intake.json")
    args = parser.parse_args()
    results = []
    for raw in args.paths:
        path = Path(raw)
        if not path.is_file():
            results.append({"file": raw, "accepted": False, "checks": [], "errors": ["File does not exist."]})
        else:
            results.append(inspect(path))
    report = {"scope": "File integrity only; does not prove visual quality, rigging, animation, materials or Unity import.", "accepted": all(r["accepted"] for r in results), "assets": results}
    Path(args.report).write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["accepted"] else 1

if __name__ == "__main__":
    raise SystemExit(main())
