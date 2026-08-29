/**
 * content.ts — VOLTOPIA
 * ---------------------------------------------------------------------------
 * The content catalog: plants, objects, creatures, slots, quests, traders,
 * cosmetics. Structure and figures come from docs/SCHEME-v4.md §18 and
 * docs/ECONOMY.md §2 (slot layout verified against every hard requirement).
 *
 * Art note: `emoji` is placeholder art. Swapping to sprites later means
 * changing one field per entry, nothing else.
 * ---------------------------------------------------------------------------
 */

import type { Rarity, SlotType } from './balance';

export const TAGS = [
  'Bright',
  'Fragrant',
  'Shady',
  'Fruiting',
  'Wet',
  'Tall',
  'Cosy',
] as const;
export type Tag = (typeof TAGS)[number];

export type TagValues = Partial<Record<Tag, number>>;

/* ═══════════════════════════════════════════════════════════════════════
   PLANTS — scheme §18, 10 species
   ═══════════════════════════════════════════════════════════════════════ */

export interface PlantSpecies {
  id: string;
  name: string;
  emoji: string; // mature-stage art
  tags: TagValues;
  rarity: Rarity;
  slotTypes: SlotType[];
  inShop: boolean; // rare+ seeds come ONLY from packages
  blurb: string;
}

export const PLANTS: PlantSpecies[] = [
  { id: 'grass_tuft', name: 'Grass Tuft', emoji: '🌾', tags: { Bright: 1 }, rarity: 'common', slotTypes: ['soil'], inShop: true, blurb: 'Humble, cheerful, and impossible to discourage.' },
  { id: 'sunflower', name: 'Sunflower', emoji: '🌻', tags: { Bright: 3, Tall: 2 }, rarity: 'common', slotTypes: ['soil'], inShop: true, blurb: 'Follows the sun across the sky all day, then forgets where it was.' },
  { id: 'lavender', name: 'Lavender', emoji: '🪻', tags: { Fragrant: 3, Bright: 1 }, rarity: 'uncommon', slotTypes: ['soil', 'elevated'], inShop: true, blurb: 'The whole garden smells like an afternoon nap.' },
  { id: 'fern', name: 'Fern', emoji: '🌿', tags: { Shady: 3, Wet: 1 }, rarity: 'uncommon', slotTypes: ['soil', 'water_edge'], inShop: true, blurb: 'Unfurls one frond at a time, like it has all the time in the world.' },
  { id: 'mint_patch', name: 'Mint Patch', emoji: '🍃', tags: { Fragrant: 2, Cosy: 1 }, rarity: 'uncommon', slotTypes: ['soil', 'elevated'], inShop: false, blurb: 'Give it a corner and it will politely take the whole bed.' },
  { id: 'berry_bush', name: 'Berry Bush', emoji: '🫐', tags: { Fruiting: 3, Shady: 1 }, rarity: 'rare', slotTypes: ['soil'], inShop: false, blurb: 'The birds found it before you did. They always do.' },
  { id: 'water_lily', name: 'Water Lily', emoji: '🪷', tags: { Wet: 4 }, rarity: 'rare', slotTypes: ['water_edge'], inShop: false, blurb: 'Sits on the pond like it invented stillness.' },
  { id: 'frangipani', name: 'Frangipani', emoji: '🌺', tags: { Fragrant: 4, Tall: 2 }, rarity: 'rare', slotTypes: ['soil'], inShop: false, blurb: 'Drops perfect blossoms on the path, showing off.' },
  { id: 'night_jasmine', name: 'Night Jasmine', emoji: '🌼', tags: { Fragrant: 5, Cosy: 2 }, rarity: 'legendary', slotTypes: ['soil', 'elevated'], inShop: false, blurb: 'Saves its scent for after dark, when it thinks nobody is around.' },
  { id: 'rain_tree', name: 'Rain Tree Sapling', emoji: '🌳', tags: { Tall: 5, Shady: 3 }, rarity: 'legendary', slotTypes: ['soil'], inShop: false, blurb: 'One day this will shade the whole street. Today it needs you.' },
];

/* ═══════════════════════════════════════════════════════════════════════
   OBJECTS — scheme §18, 5 pieces. No upkeep, never wilt.
   ═══════════════════════════════════════════════════════════════════════ */

