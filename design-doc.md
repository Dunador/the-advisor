# The Advisor — Game Design Document
*Version 0.2 — Updated with architecture and implementation decisions*

---

## Overview

**The Advisor** is a mobile-first incremental/idle game with turn-based (day-by-day) progression. The player takes the role of an immortal royal advisor who serves dynasty after dynasty across history, accumulating forbidden knowledge, influence, and hidden power across multiple lifetimes. The core tension is manipulating your ruler and kingdom for personal gain while managing the risk of exposure — either on your own terms, or at the ruler's mercy.

---

## Core Fantasy

You are never the ruler. You are the one who *makes* rulers. An immortal strategist who has outlasted every court you've served, resurfacing under new names across generations. No one knows you are the same advisor who brought down three dynasties ago. Your power is patient, invisible, and compounding.

---

## Platform & Technical Stack

- **Primary target:** Mobile (Android/iOS) and desktop browser
- **Framework:** Angular (standalone components, Angular 17+ syntax)
- **Styling:** SCSS, mobile-first responsive design
- **Layout:** Three-column desktop (Court | Actions | Resources), single column mobile
- **State management:** Angular Signals
- **Persistence:** localStorage (v1), cloud save via Node/Express backend (future)
- **Asset loading:** JSON data files via HttpClient, manifest pattern
- **Deployment target:** PWA initially, Capacitor wrapper for app stores later
- **No SSR/SSG** — purely client-side

---

## The Core Loop

### Day Structure (Turn-Based)

Each in-game day the player:

1. **Selects an action** from their available action menu
2. **Confirms** — the action executes
3. **Reviews the day summary** — gains are tallied, flavor text shown, risk assessed
4. **Watches for warning signs** — ambient messages hint at rising suspicion
5. **Repeats** until prestige conditions are met or forced

Days are a finite resource — the player is always racing against their own exposure. This creates strategic weight on every decision.

---

## Resources

| Resource | Display | Notes |
|---|---|---|
| **Leverage** | Exact number | Primary currency, earned through actions, spent on upgrades |
| **Suspicion** | Qualitative label | Never shown as a number — ambiguity is intentional |
| **Favor** | Exact number | Buffer that absorbs incoming risk |
| **Ruler Understanding** | Percentage | Tracks knowledge of current ruler, resets on new ruler |

### Suspicion Labels

| Range | Label |
|---|---|
| 0–10 | Unremarkable |
| 11–25 | Mildly Curious |
| 26–40 | Watched |
| 41–60 | Suspected |
| 61–80 | Endangered |
| 81+ | Marked |

Suspicion warnings only fire on **tier change** — escalation shows a warning message, reduction shows a positive message. No repeated daily noise.

---

## The Suspicion System

### Dual Pressure

**Daily Risk** — each action carries a risk value. High-reward actions spike risk. If daily risk crosses a threshold a negative event fires. Reactive pressure.

**Suspicion Timer** — an invisible slow-burning meter that increases every day regardless of actions. Represents the court becoming wise to your schemes over time. Strategic pressure.

The player manages both simultaneously — avoiding daily risk spikes while racing the suspicion timer toward a controlled prestige before it forces a bad outcome.

### Suspicion Mitigation

- Certain actions (Shift the Blame) actively reduce suspicion at leverage cost
- Certain upgrades (Loyal Servant, Courtly Manner) reduce the passive daily suspicion multiplier
- Suspicion reductions stack **multiplicatively** — no combination can fully eliminate the timer
- **No suspicion floor** — decimal values are allowed, enabling meaningful mitigation builds

### Warning Messages

Risk and suspicion are never shown as hard numbers. Ambient flavor text fires only on tier transitions:

*Escalation examples:*
- "You catch a courtier watching you a moment too long." (Mildly Curious)
- "The king raised an eyebrow at your guidance today." (Watched)
- "There are rumors flowing at the nearby tavern." (Suspected)
- "His Majesty seemed agitated with you today." (Endangered)
- "The nobles avoid your gaze. The walls themselves seem to whisper your name." (Marked)

*Reduction:*
- "You sense the mood in court shifting. The heat, it seems, has lessened."

---

## Prestige System

