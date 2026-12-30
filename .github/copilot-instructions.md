# FOURTH CLAUSE — Copilot instructions

## Project reality
- The Android product is a Capacitor 6.2.1 wrapper around a browser-based Three.js ES-module game.
- The primary mobile branch is android/capacitor-wrapper.
- The gameplay implementation is in src/main.js; HTML is in index.html; styles are in style.css.
- UnityProject/ is a separate/experimental path. Do not assume it is the shipped Android build.
- The Android package id is com.fourthclause.game.

## Non-negotiable engineering rules
- Read the existing code before changing it. Make small, focused changes.
- Preserve the current game, mission progression, save compatibility, touch controls, and landscape layout.
- Never claim an Android fix works because JavaScript syntax or APK compilation passed.
- A mobile change is not verified until the emulator test has launched the app and the screenshots/logs have been inspected.
- Treat WebGL context loss, shader failures, module-loading errors, blank canvases, and uncaught WebView errors as real failures.
- Do not add API keys, credentials, signing keys, or personal data to the repository.
- Keep AI review advisory: it must not silently modify source code or mark a failing test as passed.
- Do not change the default branch or merge changes without explicit user approval.

## Validation
- Run node --input-type=module --check < src/main.js.
- Check that all mobile DOM selectors exist in index.html before wiring listeners.
- Build and install the Android debug APK.
- Capture launch, after-start, and after-controls screenshots plus logcat.
- Review screenshot evidence; report what was actually observed and what remains untested.