export type CreatureCategory = 'bird' | 'feline' | 'moth' | 'insect' | 'mammal';

export interface ObjectSpecies {
  id: string;
  name: string;
  emoji: string;
  tags: TagValues;
  /** Extra tags that only count at night (Stone Lantern). */
  tagsAtNight?: TagValues;
  spawnMultipliers?: Partial<Record<CreatureCategory, number>>;
  slotTypes: SlotType[];
  cost: number;
  blurb: string;
}

export const OBJECTS: ObjectSpecies[] = [
  { id: 'bird_bath', name: 'Bird Bath', emoji: '⛲', tags: { Wet: 3 }, spawnMultipliers: { bird: 1.15 }, slotTypes: ['paving', 'soil'], cost: 120, blurb: 'Fresh water, no questions asked.' },
  { id: 'scratching_post', name: 'Scratching Post', emoji: '🐾', tags: { Cosy: 3 }, spawnMultipliers: { feline: 1.3 }, slotTypes: ['paving'], cost: 150, blurb: 'Ownership will be decided by the first cat to use it.' },
  { id: 'stone_lantern', name: 'Stone Lantern', emoji: '🏮', tags: {}, tagsAtNight: { Bright: 2 }, spawnMultipliers: { moth: 1.4 }, slotTypes: ['paving', 'soil'], cost: 180, blurb: 'A small warm light for the small dark hours.' },
  { id: 'log_pile', name: 'Log Pile', emoji: '🪵', tags: { Shady: 3 }, spawnMultipliers: { insect: 1.2 }, slotTypes: ['soil'], cost: 100, blurb: 'To you, firewood. To a thousand small things, a city.' },
  { id: 'bird_feeder', name: 'Bird Feeder', emoji: '🪺', tags: { Fruiting: 3 }, spawnMultipliers: { bird: 1.25 }, slotTypes: ['vertical', 'elevated'], cost: 160, blurb: 'The morning queue starts before sunrise.' },
];

/* ═══════════════════════════════════════════════════════════════════════
   CREATURES — scheme §18, 14 species. Preference weights 0–3 per tag.
   `recordedBy` is the global-rarity flex line ("Recorded by 4% of gardeners").
   ═══════════════════════════════════════════════════════════════════════ */

export interface CreatureSpecies {
  id: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  category: CreatureCategory;
  prefs: TagValues;
  /** Hard requirement: cannot appear unless every threshold is met. */
  requires?: TagValues;
  nightOnly?: boolean;
  recordedBy: number; // percent of gardeners, for the Field Guide line
  blurb: string;
  /** Cosmetic set unlocked by recording this creature (trophy class). */
  unlocksCosmetic?: string;
}

