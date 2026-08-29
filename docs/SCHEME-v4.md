# Garden Game — System Scheme (v4)

> Clean-text copy of `garden-game-scheme-v4.md.pdf` for grepping. §1 (economy),
> §4 (shelving), §7 (spawn formula) are **superseded by `ECONOMY.md`** — where
> they disagree, ECONOMY.md wins.

Target: TypeScript web app, presented full-screen on a laptop as a desktop
application, plus a mobile companion widget (§14).

## 0. The game in one paragraph
You keep a garden. Plants and objects give the garden tags (Fragrant, Wet,
Shady…). Creatures have tag preferences and wander in on their own schedule. If
you're at the app when one arrives you record it in your Field Guide; if not,
you get a silhouette and a clue. Plants need watering, watering costs Coins,
and Coins come only from real-world resource actions measured against
Singapore government guidelines. Completing those actions summons a wandering
trader who leaves a package — and packages are the only source of rare seeds.
Rare creatures are the flex — you show them off on your profile and compare
with friends.

## 1. Economy (superseded by ECONOMY.md — kept for the two hard rules)
One currency: Coins. Nothing else.
- Coins only enter from real-world actions, plus a small daily login and
  first-record bonuses. No in-game grinding.
- Packages are never purchasable. They only arrive from verified real-world
  actions. With seed splicing removed (§4), packages are the entire source of
  rare plants.

Flow: REAL-WORLD ACTION → COINS → water, seeds, objects, unlock slots,
cosmetics; (on verification) → TRADER ARRIVES → PACKAGE → seeds, objects,
cosmetics.

## 2. Garden layout — Neko Atsume style
Hand-drawn scene, not a visible grid: lawn, shaded corner under a tree, pond
edge, paved porch, fence. Underneath the art sit anchor slots, invisible during
normal play. Open the Inventory, select an item → all slots that item can
occupy light up, everything else dims. Place, cancel, or swap. On confirm,
slots go invisible again.

Slot types — every item declares which types it accepts:

| Type | Accepts | Example slots |
|---|---|---|
| Soil | Plants | Lawn beds, planter box |
| Water's edge | Wet-tag plants, water objects | Pond rim |
| Paving | Objects only | Porch, stepping stones |
| Vertical | Hanging objects | Fence, wall hook |
| Elevated | Objects, small plants | Tree branch, window ledge |

Start: 8 slots open, 8 more "overgrown" — drawn as bramble, cleared with Coins
at rising prices. Clearing one should be a satisfying visual moment.
Remembers per slot: position, type, locked/unlocked, occupant.

## 3. Inventory & shelving (ruling updated in ECONOMY.md §4: shelved = frozen)
Everything owned lives in the Inventory, one always-visible button.
Tabs: Seeds · Plants · Objects · Cosmetics.

| Item | Can shelve? |
|---|---|
| Object | Always, free |
| Plant — Mature & Healthy | Yes |
| Plant — Mature & Dormant | No. Water it first |
| Plant — Seed/Sprout/Growing | No. It's still rooting |
| Seed | N/A, seeds live in inventory until planted |

A shelved mature plant keeps its stage — you never lose growth time by
rearranging. Shelving is the strategy layer: swap into a Wet build to hunt the
Otter, then a Fruiting+Tall build for the Hornbill. Make swapping fast.

## 4. Plants, watering, dormancy
Seed splicing and cross-pollination are CUT. Seeds come from the Shop (base
tier) or trader packages (everything better).

Lifecycle: Seed → Sprout → Growing → Mature. Each stage needs N waterings and
a minimum real-time gap (numbers in balance.ts) — no rushing by spamming water.

Dormancy, not death:
- Healthy = watered within thirst window → full tag contribution.
- Dormant = window missed → contributes 0 tags, visibly closed up/grey, cannot
  be shelved. Plants NEVER die. Watering restores Healthy instantly, no
  penalty. You lose progress you would have made, never progress you already
  made.

"Water all" button covering garden and inventory (confirmation per ECONOMY.md).
Remembers per plant: catalog id, stage, waterings toward next stage, last
watered, healthy/dormant, in-garden or shelved.

## 5. Objects
Never wilt, no upkeep, one-time purchase, shelve freely. Flat tag bonuses or
spawn multipliers (Bird Bath: Wet +3, bird ×1.15). Objects are the safe
permanent way to shape a garden; plants are the high-upkeep, high-ceiling way.

## 6. Tags
Seven: Bright · Fragrant · Shady · Fruiting · Wet · Tall · Cosy.
Garden tag value = sum over all occupied slots. Dormant contributes 0. Shelved
contributes 0. A persistent Garden Profile panel shows live totals — always
visible. Players need to see cause and effect.