### Two Paths

**Controlled Ruination (Voluntary — High Reward)**
The player deliberately engineers the kingdom's collapse on their own terms. Yields the largest prestige currency rewards. Requires reaching a threshold of leverage and choosing to act.

**Execution / Exile (Forced — Low Reward)**
If the suspicion timer maxes out before the player prestiges voluntarily, the ruler sees through the advisor's schemes. Forced restart with diminished gains.

### The Risk/Reward Tension

A skilled player pushes as far as safely possible before triggering voluntary prestige — stretching their run to maximize rewards without tipping into the forced bad ending. The ambiguity of the suspicion system means this is never perfectly calculable.

### Prestige Currencies & Unlock System

Rather than skill trees (finite, feel like checklists), prestige unlocks **entirely new systems and gameplay dimensions**. Each currency type gates a different layer.

| Currency | Unlocks |
|---|---|
| **Political Capital** | Court Intrigue layer — noble factions as resource and risk vector |
| **Economic Influence** | Market layer — corner grain markets, fund guilds, financial leverage |
| **Popular Support** | Populace layer — common people as resource and threat |
| **Forbidden Knowledge** | Darker layer — higher risk/reward, arcane options |

Each prestige layer doesn't just make you stronger — it adds new things to watch, new levers to pull, new ways to fail. The longevity comes from **breadth across prestiges** rather than depth within a single run.

### Run Length Philosophy

- Runs are intentionally short to medium length (target ~30–50 days)
- Upgrade tree is designed so a focused player grabs 4–6 upgrades per run (not all of them)
- Early prestiges are frequent but small; later prestiges are rarer but transformative
- Players choose which currency to accumulate each run, creating identity and replayability

---

## The Ruler System

### Procedural Generation

Each run features a new ruler with:
- **Randomized name** from a pool of 15 (King/Queen prefix determines gender)
- **Randomized trait** independently assigned — names never map to fixed traits
- Players cannot memorize name-to-personality associations across runs

### Ruler Traits

| Trait | Risk Modifier | Reward Modifier | Notes |
|---|---|---|---|
| **Paranoid** | Counsel 1.0x, Maneuver 1.3x, Scheme 1.8x | 0.9x all | Heavily punishes schemes |
| **Vain** | Counsel 0.7x, Maneuver 0.9x, Scheme 1.1x | 1.3x counsel, 1.2x maneuver | Rewards counsel heavily |
| **Ambitious** | Counsel 1.1x, Maneuver 0.9x, Scheme 0.8x | Scheme 1.4x | Tolerates schemes, rewards boldness |
| **Indulgent** | All reduced | Standard | Slow suspicion buildup, volatile when triggered |
| **Shrewd** | Counsel 1.1x, Maneuver 1.3x, Scheme 1.5x | 0.85x all | Punishes everything, hard mode |

Risk and reward modifiers are **per category**, not flat — this makes trait discovery meaningful and changes optimal strategy each run.

### Ruler Understanding

- Tracks from 0–100% how well the advisor knows the current ruler
- Gained through Study the Ruler action and Psychological Study upgrade
- At 25/50/75/100% thresholds, **trait hints are revealed** in the Court panel
- Study the Ruler disappears from action list at 100% (no wasted actions)
- Understanding resets on new ruler (prestige), but meta-knowledge of trait types carries over

---

## Actions

### Categories

| Category | Risk Level | Notes |
|---|---|---|
| **Counsel** | Low | Safe leverage generation, ruler understanding |
| **Maneuver** | Medium | Higher leverage, deferred or moderate risk |
| **Scheme** | High | Maximum leverage, immediate suspicion cost |

### P0 Action List

| ID | Name | Category | Effect | Availability |
|---|---|---|---|---|
| offer_guidance | Offer Guidance | Counsel | +3 leverage | Always |
| study_ruler | Study the Ruler | Counsel | +1 leverage, +10 understanding | Until 100% understanding |
| place_rumor | Place a Rumor | Maneuver | +8 leverage, +6 deferred risk | Always |
| curry_favor | Curry Favor | Maneuver | +5 leverage, +4 favor, +3 risk | Always |
| shift_the_blame | Shift the Blame | Maneuver | -5 suspicion, costs 21 leverage | Requires Deflection Arts upgrade |
| redirect_funds | Redirect Treasury Funds | Scheme | +18 leverage, +12 risk | Always |
| forge_letter | Forge a Letter | Scheme | +10 leverage, +8 risk, noble trust -15 | Always |