export const CREATURES: CreatureSpecies[] = [
  // Common — base tier of the two-stage roll
  { id: 'sparrow', name: 'Sparrow', emoji: '🐦', rarity: 'common', category: 'bird', prefs: { Fruiting: 2, Bright: 1 }, recordedBy: 88, blurb: 'Argues with other sparrows about nothing, loudly, at dawn.' },
  { id: 'honeybee', name: 'Honeybee', emoji: '🐝', rarity: 'common', category: 'insect', prefs: { Fragrant: 2, Bright: 2 }, recordedBy: 81, blurb: 'On the clock. Do not delay her, she has forty more stops.' },
  { id: 'cabbage_butterfly', name: 'Cabbage Butterfly', emoji: '🦋', rarity: 'common', category: 'insect', prefs: { Fragrant: 2 }, recordedBy: 76, blurb: 'Flies like it is being remote-controlled by a distracted child.' },
  { id: 'garden_snail', name: 'Garden Snail', emoji: '🐌', rarity: 'common', category: 'insect', prefs: { Wet: 2, Shady: 1 }, recordedBy: 69, blurb: 'Arrived last Tuesday. Still arriving.' },
  { id: 'stray_tabby', name: 'Stray Tabby', emoji: '🐈', rarity: 'common', category: 'feline', prefs: { Cosy: 3 }, recordedBy: 64, blurb: 'Not your cat. Merely auditing your garden on a schedule.' },
  { id: 'ant_trail', name: 'Ant Trail', emoji: '🐜', rarity: 'common', category: 'insect', prefs: { Fruiting: 2 }, recordedBy: 71, blurb: 'Ten thousand employees, zero meetings.' },
  // Uncommon
  { id: 'dragonfly', name: 'Dragonfly', emoji: '🦗', rarity: 'uncommon', category: 'insect', prefs: { Wet: 2, Tall: 1 }, recordedBy: 38, blurb: 'A hundred million years of flight practice, and it shows.' },
  { id: 'moth', name: 'Moth', emoji: '🦋', rarity: 'uncommon', category: 'moth', prefs: { Bright: 2, Fragrant: 1 }, nightOnly: true, recordedBy: 33, blurb: 'Loves your lantern with an intensity the lantern has not earned.' },
  { id: 'squirrel', name: 'Squirrel', emoji: '🐿️', rarity: 'uncommon', category: 'mammal', prefs: { Fruiting: 2, Tall: 2 }, recordedBy: 41, blurb: 'Buried something important here in 2019. Still checking.' },
  { id: 'hedgehog', name: 'Hedgehog', emoji: '🦔', rarity: 'uncommon', category: 'mammal', prefs: { Shady: 2, Cosy: 2 }, recordedBy: 27, blurb: 'A small opinion with spikes. Prefers not to discuss it.' },
  // Rare — hard requirements begin
  { id: 'kingfisher', name: 'Kingfisher', emoji: '🐦‍⬛', rarity: 'rare', category: 'bird', prefs: { Wet: 3, Tall: 2 }, requires: { Wet: 6 }, recordedBy: 9, blurb: 'A splash of river-blue that makes the pond feel like a secret.', unlocksCosmetic: 'kingfisher_totem' },
  { id: 'firefly_swarm', name: 'Firefly Swarm', emoji: '✨', rarity: 'rare', category: 'insect', prefs: { Shady: 3, Wet: 2 }, nightOnly: true, recordedBy: 6, blurb: 'The dark corner of your garden, running its own light festival.', unlocksCosmetic: 'lantern_string' },
  // Legendary — real Singapore wildlife, deliberately
  { id: 'otter', name: 'Smooth-coated Otter', emoji: '🦦', rarity: 'legendary', category: 'mammal', prefs: { Wet: 3 }, requires: { Wet: 10 }, recordedBy: 4, blurb: 'The whole family came. They heard your pond was the good one.', unlocksCosmetic: 'otter_pond_ornament' },
  { id: 'hornbill', name: 'Oriental Pied Hornbill', emoji: '🦜', rarity: 'legendary', category: 'bird', prefs: { Tall: 3, Fruiting: 3 }, requires: { Tall: 8, Fruiting: 8 }, recordedBy: 2, blurb: 'Back from the brink and acting like it owns the skyline. Fair.', unlocksCosmetic: 'hornbill_perch' },
];

/* ═══════════════════════════════════════════════════════════════════════
   SLOTS — ECONOMY.md §2, verified layout. 16 base + 4 designated expansions.
   Coordinates are in scene viewBox units (1600 × 1000).
   ═══════════════════════════════════════════════════════════════════════ */

export interface SlotDef {
  id: string;
  type: SlotType;
  x: number;
  y: number;
  /** 'open' at new game, or index into OVERGROWN_PRICES, or 'expansion'. */
  start: 'open' | number | 'expansion';
  label: string;
}

