# 🌻 Voltopia

A Neko Atsume-style garden game where the coins come from real life. Plants and
objects give your garden **tags** (Wet, Bright, Tall…); creatures with tag
preferences wander in on their own schedule; watering costs Coins — and Coins
enter **only** from real-world sustainability actions measured against
Singapore's own guidelines. Traders deliver packages on verification, and
packages are the only source of rare seeds.

Design docs: [docs/ECONOMY.md](docs/ECONOMY.md) (the solved economy) and
[docs/SCHEME-v4.md](docs/SCHEME-v4.md) (the full scheme). Build laws: [CLAUDE.md](CLAUDE.md).

## Run it

Node lives in `~/.local/node` on this machine (not on the system PATH):

```bash
export PATH="$HOME/.local/node/bin:$PATH"
npm run dev        # → http://localhost:5173
npm test           # engine tests (vitest)
npm run build      # production build
```

## Demo controls

Press **`** (backtick) or the 🐞 button for the dev panel: time warp ×60/×1440,
+1h/+6h/+24h jumps, force-spawn any creature, summon any trader, grant coins,
instant growth, one-click **showcase garden** (the Otter build from
ECONOMY.md §2), and save reset. Everything a judge asks for fires in under
three seconds.

## Architecture in one paragraph

**Never tick.** All game state derives from `(storedState, now)` via one pure,
seeded catch-up pass — [src/engine/catchup.ts](src/engine/catchup.ts) — run on
load and whenever the UI's render timer notices pending work. The game clock
([src/engine/clock.ts](src/engine/clock.ts)) maps real time to game time
through an anchor pair, so `TIME_SCALE = 1440` accelerates watering windows,
growth gaps, spawn ticks and visits together. Every tunable number lives in
[src/config/balance.ts](src/config/balance.ts); all content (plants, objects,
creatures, slots, quests, traders, cosmetics) in
[src/config/content.ts](src/config/content.ts). State persists to
localStorage (zustand store in [src/state/store.ts](src/state/store.ts)).

**Integrity:** there is no `<input type="file">` anywhere in this app. Quest
evidence comes from a live camera stream only
([src/capture/CameraCapture.tsx](src/capture/CameraCapture.tsx)), deduplicated
by perceptual hash (dHash), with paired-capture correlation for the top
evidence tier. Evidence strength scales rewards ×1.0/×1.25/×1.6/×2.0 — it
never gates them.

## Status

P0 complete and browser-verified: garden scene + slot placement + live tag
panel · seeded spawn engine with the two-stage rarity roll · recording,
sightings and clues · Field Guide (bestiary + herbarium) · watering, growth
gaps, dormancy (plants never die) · inventory + frozen shelving · quests with
evidence tiers, personal baselines and bill benchmarks · four trader tiers
with escalating package ceremonies · shop, bramble clearing, expansions ·
dev/demo panel · 31 engine tests.

**Mobile format & art:** portrait phone layout (letterboxed on desktop), all
tabs as bottom sheets (tree button → Shop / Quests / Social / Profile / Field
Guide), and ~80 original cartoony vector sprites in
[src/ui/art.tsx](src/ui/art.tsx) — no platform emoji anywhere. Theme tokens
live in the `@theme` block of [src/index.css](src/index.css), staged for the
"Habitat Garden States" design file (import pending — see CLAUDE.md).

Not built yet (P1): friends backend (Social tab ships with demo data),
Ecovolt mock connection screen, peephole panel / phone-widget mock, onboarding.