### Action Economy

- Players begin with **1 action per day**
- Action count increases via underling upgrades over time
- All modifiers (ruler trait, upgrade bonuses) applied at resolution
- Actions are loaded from JSON data files — new actions added via data only

### Shift the Blame — Anti-Loop Design

Shift the Blame costs 21 leverage to prevent an infinite loop with passive leverage generation. At ~5 leverage/day income, break-even requires 4 productive days then 1 Shift the Blame day, netting exactly 0 suspicion over 5 days. The cost prevents this from being a free rotation piece — it is an emergency tool.

---

## Upgrades

### Cost System

- **Base cost:** 25 leverage
- **Multiplier:** 1.6× per upgrade purchased (global, not per branch)
- All upgrades share the same base cost — later upgrades are expensive because of accumulated multiplier, not individual pricing
- Players can grab ~4–6 upgrades per run before costs become prohibitive

| Upgrade # | Cost |
|---|---|
| 1st | 25 |
| 2nd | 40 |
| 3rd | 64 |
| 4th | 102 |
| 5th | 164 |
| 6th | 262 |

### Visibility & Lock System

- Upgrades are only shown if prerequisites are met
- Purchasing an upgrade may **lock** others — player warned if visible upgrades would be locked
- Purchasing an upgrade may **unlock** new ones — discovered naturally, not announced
- This creates a non-visual tree: flat list that evolves, no planning paralysis

### P0 Upgrade List

**UNDERLINGS BRANCH**

| ID | Name | Requires | Locks | Effect |
|---|---|---|---|---|
| street_informant | Street Informant | — | — | +2 leverage/day passive |
| court_gossip | Court Gossip | street_informant | loyal_servant | Replaces informant: +4 leverage/day, 50% chance +1 suspicion/day |
| loyal_servant | Loyal Servant | street_informant | court_gossip | Replaces informant: +2 leverage/day, passive suspicion ×0.75 |

**ADVISOR BRANCH**

| ID | Name | Requires | Locks | Effect |
|---|---|---|---|---|
| silver_tongue | Silver Tongue | — | — | Counsel actions +30% leverage |
| shadowed_steps | Shadowed Steps | — | — | All risk -20%, Scheme actions +10% leverage |
| courtly_manner | Courtly Manner | silver_tongue | deflection_arts | Passive suspicion ×0.75 |
| deflection_arts | Deflection Arts | silver_tongue | courtly_manner | Unlocks Shift the Blame action |

**INFORMATION BRANCH**

| ID | Name | Requires | Locks | Effect |
|---|---|---|---|---|
| keen_observation | Keen Observation | — | — | Study the Ruler +50% understanding gain |
| psychological_study | Psychological Study | keen_observation | read_the_room | +2 ruler understanding/day passive |
| read_the_room | Read the Room | keen_observation | psychological_study | Enhanced suspicion label granularity *(trap upgrade)* |

### Upgrade Design Notes

- Loyal Servant + Courtly Manner suspicion stack: passive suspicion ×0.75 × 0.75 = 0.5625/day. Heavy investment (4 upgrades) for significant mitigation.
- Shadowed Steps is the Scheme-focused entry point — dual purpose risk reduction and scheme reward bonus.
- Read the Room is intentionally a trap for min-maxers. Costs a multiplier slot for purely informational benefit.
- All upgrade effects stack **multiplicatively** for suspicion reduction, **additively** for leverage bonuses.

---

## Availability System

### Declarative Conditions

Actions and upgrades declare their own availability conditions as a JSON record. A generic evaluator checks all conditions — no hardcoded per-item logic in services.

```json
"availability": {
  "maxRulerUnderstanding": 99,
  "requiresUpgrade": ["keen_observation"],
  "minDay": 5
}
```

### Available Condition Keys