## 7. Creature spawning (formula superseded by ECONOMY.md §3 two-stage roll)
A tick runs every 30 minutes whether or not the app is open (implemented as a
catch-up pass on load — see CLAUDE.md). Each tick, for each empty visitor slot
(max 3 concurrent): hard requirement unmet → cannot appear; time-gated
creatures (Firefly, Moth: night only) excluded outside their window;
weighted-random from the eligible pool; nothing qualifies → empty slot. An
empty garden should feel empty. Visit lasts 20–90 minutes. Use a seeded RNG so
spawn sequences reproduce exactly for the demo and bug reports.

## 8. Visiting & recording
Player present: creature is tappable. Tapping = interaction → records it →
full Field Guide entry, saved photo, bonus Coins.
Player absent: on departure, log a Sighting — silhouette entry plus one
revealed preferred tag. Repeat sightings reveal further clues, one at a time.
Absence is slow progress, not punishment.

## 9. Field Guide
| State | Shows |
|---|---|
| Unknown | Blank slot |
| Sighted | Silhouette, revealed clues, sighting count |
| Recorded | Art, name, blurb, full preferences, your photo, first-seen date |

Completion % on the home screen at all times. Each entry carries a global
rarity line: "Recorded by 4% of gardeners."

## 10. Quests — measured against government guidelines
The quest list is literally the government's save-energy poster: fans over
aircon, aircon at 25°C+, energy-efficient appliances, switch off sockets,
walk-cycle-ride.

Daily quests (coins in balance.ts): aircon 25°C+ (photo) · fans instead of
aircon (toggle) · sockets off before leaving (toggle) · walk/cycle/public
transport (screenshot→camera capture) · daily login.

Benchmark quests: water under 130 L/person/day (PUB bill: m³ ÷ household ÷
days; national avg 141, Green Plan 2030 target 130) · electricity under
national average for flat type (SP bill) · appliance ≥4 ticks (label photo) ·
fitting ≥2 ticks (label photo). One source, cited on screen, table in config.

Verification: accept-and-store + evidence tiers (ECONOMY.md §5). No image
recognition. Cheating a single-player collection game only cheats yourself;
Ecovolt-linked accounts verify automatically.

## 11. Wandering traders & packages
| Tier | Trader | Arrival | Triggered by |
|---|---|---|---|
| Common | The Postman | bicycle bell, paper parcel at the gate | daily toggle quests, first record of a common creature |
| Rare | The Peddler | handcart, cloth-wrapped crate | daily photo quests, 3-day streak |
| Epic | The Night Market Auntie | lantern-lit stall at the gate | 7-day streak, energy/water label quests |
| Legendary | The Wizard | screen dims, staff-tap, sealed chest in a puff | benchmark quests, first Ecovolt verification |

Arrival is instant on verification, in whatever screen the player is on.
Package contents + caps in balance.ts. Escalating opening animation (~1.5s /
3s / 4s / 6s) — never skip straight to a contents list. The reveal is the
reward.

