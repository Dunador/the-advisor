# The Advisor

A mobile-first incremental strategy game built with Angular 21. You are an advisor to a powerful — and dangerous — ruler. Accumulate leverage, navigate court politics, avoid suspicion, and when the time is right, engineer the collapse of the kingdom and begin again somewhere new.

## About

The Advisor is a run-based strategy game where each run has you serving a randomly generated ruler with a unique personality trait. Your goal is to build influence while keeping suspicion low enough to survive. Every ruler is different. Every run ends — the question is whether it ends on your terms.

**Core loop:**
- Take actions each day to gain leverage, manage suspicion, and study your ruler
- Purchase upgrades mid-run to unlock new capabilities and shape your strategy
- End your run voluntarily (full prestige reward) or get forced out when suspicion reaches 100 (reduced reward)
- Between runs, spend prestige currency on permanent meta-upgrades that carry forward into every future run

**Prestige currencies:**
- **Political Capital** — court influence and reputation
- **Economic Influence** — resources and cost reduction
- **Popular Support** — street-level intelligence and goodwill
- **Forbidden Knowledge** — dangerous methods that bend the rules

## Getting Started

**Prerequisites:** Node.js 18+, Angular CLI 21

```bash
cd the-advisor
npm install
ng serve
```

Open `http://localhost:4200` in your browser. The game auto-saves to localStorage after each day queue execution.

## Building for Production

```bash
ng build
```

Output goes to `dist/`. The game is a fully client-side SPA with no backend requirements.

## Project Structure

```
src/app/
  components/       # UI components (action-panel, queue-panel, upgrade-panel, etc.)
  models/           # TypeScript interfaces (GameState, Action, Upgrade, etc.)
  services/         # Game logic (GameStateService, UpgradesService, GameEngineService, etc.)

public/data/
  actions/          # Action definitions (JSON) — add new actions here, no TypeScript needed
  upgrades/         # In-run upgrade definitions (JSON)
  meta-upgrades/    # Persistent meta-upgrade definitions (JSON)
```

All game content lives in `public/data/` JSON files. Adding new actions, upgrades, or meta-upgrades requires only JSON — no TypeScript changes needed.

## Save Data

The game uses two localStorage keys:
- `advisor-save` — current run state (clears on prestige or forced end)
- `advisor-meta` — persistent prestige currency and meta-upgrades (never cleared)

Bumping `SAVE_VERSION` in `src/app/models/save-data.ts` will invalidate old run saves on next load.

## Design Notes

- **No real-time loop** — the game is turn-based. Days advance only when the player executes their order queue.
- **Action queue** — players queue up to 5 actions (expandable via meta-upgrades), then execute them as a batch. The game resolves each day in sequence and stops early if something meaningful happens.
- **Hidden information** — exact numbers are intentionally obscured from the player. Suspicion is shown as a label (Unremarkable → Watched → Suspected → Endangered → Marked), not a raw value.
- **Data-driven content** — ruler traits, action effects, upgrade trees, and meta-upgrades are all JSON. The engine reads them; it does not hardcode them.

## Tech Stack

- Angular 21 (standalone components, signals, no SSR)
- Angular 17+ template syntax (`@if`, `@for`)
- No external UI libraries
- localStorage for persistence
