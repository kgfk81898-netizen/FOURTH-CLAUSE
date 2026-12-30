# FOURTH CLAUSE — Android build

This wrapper packages the existing browser prototype as an Android application with Capacitor. It does not convert the game to a native Unity project.

## Automated build

1. GitHub Actions runs **Build FOURTH CLAUSE Android APK** on pushes to the Android wrapper branch or when manually dispatched.
2. The workflow copies the game's local HTML, CSS, JavaScript and Three.js module into Capacitor's web directory.
3. Capacitor generates the Android project and sets the game activity to landscape.
4. Gradle builds a debug APK and uploads it as the workflow artifact named `fourth-clause-android-debug-apk`.

## Installing

Download `app-debug.apk` from the successful workflow's Artifacts section, transfer it to the Android phone and install it. Android may ask to allow installation from that source.

## Important limitations

- This is a debug APK for testing, not a Play Store release or signed production build.
- The app packages the current browser prototype. It is not the Unity game.
- The app still needs real-device testing for graphics, touch input, performance, audio and Android lifecycle behavior.
- If the browser prototype has a JavaScript or WebGL runtime error, wrapping it does not fix that underlying game error.