export const SLOT_DEFS: SlotDef[] = [
  // Soil — lawn beds ×4, planter box ×2
  { id: 'soil_1', type: 'soil', x: 620, y: 640, start: 'open', label: 'Lawn bed' },
  { id: 'soil_2', type: 'soil', x: 800, y: 700, start: 'open', label: 'Lawn bed' },
  { id: 'soil_3', type: 'soil', x: 980, y: 640, start: 'open', label: 'Lawn bed' },
  { id: 'soil_4', type: 'soil', x: 700, y: 800, start: 'open', label: 'Lawn bed' },
  { id: 'soil_5', type: 'soil', x: 1210, y: 730, start: 0, label: 'Planter box' },
  { id: 'soil_6', type: 'soil', x: 1320, y: 750, start: 3, label: 'Planter box' },
  // Water's edge — pond rim ×3
  { id: 'water_1', type: 'water_edge', x: 350, y: 750, start: 'open', label: 'Pond rim' },
  { id: 'water_2', type: 'water_edge', x: 470, y: 830, start: 1, label: 'Pond rim' },
  { id: 'water_3', type: 'water_edge', x: 255, y: 870, start: 6, label: 'Pond rim' },
  // Paving — porch ×2, stepping stone
  { id: 'pave_1', type: 'paving', x: 1150, y: 560, start: 'open', label: 'Porch' },
  { id: 'pave_2', type: 'paving', x: 1265, y: 585, start: 'open', label: 'Porch' },
  { id: 'pave_3', type: 'paving', x: 920, y: 880, start: 4, label: 'Stepping stone' },
  // Vertical — fence, wall hook
  { id: 'vert_1', type: 'vertical', x: 640, y: 430, start: 2, label: 'Fence' },
  { id: 'vert_2', type: 'vertical', x: 1105, y: 425, start: 7, label: 'Wall hook' },
  // Elevated — tree branch, window ledge
  { id: 'elev_1', type: 'elevated', x: 285, y: 350, start: 5, label: 'Tree branch' },
  { id: 'elev_2', type: 'elevated', x: 1250, y: 415, start: 'open', label: 'Window ledge' },
  // Designated expansion areas — EXPANSION_SLOT_COST each, EXPANSION_LIMIT caps
  { id: 'xwater_1', type: 'water_edge', x: 175, y: 790, start: 'expansion', label: 'Far pond rim' },
  { id: 'xwater_2', type: 'water_edge', x: 405, y: 915, start: 'expansion', label: 'Pond shallows' },
  { id: 'xsoil_1', type: 'soil', x: 875, y: 770, start: 'expansion', label: 'New bed' },
  { id: 'xelev_1', type: 'elevated', x: 395, y: 305, start: 'expansion', label: 'High branch' },
];

/** Where visitors stand. Three concurrent visitors max (balance.ts). */
export const VISITOR_ANCHORS = [
  { x: 420, y: 690, zone: 'pond' },
  { x: 860, y: 590, zone: 'lawn' },
  { x: 1090, y: 660, zone: 'porch' },
] as const;

/* ═══════════════════════════════════════════════════════════════════════
   QUESTS — scheme §10. The list is literally the government poster.
   ═══════════════════════════════════════════════════════════════════════ */

import type { EvidenceTier } from './balance';

export interface DailyQuestDef {
  id: 'aircon_25' | 'fans_not_aircon' | 'sockets_off' | 'green_transport' | 'daily_login';
  name: string;
  guideline: string;
  emoji: string;
  /** Which evidence tiers this quest supports (tier 4 = peer, P1). */
  tiers: EvidenceTier[];
  auto?: boolean; // daily_login completes itself
}

export const DAILY_QUESTS: DailyQuestDef[] = [
  { id: 'aircon_25', name: 'Aircon at 25°C or higher', guideline: 'National save-energy campaign', emoji: '❄️', tiers: [1, 2, 3] },
  { id: 'fans_not_aircon', name: 'Fans instead of aircon today', guideline: 'National save-energy campaign', emoji: '🌀', tiers: [1, 2] },
  { id: 'sockets_off', name: 'Switched off sockets before leaving', guideline: 'Standby load — save-energy campaign', emoji: '🔌', tiers: [1, 2] },
  { id: 'green_transport', name: 'Walked, cycled or took public transport', guideline: 'Green Plan 2030 walk-cycle-ride', emoji: '🚲', tiers: [1, 2] },
  { id: 'daily_login', name: 'Daily visit', guideline: '—', emoji: '🌱', tiers: [1], auto: true },
];

export interface BenchmarkQuestDef {
  id: 'water_under_130L' | 'electricity_under_average' | 'appliance_4_ticks' | 'fitting_2_ticks';
  name: string;
  benchmark: string;
  emoji: string;
  kind: 'water_bill' | 'electricity_bill' | 'label_photo';
}