## 12. Ecovolt integration
Ecovolt does plug-level real-time monitoring (1,500+ smart plugs; phantom load
is 5–20% of a building's electricity). Connect your account to your Ecovolt
zone: benchmark quests auto-complete, coins accrue continuously, verified
badge, the Wizard shows up on his own. Build against a mock data source from
day one — replayed kWh series, idle-heavy overnight, visible drop when
something is switched off.

## 13. Friends & profiles (P1)
Add friends by code. Visit a friend's garden: layout, current visitors,
showcase; visiting reveals one clue tag for a creature currently there. Nudge:
send a notification. Profile: display name, avatar, showcase of 3 recorded
creatures, Field Guide %, streak, verified badge, cosmetics. Cosmetics tied to
creatures are trophies (record the Otter → otter pond ornament, avatar frame,
river-stone path); see ECONOMY.md §6 for the two-class split.

## 14. The phone widget (P1, mocked as a web view in a phone frame)
Modelled on the Apple Photos widget: idle = every ~15 min cycle to a different
cropped corner of the garden. Event = pin to the relevant crop until resolved
(visitor → rustling bush badge; dormant plant → water-drop badge; package →
gate with trader silhouette). Tap → opens the app at that spot. Keep the
desktop peephole panel too — same component, cropped and restyled.

## 15. Notifications
In-app toasts plus browser notifications. Hard cap: 3/day. "Something's
rustling in the bushes" (visitor — the important one) · "Your lavender has
gone dormant" · evening streak reminder.

## 16. Dev / demo mode (P0 — do not cut)
Hidden panel: time warp ×1440 · force-spawn any creature · grant Coins ·
instant growth · summon any trader · reset · load a pre-built showcase garden.
Everything you show must be triggerable in under three seconds.

## 17. Screens
1. Garden (main) — scene, tag panel, Coins, visitors, peephole — P0
2. Inventory — place & shelve — P0
3. Field Guide — P0
4. Quest log + capture flow — P0
5. Trader arrival + package opening — P0
6. Shop — P0
7. Dev panel — P0
8. Profile — P1 · 9. Friends — P1 · 10. Ecovolt connection — P1 ·
11. Widget mock — P1 · 12. Onboarding — P1

## 18. Content — starter set
Plants (10):
| Plant | Tags | Rarity | Slot types | Source |
|---|---|---|---|---|
| Grass Tuft | Bright 1 | Common | Soil | Shop |
| Sunflower | Bright 3, Tall 2 | Common | Soil | Shop |
| Lavender | Fragrant 3, Bright 1 | Uncommon | Soil, Elevated | Shop, Rare pkg |
| Fern | Shady 3, Wet 1 | Uncommon | Soil, Water's edge | Shop, Rare pkg |
| Mint Patch | Fragrant 2, Cosy 1 | Uncommon | Soil, Elevated | Rare pkg |
| Berry Bush | Fruiting 3, Shady 1 | Rare | Soil | Epic pkg |
| Water Lily | Wet 4 | Rare | Water's edge | Epic pkg |
| Frangipani | Fragrant 4, Tall 2 | Rare | Soil | Epic pkg |
| Night Jasmine | Fragrant 5, Cosy 2 | Legendary | Soil, Elevated | Legendary pkg |
| Rain Tree Sapling | Tall 5, Shady 3 | Legendary | Soil | Legendary pkg |

Objects (5):
| Object | Effect | Slot types | Cost |
|---|---|---|---|
| Bird Bath | Wet +3, bird ×1.15 | Paving, Soil | 120 |
| Scratching Post | Cosy +3, feline ×1.3 | Paving | 150 |
| Stone Lantern | Bright +2 at night, moth ×1.4 | Paving, Soil | 180 |
| Log Pile | Shady +3, insect ×1.2 | Soil | 100 |
| Bird Feeder | Fruiting +3, bird ×1.25 | Vertical, Elevated | 160 |

Creatures (14) — preference weights 0–3 per tag:
- Common (6): Sparrow (Fruiting, Bright) · Honeybee (Fragrant, Bright) ·
  Cabbage Butterfly (Fragrant) · Garden Snail (Wet, Shady) · Stray Tabby
  (Cosy) · Ant Trail (Fruiting)
- Uncommon (4): Dragonfly (Wet, Tall) · Moth (Bright at night, Fragrant) ·
  Squirrel (Fruiting, Tall) · Hedgehog (Shady, Cosy)
- Rare (2): Kingfisher (Wet 3, Tall 2 — needs Wet ≥ 6) · Firefly Swarm
  (Shady 3, Wet 2, night only)
- Legendary (1 each): Smooth-coated Otter (Wet 3 — needs Wet ≥ 10) · Oriental
  Pied Hornbill (Tall 3, Fruiting 3 — needs both ≥ 8)

The two legendaries being real Singapore wildlife is deliberate.

## 19. Tuning starting values (all in balance.ts)
Starting Coins 150 · starting slots 8 of 16 · spawn tick 30 min · max
concurrent visitors 3 · visit 20–90 min · first-record bonus 50/100/250/1000 ·
daily quest total ~95 · widget cycle 15 min. First-session target: fill 4
slots and record 3 creatures within 10 minutes. Be generous at the start.

## 20. Build order (each step ends demonstrable; never cut 1–6)
1. Garden scene + slot highlighting + place item + tag panel updating
2. Spawn engine + visitor appears + tap to record
3. Field Guide, all three states
4. Coins + watering + dormancy
5. Dev panel — build it HERE, not at the end
6. Inventory + shelving
7. Quest log + capture flow
8. Traders + package opening animations (all four tiers)
9. Shop
10. Ecovolt mock source + connection screen
11. Profile + friends
12. Peephole panel, then the widget mock

## 21. Demo video (2–3 min) — build to hit this script
0:00 the gap → 0:20 widget hook, bush rustles, hedgehog → 0:40 core loop:
place lavender, tags update, butterfly, record → 1:15 shelve Fruiting build,
place Wet build, hunting the Otter → 1:35 the turn: upload a bill under
130 L/person/day → the Wizard appears instantly → legendary seed → 2:05
friend's garden, "recorded by 4% of gardeners" → 2:30 Ecovolt auto-verified,
Wizard turns up on his own → 2:55 Field Guide completion. Close.
