# Voltopia — build rules
- Read docs/ECONOMY.md and src/config/balance.ts before changing any number.
- ALL tunable values live in balance.ts. Never hardcode a number in a component.
- NEVER tick. All time-based state derives from (storedState, now) as a pure
  function, computed in one catch-up pass on load. No setInterval for game state.
- No <input type="file"> in any capture flow. Camera stream only.
- Plants never die. Dormant is recoverable and costs nothing already earned.
- Every step must end in something demonstrable.

## Source of truth, in precedence order
1. `docs/ECONOMY.md` — solved economy, slot layout, two-stage spawn, shelving
   ruling, measurability fixes. Supersedes §1, §4, §7 of Scheme v4.
2. `src/config/balance.ts` — every tunable number, with the reasoning inline.
3. `docs/SCHEME-v4.md` — full game scheme (clean text of the PDF in the same
   folder). Where it contradicts ECONOMY.md, ECONOMY.md wins.

## Decisions already made (do not relitigate)
- Shelved plants are FROZEN (no thirst, no cost, state preserved). They
  contribute 0 tags, so a shelved garden spawns nothing — that's the exploit
  answer. Only Mature + Healthy plants may be shelved.
- Spawning is the two-stage roll (tier odds, then tag-fit within tier), with
  ×0.4 damping on already-recorded creatures. Never the old multiplicative
  formula.
- No thirst window under 24 h, ever.
- Legendary seeds: Wizard (benchmark quests, ~monthly) or 2% Night Market drop.
- Evidence tiers scale rewards (×1.0/×1.25/×1.6/×2.0), never gate them.
- Packages are never purchasable. Coins enter only from real-world actions
  (+ login and first-record bonuses). No in-game coin grinding.
- Cosmetics split in two classes: creature-unlocked trophy sets vs generic
  decor. Only decor appears in shop/packages.
- "Water all" needs a confirmation showing total cost, defaulting to
  only-what's-thirsty.

## Architecture
- Game clock: `src/engine/clock.ts`. All stored timestamps are in GAME time.
  TIME_SCALE re-anchors the clock; it must accelerate every timed system at
  once (demo mode = 1440).
- The only way game state advances is `catchUp(state, gameNow)` — pure,
  deterministic (seeded RNG with persisted counter), idempotent for the same
  inputs. UI may re-render on a timer; game state may not tick on one.
- Persistence: localStorage, versioned save, `src/state/store.ts` (zustand).
- Content catalog (plants/objects/creatures/quests/slots): `src/config/content.ts`.
- Engine tests: `npm test` (vitest, engine only — pure functions).

## Running
- Node lives at `~/.local/node/bin` (installed locally, not on system PATH):
  `export PATH="$HOME/.local/node/bin:$PATH"` first, then `npm run dev`.