export const BENCHMARK_QUESTS: BenchmarkQuestDef[] = [
  { id: 'water_under_130L', name: 'Water under 130 L / person / day', benchmark: 'Green Plan 2030 target (national average: 141 L)', emoji: '🚿', kind: 'water_bill' },
  { id: 'electricity_under_average', name: 'Electricity under your flat-type average', benchmark: 'SP Group published averages', emoji: '⚡', kind: 'electricity_bill' },
  { id: 'appliance_4_ticks', name: 'Appliance rated 4 ticks or more', benchmark: 'Mandatory Energy Labelling Scheme', emoji: '🏷️', kind: 'label_photo' },
  { id: 'fitting_2_ticks', name: 'Fitting rated 2 ticks or more', benchmark: 'Water Efficiency Labelling Scheme', emoji: '🚰', kind: 'label_photo' },
];

/* ═══════════════════════════════════════════════════════════════════════
   TRADERS — scheme §11. The trader tells you the tier before you open.
   ═══════════════════════════════════════════════════════════════════════ */

import type { TraderTier } from './balance';

export interface TraderDef {
  tier: TraderTier;
  name: string;
  emoji: string;
  packageEmoji: string;
  arrival: string;
}

export const TRADERS: Record<TraderTier, TraderDef> = {
  postman: { tier: 'postman', name: 'The Postman', emoji: '🚴', packageEmoji: '📦', arrival: 'A bicycle bell — the Postman drops a paper parcel at the gate.' },
  peddler: { tier: 'peddler', name: 'The Peddler', emoji: '🛒', packageEmoji: '🧺', arrival: 'A handcart trundles up. The Peddler unloads a cloth-wrapped crate.' },
  night_market: { tier: 'night_market', name: 'The Night Market Auntie', emoji: '🏮', packageEmoji: '🎁', arrival: 'Lanterns flicker on at your gate. The Night Market Auntie presents a box.' },
  wizard: { tier: 'wizard', name: 'The Wizard', emoji: '🧙', packageEmoji: '🗝️', arrival: 'The sky dims. A staff taps the path — a sealed chest appears in a puff.' },
};

/* ═══════════════════════════════════════════════════════════════════════
   COSMETICS — two classes (ECONOMY.md §6): creature-unlocked trophy sets
   vs generic decor. Only decor ever appears in packages.
   ═══════════════════════════════════════════════════════════════════════ */

export interface CosmeticDef {
  id: string;
  name: string;
  emoji: string;
  class: 'trophy' | 'decor';
  from: string; // creature id for trophies, 'package' for decor
}

export const COSMETICS: CosmeticDef[] = [
  { id: 'otter_pond_ornament', name: 'Otter Pond Ornament', emoji: '🗿', class: 'trophy', from: 'otter' },
  { id: 'hornbill_perch', name: 'Hornbill Perch', emoji: '🪜', class: 'trophy', from: 'hornbill' },
  { id: 'kingfisher_totem', name: 'Kingfisher Totem', emoji: '🪶', class: 'trophy', from: 'kingfisher' },
  { id: 'lantern_string', name: 'Firefly Lantern String', emoji: '🎐', class: 'trophy', from: 'firefly_swarm' },
  { id: 'garden_gnome', name: 'Garden Gnome', emoji: '🧝', class: 'decor', from: 'package' },
  { id: 'bunting', name: 'Festival Bunting', emoji: '🎏', class: 'decor', from: 'package' },
  { id: 'pinwheel', name: 'Tin Pinwheel', emoji: '🎡', class: 'decor', from: 'package' },
  { id: 'koi_flag', name: 'Koi Flag', emoji: '🎌', class: 'decor', from: 'package' },
];

/* ═══════════════════════════════════════════════════════════════════════
   LOOKUPS
   ═══════════════════════════════════════════════════════════════════════ */

export const PLANT_BY_ID = Object.fromEntries(PLANTS.map((p) => [p.id, p]));
export const OBJECT_BY_ID = Object.fromEntries(OBJECTS.map((o) => [o.id, o]));
export const CREATURE_BY_ID = Object.fromEntries(CREATURES.map((c) => [c.id, c]));
export const COSMETIC_BY_ID = Object.fromEntries(COSMETICS.map((c) => [c.id, c]));
export const SLOT_DEF_BY_ID = Object.fromEntries(SLOT_DEFS.map((s) => [s.id, s]));

export const STAGE_EMOJI = { seed: '🌰', sprout: '🌱', growing: '🪴' } as const;
