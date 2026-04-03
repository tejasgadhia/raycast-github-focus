# GH Focus

Configurable Raycast extension for GitHub triage.

## What It Does

- Shows a menu bar summary of GitHub issues across two configurable account slices
- Lets pinned repos rise to the top and open directly into a focused browser workspace
- Supports a work-first setup without hard-coding any specific org or repository
- Includes a settings dashboard and onboarding guide for first-time setup

## Commands

- `GH Focus`: menu bar scanning and jump-off surface
- `GH Focus Browser`: searchable browser with repo focus and detail pane
- `GH Focus Settings`: dashboard for navigating Raycast's split preference panes

## Onboarding

See [ONBOARDING.md](./ONBOARDING.md) for first-run setup.

## Local Development

```bash
npm install
npm run build
npm run lint
npm run dev
```

## Notes

- This is currently set up for local Raycast use, not store publishing.
- `npm run build` passes locally.
- `npm run lint` runs contributor-facing ESLint + Prettier checks.
- `npm run lint:raycast` runs Raycast CLI validation, which still expects `package.json.author` to be a real Raycast Store handle.