| Key | Type | Description |
|---|---|---|
| maxRulerUnderstanding | number | Hide when understanding exceeds value |
| minRulerUnderstanding | number | Require minimum understanding |
| requiresUpgrade | string[] | All listed upgrades must be purchased |
| requiresAction | string[] | All listed actions must be unlocked |
| minSuspicion | number | Only available at or above this suspicion |
| maxSuspicion | number | Only available at or below this suspicion |
| minDay | number | Only available from this day onward |
| maxDay | number | Only available until this day |
| minLeverage | number | Require minimum leverage |
| maxLeverage | number | Only available below this leverage |
| minFavor | number | Require minimum favor |
| rulerTrait | string | Only available for specific ruler trait |

### Extension

New condition types registered via `AvailabilityService.registerCondition(key, evaluatorFn)` at runtime. External modules can add conditions without touching core engine code.

---

## Visual Design

### Aesthetic

Parchment and ink, medieval document styling. Dark mode — deep brown backgrounds, gold accents, muted amber text. Designed for extended play sessions without eye strain.

### Color Palette

| Purpose | Color |
|---|---|
| Background | #1a1610 |
| Panel background | #2a2118 |
| Panel border | #6b4e1a |
| Primary text | #d4bc7a |
| Secondary text | #a89060 |
| Flavor text | #7a6840 |
| Gold accent | #c9a84c |
| Warning / risk | #c47a4a |
| Positive / good | #7ac47a |
| Event / insight | #7ab8c9 |
| Muted / passive | #6a6050 |

### Summary Entry Types

| Type | Color | Usage |
|---|---|---|
| action | Gold | Action taken, leverage gained |
| warning | Amber/red | Risk incurred, suspicion rising |
| event | Blue | Ruler reveals, discoveries |
| passive | Muted | Idle day, background events |
| positive | Green | Suspicion reduced, good outcomes |

### Layout

**Desktop:** Three columns — The Court (left) | Action Center (middle) | Resources & Upgrades (right)

**Mobile:** Single column — Title → Summary → Actions → Court → Resources → Upgrades

Column order on mobile controlled via CSS `order` property.

---

## Architecture

### Service Responsibilities

| Service | Dependencies | Responsibility |
|---|---|---|
| **ActionsLoaderService** | HttpClient only | Loads action JSON, exposes getAll() and getById() |
| **UpgradesService** | HttpClient only | Loads upgrade JSON, tracks purchased/locked state, computes active effects |
| **AvailabilityService** | None | Pure condition evaluator, extensible via registerCondition() |
| **SummaryBuilderService** | None | Pure text builder for day summary entries |
| **GameStateService** | ActionsLoaderService, UpgradesService, SummaryBuilderService | Owns all runtime game state, endDay() logic |
| **GameEngineService** | GameStateService, UpgradesService, AvailabilityService | Mediator — computes visible upgrades, action availability |

### Dependency Rules

- Data services (Loader, Upgrades, Availability, SummaryBuilder) must **never** depend on game services
- `GameStateService` must **never** depend on `ActionsService` or `GameEngineService`
- `GameEngineService` sits at the top of the dependency tree
- Components inject services as needed — no dependency rules on components

### Dependency Graph

```
ActionsLoaderService  ← no deps
UpgradesService       ← no deps
AvailabilityService   ← no deps
SummaryBuilderService ← no deps
GameStateService      ← ActionsLoaderService, UpgradesService, SummaryBuilderService
GameEngineService     ← GameStateService, UpgradesService, AvailabilityService
ActionPanel           ← GameStateService, GameEngineService, ActionsLoaderService
UpgradePanel          ← GameStateService, GameEngineService, UpgradesService
```

Note: `ActionsService` has been eliminated. `getByCategory()` filtering logic lives in `ActionPanel` directly. `getById()` lives in `ActionsLoaderService`.

### Data Files

All game content lives in `public/data/`:

```
public/data/
  actions/
    index.json        ← manifest listing action files
    p0-base.json      ← P0 action definitions
  upgrades/
    index.json        ← manifest listing upgrade files
    p0-base.json      ← P0 upgrade definitions
```

Adding new content = add a JSON file + add filename to index.json. No TypeScript changes required.

