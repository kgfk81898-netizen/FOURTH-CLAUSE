# Autonomous Unity repair agent

The scheduled workflow checks the latest failed run of `unity-ci.yml`, asks an OpenAI model for a minimal evidence-based C# patch, and opens a pull request. It does **not** merge changes. The PR must pass CI and be reviewed.

## Required GitHub Actions secrets

Open the repository Settings → Secrets and variables → Actions and add:

- `OPENAI_API_KEY`: an API key for the OpenAI API. API usage is billed separately from a ChatGPT subscription.
- `REPAIR_BOT_TOKEN` (recommended): a fine-grained personal access token with access to this repository and permissions:
  - Contents: Read and write
  - Pull requests: Read and write
  - Actions: Read
  A token is used so a repair PR can trigger the validation workflow. If omitted, the built-in `GITHUB_TOKEN` may create the PR, but GitHub generally does not trigger another workflow from events created by that token.

Optional:
- `OPENAI_MODEL` is set to `gpt-4.1-mini` in the workflow and can be changed there.

## How it works

1. Runs every 5 minutes (GitHub Actions scheduled workflows do not support a 2-minute cron interval), or manually via Actions → Autonomous Unity repair agent → Run workflow.
2. Finds the latest failed Unity CI run on the default branch.
3. Reads failed-step logs and the three existing Unity C# scripts.
4. Requests a small patch from the model.
5. Rejects changes outside the explicit C# allow-list.
6. Opens a pull request instead of committing to the default branch.
7. The Unity validation workflow checks the pull request when a suitable token is configured.

## Limits

- The agent cannot operate Unity's graphical editor or visually play the game.
- Real Unity compilation and EditMode/PlayMode tests still require `UNITY_LICENSE` configured for the Unity CI workflow.
- It only proposes changes to the three allow-listed C# scripts. It does not implement missing gameplay features autonomously.
- This is currently one narrow repair agent, not a coordinated multi-agent development team. It does not create 3D art, animate characters, operate the Unity Editor, or play-test the game.
- No PR is created when there is no failed Unity CI run or when the model cannot provide a safe patch.
- The agent does not merge PRs.


## Specialist team workflow

A separate manual workflow is now available: **Actions → FOURTH CLAUSE specialist team → Run workflow**.

Enter one concrete task in the required Task field. The workflow asks five role-based agents to review the task in parallel:

- Technical Lead
- Gameplay Engineer
- Environment & Art Pipeline
- QA Engineer
- Narrative & Mission Designer

It uploads a `fourth-clause-team-review` artifact containing their separate recommendations and acceptance criteria. It is advisory only: it does not modify project files, create 3D assets, or merge code. The Director must choose one bounded implementation task after reviewing the report.

This workflow uses the same `OPENAI_API_KEY` secret listed above. If the secret is missing, the specialist run stops and no team report is produced.

## Daily unattended operation

Two scheduled workflows are configured:
- `.github/workflows/autonomous-daily-director.yml`: daily at 03:17 UTC. Runs the five specialist reviewers in parallel and uploads a daily prioritized engineering report.
- `.github/workflows/unity-repair-agent.yml`: daily at 03:47 UTC. Checks for a failed Unity CI run and may open a narrow repair PR.

Both workflows require the `OPENAI_API_KEY` repository secret. Without it, no model-powered work is performed. The daily director is advisory and produces a report; it does not autonomously implement new gameplay features. The repair agent only proposes a bounded repair for a detected Unity CI failure. Neither workflow merges changes.

For repair PRs to trigger CI automatically, configure `REPAIR_BOT_TOKEN` with the permissions above. For actual Unity Editor compilation and tests, configure a valid `UNITY_LICENSE` secret in the Unity CI workflow. Add billing limits to the OpenAI API project before enabling unattended runs.
