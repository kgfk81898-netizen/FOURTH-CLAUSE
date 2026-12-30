# AI-assisted development and Android QA

This repository is prepared for three complementary helpers:

1. GitHub Copilot cloud agent — repository-aware coding work and pull requests. The profiles in .github/agents/ specialize gameplay engineering, Android QA, and visual direction. Copilot availability depends on the account plan and repository settings; these files do not activate a subscription or start agents automatically.
2. OpenAI vision review — the Android workflow can send its emulator screenshots to the OpenAI Responses API and attach an advisory visual report to the run.
3. Android emulator + ADB — deterministic install, launch, touch-input, screenshot, and log capture inside GitHub Actions.

## Enable AI screenshot review

Add a repository Actions secret named OPENAI_API_KEY:

GitHub repository → Settings → Secrets and variables → Actions → New repository secret.

The key is read only by the workflow at runtime. Never put it in source files, workflow literals, screenshots, or commits. The workflow uses the OpenAI Responses API with a vision-capable model to inspect the three emulator screenshots. The report is advisory and is uploaded with the test evidence; it does not turn a failed smoke test into a pass.

If the secret is absent, the Android smoke test still runs and the artifact explains that AI review was skipped. API usage may incur OpenAI API charges and is separate from a ChatGPT subscription.

## Use the repository agents

Open GitHub Copilot agents for this repository and select:
- Android Gameplay QA for screenshots, logcat, launch failures, and reproducible test plans.
- Three.js Gameplay Engineer for code changes in the shipped web/Capacitor game.
- Visual Art Director for screenshot-based visual feedback.

Cloud-agent availability depends on Copilot plan/settings. Agents should work on a branch or pull request; review changes before merging.

## Device-farm direction

The current emulator remains the immediate CI gate. Firebase Test Lab can provide device matrices, Robo exploration, and game-loop tests, but Google has announced its retirement on September 30, 2027 and recommends migration to the Developer Device Platform. Do not invest in a new long-lived Firebase Test Lab integration without evaluating that successor. Device-farm execution also requires a Google Cloud project, billing/quota review, and credentials.

## Trust model

- Emulator screenshots and logs are the evidence.
- AI reports are diagnostic suggestions, not authoritative test verdicts.
- Human review is required before accepting visual changes or merging an agent pull request.
- A real physical-device check is still required before calling the Android release production-ready.

## Codex engineering assistant

The repository includes a manual, review-first Codex workflow:
- GitHub → Actions → **Codex AI engineering assistant** → Run workflow.
- Choose target branch and describe one focused engineering task.
- Codex runs in a restricted workspace and creates a patch artifact.
- A separate job, without the OpenAI API key, applies the patch and opens a pull request.
- Review the PR and CI results before merging. The workflow never merges automatically.

Requires the repository Actions secret OPENAI_API_KEY. Codex API usage is billed separately from ChatGPT subscriptions. This workflow is manual by design: it does not let an AI agent make unattended production changes.

## Agent coordination and acceptance rules

The repository-root `AGENTS.md` is the shared contract for every coding agent. It defines specialist roles (coordinator, gameplay, visual, Android QA, performance, independent reviewer), required evidence, and a review-before-merge boundary. Read it before using Copilot or Codex. The Codex workflow accepts one focused task per run and produces a reviewable pull request; it is not an unattended release bot.

Recommended sequence:
1. Coordinator writes a measurable task and acceptance criteria.
2. Gameplay or performance specialist makes a narrow implementation.
3. Android QA runs the emulator workflow and captures evidence.
4. Visual reviewer and independent code reviewer inspect screenshots and diff.
5. Human reviews and merges only when all relevant checks pass.

Do not run multiple agents editing the same branch concurrently. Parallel agents should work on separate branches or return review-only findings to avoid conflicting edits.

Additional Copilot specialist profiles now included on the default branch:
- **Technical Lead** — decomposes work and coordinates specialists.
- **Performance Engineer** — investigates measured WebGL/mobile performance.
- **Independent Reviewer** — adversarially reviews diffs, regression risks, and evidence.

Together with the existing gameplay, Android QA, and visual profiles, this gives six focused roles. They are selectable Copilot agent profiles, not six agents running continuously in the background. Use one lead to coordinate and require review before merge.