---

## Data File Schemas

### Action Schema

```json
{
  "id": "string — unique identifier",
  "name": "string — display name",
  "category": "counsel | maneuver | scheme",
  "description": "string — player-facing description",
  "flavorText": "string — italic flavor text",
  "unlocked": "boolean — false requires upgrade unlock",
  "effect": {
    "leverageGain": "number",
    "immediateRisk": "number",
    "delayedRisk": "number",
    "favorGain": "number",
    "rulerUnderstandingGain": "number",
    "suspicionReduction": "number",
    "leverageCost": "number",
    "nobleTrustReduction": "number"
  },
  "availability": {}
}
```

### Upgrade Schema

```json
{
  "id": "string — unique identifier",
  "name": "string — display name",
  "branch": "underlings | advisor | information",
  "description": "string — player-facing description",
  "flavorText": "string — italic flavor text",
  "shortEffect": "string — one line summary for Established section",
  "baseCost": "number — base leverage cost before multiplier",
  "requires": ["array of upgrade ids"],
  "locks": ["array of upgrade ids"],
  "replaces": "string | null — upgrade id this replaces",
  "unlocks": ["array of upgrade ids made visible"],
  "effects": {
    "passiveLeveragePerDay": "number",
    "dailySuspicionChance": { "chance": "0.0-1.0", "amount": "number" },
    "passiveSuspicionMultiplier": "number — e.g. 0.75",
    "categoryLeverageBonus": { "counsel|maneuver|scheme": "decimal" },
    "globalRiskReduction": "decimal — e.g. 0.20",
    "rulerUnderstandingBonus": "decimal — e.g. 0.50",
    "passiveRulerUnderstandingPerDay": "number",
    "unlocksAction": "string — action id",
    "enhancedSuspicionLabels": "boolean"
  },
  "availability": {}
}
```

---

## Prestige Design (Planned)

### Run End Conditions

**Voluntary Prestige (Ruination)**
- Player accumulates enough leverage and chooses to trigger ruination
- Reward scales with days survived, leverage accumulated, upgrades purchased
- Generates prestige currency based on how the run was played

**Forced Prestige (Execution)**
- Suspicion hits 100 — run ends involuntarily
- Smaller prestige currency reward
- Penalty framing — narrative message about being discovered

### Prestige Currency Choice

On prestige, the player chooses which currency to bank based on their playstyle that run:
- Heavy Counsel run → Political Capital
- Heavy Scheme run → Economic Influence
- High understanding run → Popular Support / Forbidden Knowledge

This rewards specialization and creates distinct run identities.

### Prestige Upgrades (Meta-progression)

Prestige upgrades persist across runs and are purchased with prestige currencies. They:
- Do **not** make runs trivially easy — they expand options and efficiency
- Unlock new action categories, upgrade branches, ruler interactions
- Amplify existing upgrade effects
- Open new prestige currency types in later tiers

### Run Reset

On prestige:
- Leverage, suspicion, favor, understanding reset to 0
- Purchased run upgrades reset
- New ruler generated
- Day resets to 1
- Prestige currencies and meta-upgrades persist

---

## Open Design Questions

- What is the exact suspicion value that triggers forced prestige? (Current thinking: 100)
- How many days is a target average run at P0? (Current thinking: 30–50)
- What does the voluntary prestige UI look like? Separate action? Always-available button?
- How is prestige currency amount calculated? Formula based on days + leverage + upgrades?
- What are the first P1 upgrades that unlock after first prestige?
- Should favor have a visible cap, or be unlimited?
- Noble trust reduction (from Forge a Letter) — what does it actually do mechanically when the faction system unlocks?
- localStorage save format and when to auto-save (every endDay()?)

---

## Deferred Features (Post-V1)

- Random event system
- Economic Influence layer (Markets)
- Popular Support layer (Populace)
- Forbidden Knowledge layer
- Full narrative/story content beyond flavor text
- Cloud save via Node/Express backend
- Capacitor wrapper for app store deployment
- Multiple action slots (currently locked at 1)
- PWA offline support

---

*Document maintained alongside codebase. Update as design evolves.*
*Last updated: During active development session*
