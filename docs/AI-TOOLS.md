# FOURTH CLAUSE — AI and automated QA

## Current architecture
- GitHub Actions builds the Capacitor Android APK.
- Android Emulator + ADB performs installation, launch, screenshot capture, and crash-log collection.
- Maestro executes a repeatable user flow against the Android accessibility/UI layer. Flow: .maestro/flows/android-smoke.yaml.
- OpenAI Responses API reviews emulator screenshots and writes an advisory report.
- GitHub Copilot custom agents provide specialist instructions for gameplay engineering, Android QA, and visual direction.

## Enable OpenAI visual review
Create a repository Actions secret named OPENAI_API_KEY in GitHub Settings → Secrets and variables → Actions. Never commit the key. The API call may incur usage charges and is separate from a ChatGPT subscription. If the secret is absent, all Android/ADB/Maestro tests still run and the report says AI review was skipped.

## Copilot custom agents
The profiles are stored in .github/agents/. GitHub documents cloud-agent availability for paid Copilot plans. Profiles in this branch are not automatically active in the default branch until merged. Use the GitHub Copilot Agents page, select this repository and branch, then select a specialist. Review all proposed changes before merging.

## What passing means
- APK build passing means only that an APK was produced.
- ADB passing means installation/launch and scripted input did not trigger the configured crash signatures.
- Maestro passing means the configured UI journey and assertions completed.
- AI visual review is advisory and cannot convert a failed test into a pass.
- A physical Android device test is still required before release readiness.

## Further expansion
Maestro Cloud supports managed device testing but requires a separate paid plan and API key. Do not enable cloud spending automatically. First establish stable local emulator flows and inspect their evidence.
