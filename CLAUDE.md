# Voltopia — build rules
- Read docs/ECONOMY.md and src/config/balance.ts before changing any number.
- ALL tunable values live in balance.ts. Never hardcode a number in a component.
- NEVER tick. All time-based state derives from (storedState, now) as a pure
  function, computed in one catch-up pass on load. No setInterval for game state.
- No <input type="file"> in any capture flow. Camera stream only.
- Plants never die. Dormant is recoverable and costs nothing already earned.
- Every step must end in something demonstrable.
- NO platform emoji anywhere in the UI. All art is hand-drawn cartoony SVG in
  src/ui/art.tsx (sprite id = species id). Monochrome text glyphs (✓ ✕) are fine.
- Mobile phone format: portrait scene (viewBox 1000×1600) inside .phone-frame;
  desktop letterboxes the sides. Never revert to landscape.
- Theme tokens live in the @theme block of src/index.css and FOLLOW THE
  PUBLISHED DESIGN artifact "Garden growth stages review"
  (https://claude.ai/code/artifact/f47703a2-a34b-4331-ae24-8dc88e4040cc):
  ink #57422e, Caprasimo display + Figtree body (served from public/fonts —
  the design's own woff2 files), gold #e2b13c coins, terracotta #c67139 CTAs,
  sage greens, cream cards with 2px ink borders (.ds-card / .ds-pill).
- UI structure per that design: tree "Tabs" button TOP-LEFT opens the menu
  (Garden/Shop/Missions/Inventory/Parcels/Field Guide/Social); DAY chip
  top-right; dev ×100 toggle in the status row; floating Field Guide album
  card at the bottom. Garden tag totals are NEVER shown to players.
- Watering: TAP a plant waters it (pour animation); when watering does
  nothing, tap inspects instead. LONG-PRESS or shift-click a plant opens the
  Water-all confirmation. There is no standalone water-all button.
- Rewards are MAGIC SEEDS, not parcels. One deliverer: the Garden Gnome
  (src/ui/art.tsx `gnome`). Mission tier → seed rarity (common/rare/epic/
  legendary) in balance.ts (MAGIC_SEED_BY_*). Seeds wait in the "Magic Seeds"
  tab; growing is a press-and-hold gacha (src/ui/GnomeLayer.tsx). Each seed
  rarity has a GUARANTEED floor form (SEED_FLOOR: common→seedling … legendary→
  huge_tree — a legendary seed ALWAYS makes a huge tree). Each watering charge
  runs ONE promotion check (engine attemptPromote): promotions up to the floor
  always succeed; above the floor they gamble on PROMOTE_CHANCE (Brawl-Stars
  odds) and the first failure LOCKS the seed there. Higher promotions charge
  longer (PROMOTE_HOLD_MS) for suspense. There is NO growth bar — a circular
  charge ring + the seed's grow animation only. growMagicSeed pays FORM_LOOT
  for the settled form (tree/huge pay multiple rewards). The charge loop uses
  setInterval, NOT rAF (rAF pauses in hidden tabs). The four traders are gone.
- OCR mission verification is Tesseract.js, self-hosted from /public/tess —
  this MUST include the tesseract-core-*.wasm BINARIES, not just the *.wasm.js
  loaders (missing binaries = OCR silently fails to init). Rules in balance.ts
  OCR_RULES. OCR GATES the photo tier: aircon/label photos only verify when
  the number reads valid; on a miss, or if the scanner can't start, there is
  NO silent photo accept — only an explicit Declared (tier-1) fallback.
  tesseract.js is dynamically imported so a load failure can't block boot.
- The walk/cycle/transport mission uses TransportConnect (no photo): Phone
  location (REAL navigator.geolocation — permission + fix) plus mocked
  Strava/Runna/Anywheel links. A successful connect completes it at the paired
  tier (tier 3 → rare magic seed). Real service OAuth is a P1 backend.
- The 5-minute shower is a live game-time timer (src/ui/ShowerTimer.tsx): a
  bird bath drains as a kingfisher swims; finishing grants a rare magic seed.
  The timer IS the intervention, not a gate. Dev ×100 makes it demo-able.
- Clicking an empty garden slot suggests plantable seeds/shelved items that
  fit that slot type (SlotPopover in GardenScene).
- The Tabs tree button is ICON-ONLY (no label). Munchkin the munchkin cat is
  every garden's starting animal: resident on the veranda (tappable chatter),
  default avatar/companion, and the voice of the one-time tutorial
  (src/ui/Tutorial.tsx, gated by game.tutorialDone; old saves skip it). The
  loading screen (src/ui/LoadingScreen.tsx) is "board no. 6" in the design's
  language — olive rays, framed Munchkin, Caprasimo wordmark.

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
