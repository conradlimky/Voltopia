# VOLTOPIA — Economy, Slots & Decisions
### Companion to `src/config/balance.ts` · supersedes §1, §4, §7 of Scheme v4

---

## 1. The economy, solved

**The v4 problem:** a full garden cost ~268 coins/day in upkeep against ~95/day income. A single Legendary plant cost more per day than every daily quest combined, so the reward for succeeding was a bill you couldn't pay.

**The fix has two parts.** Costs come down roughly 4×, and — more importantly — **rarity now raises the cost of upkeep, never its frequency.**

### Design law: no thirst window is ever under 24 hours

A player who opens the app once a day must never find a dormant plant. The v4 table had Legendary plants thirsty every 8 hours, which means opening the app three times daily or losing your garden. That is the nagging app the brief is written against, and it kills the "30 seconds, twice a day" thesis outright.

| Rarity | Water cost | Thirst window | Coins/day each |
|---|---|---|---|
| Common | 1 | 72 h | 0.3 |
| Uncommon | 3 | 48 h | 1.5 |
| Rare | 8 | 36 h | 5.3 |
| Legendary | 20 | 24 h | 20.0 |

### The sustainability curve

Income: **95/day** committed (all five dailies), **~60/day** casual (three of five). Benchmark quests add ~600/month.

| Garden | Upkeep/day | % of committed | % of casual | Surplus |
|---|---|---|---|---|
| Early — 3C 1U | 2.5 | 3% | 4% | 92.5 |
| Mid — 3C 4U 1R | 12.3 | 13% | 21% | 82.7 |
| Late — 3C 4U 2R 1L | 37.7 | 40% | 63% | 57.3 |
| Max — 2C 3U 3R 2L | 61.2 | 64% | **102%** | 33.8 |

Read the bottom row carefully, because it *is* the behaviour-change argument: **a casual player literally cannot sustain two Legendary plants.** Upkeep exceeds their income. Keeping a spectacular garden awake requires sustained real-world savings, not one good week. That's the difficulty curve and the thesis in the same number — and unlike v4, it's a ceiling you climb toward rather than a wall you hit immediately.

Note also that the committed player still banks ~57/day at the late-game stage. There's always headroom to keep expanding.

### Legendary seeds — the "week of effort" bar

You asked that these take at least a week of real effort or be a very unlikely drop. Both paths exist:

- **Guaranteed:** the Wizard, triggered by benchmark quests (bill under 130 L/person/day, or kWh under your flat-type average). Capped at one per billing period, so roughly monthly.
- **Unlikely drop:** 2% from Night Market (Epic) packages.

Then growing it is its own week: Legendary plants need 4 waterings per stage with a 24-hour minimum gap, so **seed to mature is ~12 days minimum** and cannot be rushed by spamming water. A Legendary creature is a month of behaviour, visible in your garden.

### Coin sinks, in order of when they bite

1. **Overgrown slots** — 150, 250, 400, 600, 850, 1150, 1500, 2000. First two clear inside a week; the last lands around day 125. Front-loaded so early progress feels fast.
2. **Seeds** — 20–200 from the shop.
3. **Objects** — 100–180, one-time, no upkeep.
4. **Expansion slots** — **500 flat**, designated areas only, capped at +2 water's edge, +1 soil, +1 elevated. This is the late-game sink that stops coin inflation once the base garden is full.

---

## 2. Slot layout — verified, not assumed

The 16 base slots:

| Type | Count | Where |
|---|---|---|
| Soil | 6 | lawn beds ×4, planter box ×2 |
| Water's edge | 3 | pond rim |
| Paving | 3 | porch ×2, stepping stone |
| Vertical | 2 | fence, wall hook |
| Elevated | 2 | tree branch, window ledge |

**I ran every hard-requirement creature against this layout.** All are reachable within the base 16 — the 500-coin expansions are for running two builds at once, not for making legendaries possible at all.

| Creature | Requirement | A working build | Result |
|---|---|---|---|
| **Otter** | Wet ≥ 10 | 3 Fern (pond) + 6 Fern (soil) + Bird Bath (paving) | Wet **12** ✓ |
| **Otter** (rare path) | Wet ≥ 10 | 2 Water Lily (pond) + Bird Bath (soil) + 2 Fern (soil) | Wet **13** ✓ |
| **Kingfisher** | Wet ≥ 6 | 2 Water Lily, or 1 Lily + Bird Bath | Wet 8 / 7 ✓ |
| **Hornbill** | Tall ≥ 8 **and** Fruiting ≥ 8 | Rain Tree + 2 Sunflower + 2 Berry Bush + Bird Feeder | Tall **9**, Fruiting **9** ✓ |

