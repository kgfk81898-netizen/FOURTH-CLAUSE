#!/usr/bin/env bash
set -euo pipefail

ROOT="${GITHUB_WORKSPACE:?GITHUB_WORKSPACE is not set}"
cd "$ROOT"
APK="$ROOT/android/app/build/outputs/apk/debug/app-debug.apk"
RESULTS="$ROOT/test-results"
SCREENSHOTS="$RESULTS/screenshots"

echo "Workspace: $ROOT"
echo "APK: $APK"
if [[ ! -s "$APK" ]]; then
  echo "::error::Debug APK is missing or empty."
  echo "Available APK outputs:"
  find "$ROOT/android/app/build/outputs" -type f -name '*.apk' -print 2>/dev/null || true
  exit 1
fi

file "$APK"
ls -lh "$APK"
mkdir -p "$SCREENSHOTS"

adb wait-for-device
BOOT=""
for attempt in $(seq 1 60); do
  BOOT="$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)"
  [[ "$BOOT" == "1" ]] && break
  sleep 2
done
if [[ "$BOOT" != "1" ]]; then
  echo "::error::Android emulator did not finish booting."
  adb devices -l
  exit 1
fi

adb devices -l
adb install -r "$APK"
adb shell am force-stop com.fourthclause.game || true
adb shell monkey -p com.fourthclause.game 1
sleep 35
adb exec-out screencap -p > "$SCREENSHOTS/01-launch.png"

SIZE="$(adb shell wm size | tail -n 1 | tr -d '\r' | awk -F': ' '{print $2}')"
WIDTH="${SIZE%x*}"
HEIGHT="${SIZE#*x}"
if [[ -z "$WIDTH" || -z "$HEIGHT" ]]; then
  echo "Could not determine emulator display size: $SIZE"
  exit 1
fi

# The start button sits left of center in the landscape title panel.
adb shell input tap "$((WIDTH * 39 / 100))" "$((HEIGHT * 65 / 100))"
sleep 12
adb exec-out screencap -p > "$SCREENSHOTS/02-after-start.png"
if cmp -s "$SCREENSHOTS/01-launch.png" "$SCREENSHOTS/02-after-start.png"; then
  echo "::error::Start-button tap did not leave the title screen."
  exit 1
fi
adb shell dumpsys meminfo com.fourthclause.game > "$RESULTS/android-memory.txt"
adb shell dumpsys activity processes com.fourthclause.game > "$RESULTS/android-activity-processes.txt" || true
adb shell ps -A > "$RESULTS/android-process-list.txt"
grep -iE 'webview.*sandboxed_process|sandboxed_process.*webview' "$RESULTS/android-process-list.txt" > "$RESULTS/webview-renderer-processes.txt" || true
RENDERER_PIDS="$(grep -E 'Isolated.*SandboxedProcessService' "$RESULTS/android-activity-processes.txt" | sed -nE 's/.* ([0-9]+):.*/\1/p' | sort -u || true)"
for PID in $RENDERER_PIDS; do
  adb shell dumpsys meminfo "$PID" > "$RESULTS/webview-renderer-memory-$PID.txt" || true
done
adb shell dumpsys gfxinfo com.fourthclause.game framestats > "$RESULTS/android-frame-stats.txt"
adb shell getprop ro.build.version.release > "$RESULTS/android-version.txt"
adb shell getprop ro.build.version.sdk >> "$RESULTS/android-version.txt"

adb shell input swipe "$((WIDTH / 10))" "$((HEIGHT * 4 / 5))" "$((WIDTH * 18 / 100))" "$((HEIGHT * 4 / 5))" 1200
sleep 3
adb shell input tap "$((WIDTH * 9 / 10))" "$((HEIGHT * 4 / 5))"
sleep 5
adb exec-out screencap -p > "$SCREENSHOTS/03-after-controls.png"
if cmp -s "$SCREENSHOTS/02-after-start.png" "$SCREENSHOTS/03-after-controls.png"; then
  echo "::error::Gameplay screenshot did not change after touch controls; input may not be working."
  exit 1
fi
adb logcat -d -t 12000 > "$RESULTS/logcat.txt"
grep 'FOURTH_CLAUSE_PERF' "$RESULTS/logcat.txt" > "$RESULTS/performance-telemetry.txt" || true

python3 - <<'PY'
from pathlib import Path
import struct
for path in sorted(Path("test-results/screenshots").glob("*.png")):
    data = path.read_bytes()
    if len(data) < 4096 or data[:8] != b"\x89PNG\r\n\x1a\n":
        raise SystemExit(f"Invalid or suspiciously small screenshot: {path} ({len(data)} bytes)")
    width, height = struct.unpack(">II", data[16:24])
    if width < 640 or height < 360:
        raise SystemExit(f"Unexpected screenshot resolution: {path} {width}x{height}")
    print(f"Captured {path}: {width}x{height}, {len(data)} bytes")
PY

if grep -E "FATAL EXCEPTION|Fatal signal [0-9]+|Process: com\\.fourthclause\\.game|Uncaught (TypeError|ReferenceError|SyntaxError)|Cannot read properties of (null|undefined)" "$RESULTS/logcat.txt"; then
  echo "Android or WebView JavaScript crash signature detected; see test-results/logcat.txt"
  exit 1
fi

printf 'APK installed and launched. Screenshots: 01-launch, 02-after-start, 03-after-controls.\n' > "$RESULTS/report.txt"
test -s "$SCREENSHOTS/01-launch.png"
test -s "$SCREENSHOTS/02-after-start.png"
test -s "$SCREENSHOTS/03-after-controls.png"
# Treat the emulator run as a performance test, not merely an installation test.
python3 - <<'PY'
from pathlib import Path
import json, re
p=Path("test-results/performance-telemetry.txt")
lines=p.read_text(errors="replace").splitlines() if p.exists() else []
samples=[]
for line in lines:
    match=re.search(r"\[FOURTH_CLAUSE_PERF\]\s*(\{.*\})",line)
    if match:
        try: samples.append(json.loads(match.group(1)))
        except json.JSONDecodeError: pass
if not samples:
    raise SystemExit("No FOURTH_CLAUSE_PERF telemetry was captured.")
sample=samples[-1]
print("Final renderer telemetry:",json.dumps(sample,sort_keys=True))
limits={"fps":12.0,"drawCalls":2500,"triangles":450000,"geometries":5000}
failed=[]
for key,limit in limits.items():
    value=float(sample.get(key,0))
    exceeded = value < limit if key=="fps" else value > limit
    if exceeded:
        failed.append(f"{key}={value} (limit {'>=' if key=='fps' else '<='} {limit})")
if failed:
    raise SystemExit("Android performance budget exceeded: "+"; ".join(failed))
PY
echo "Android smoke test completed. Screenshots and logcat are ready."