The Otter having both a cheap all-Fern path and an elegant Water Lily path is good design — a patient player gets there with Uncommons, and a lucky player gets there faster and prettier. Keep both.

---

## 3. Spawning — replacing the v4 formula

**The v4 formula was actively punishing good play.** It read:

```
weight = base_rarity × (1 + Σ[garden_tag × creature_preference])
```

With base rarities of 100 (common) against 1 (legendary), any common sharing a legendary's tag preference dominates it. In a Wet-12 garden built specifically to attract the Otter, the Garden Snail — also Wet-preferring, base 100 — outweighs the Otter by roughly 68:1. **The player's deliberate build gets punished by its own success**, which is the opposite of what a tag-puzzle game should do.

**Replacement: a two-stage roll.**

1. Roll a rarity tier from fixed odds — none 35%, common 45%, uncommon 16%, rare 3.7%, legendary 0.3%.
2. Weight *within* that tier by tag fit, `1 + Σ(tag × pref)`.
3. If nothing in the rolled tier is eligible, fall down one tier.

This is easier to tune, trivial to explain to a judge, and keeps rarity legible so "recorded by 4% of gardeners" actually means something. At ~40 effective rolls/day: a Legendary sighting roughly **once per 8 days** once its hard requirement is met, Rare ~1.5/day.

**Damping (as agreed):** recorded creatures roll at **×0.4**. Not zero, because your Critterbook mockup counts repeat visits and awards a memento at visit 15 — so repeat visits need to stay meaningful. 0.4 keeps familiar faces around without crowding out discovery.

---

## 4. Shelving — your ruling, and why it holds

**Ruling: shelved plants are frozen.** No thirst timer, no water cost, state preserved.

The v4 doc feared this reopens an exploit. **It doesn't, and the reason is worth having ready for Q&A:** shelved items contribute **0 tags**, so a shelved garden spawns nothing at all. Spawn ticks run offline and produce Sightings, which are real progress. Shelving to dodge upkeep therefore forfeits all discovery at every tier — you save 61 coins/day and lose the entire game.

The one surviving edge case is shelving overnight while asleep: saves ~⅓ of upkeep, costs you overnight Sightings, and requires manually swapping twelve plants twice a day. That trade is bad for the player and tedious besides, so it needs no mechanical block. Your ruling stands as written.

Only **Mature + Healthy** plants may be shelved. Growing plants are still rooting; dormant plants must be watered first.

---

## 5. Measurability — the rubric gap, closed

Scheme v4's "accept-and-store, no image recognition" is a fine answer on *integrity*. But **Measurability is scored separately**, and it asks for a baseline, a metric, and a target. Quest completions are not behaviour change.

**Fix 1 — personal baseline (≈1 hour of work).** The first submitted bill of each type becomes the player's baseline, stored in `Baseline`. Every later submission plots against it. You are already storing the uploads; this converts the quest log into a measurement instrument. It gives you a straight answer to "how would you know it worked": *change against the player's own day-one figure, not against a national average.*

**Fix 2 — paired capture on one quest (≈2 hours).** Wire the existing `PairedCaptureMission.tsx` and `verification.ts` into the aircon-at-25°C quest. The live-stream-only capture — no file picker anywhere, so a downloaded image physically cannot enter — is the single most demo-able integrity feature you have, and it directly earns the evidence-tier ladder your mockup already draws in screen 5d.

**Fix 3 — use `dHash`, not a file hash.** v4 asks you to reject duplicate uploads. A byte hash only catches identical re-uploads; a perceptual hash catches the same photo re-saved, resized, or screenshotted.

**Evidence tiers scale rewards, never gate them** — declared ×1.0, photo ×1.25, paired/timer ×1.6, peer ×2.0, with the trader tier rising accordingly. Honest players self-select into stronger evidence because it pays better, and you never accuse anyone of anything.

---

## 6. Open items before build

- **Cosmetics contradiction (v4 §13 vs §1/§11).** §13 says cosmetics are trophies proving achievement, not purchases; the shop and packages sell them. Split into two classes — *creature-unlocked sets* (Otter → straw hat, as in your Critterbook mockup) versus *generic decor* — or the profile's whole bragging argument collapses.
- **"Water all" needs a confirmation** showing total cost, defaulting to only-what's-thirsty. Worst case is now 61 coins, not 268, but a silent spend still stings.
- **Widget is P1 but opens the demo at 0:20.** Promote it or re-cut the video.
- **Don't upload a real utility bill on stage** — name, address, account number. Use a redacted sample and say you store only the derived figure.
- **Splicing is out** (per v4) — your Field Guide mockup 5i still shows a splicing recipe panel. Replace that half of the Herbarium with plant health + grown-plants, which the same screen already has.
