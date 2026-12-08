// src/data/mdFusionRecipes.js
// Verified Limbus Company Mirror Dungeon E.G.O Gift Fusion Recipes & Upgrade Cost Tables

export const MD_FUSION_RECIPES = [
  {
    id: 'bloody-mist',
    name: 'Bloody Mist',
    tier: 'IV',
    keyword: 'Bleed',
    method: 'Fixed Fusion',
    ingredients: [
      { name: 'Smokes and Wires', tier: 'III' },
      { name: 'Rusted Muzzle', tier: 'I' },
      { name: 'Devotion', tier: 'II', subRecipe: ['Arrested Hymn (I)', 'Millarca (I)'] }
    ],
    effect: 'With 5+ Bleed IDs: doubles Bleed Potency and Count inflicted by attack skills; +2 Coin Power and +100% damage on Bleed skills.'
  },
  {
    id: 'lucky-pouch',
    name: 'Lucky Pouch',
    tier: 'IV',
    keyword: 'Poise',
    method: 'Fixed Fusion',
    ingredients: [
      { name: 'Four-leaf Clover', tier: 'III' },
      { name: 'Ornamental Horseshoe', tier: 'I' },
      { name: 'Reminiscence', tier: 'II', subRecipe: ['Pendant of Nostalgia (I)', 'Recollection of a Certain Day (I)'] }
    ],
    effect: 'With 5+ Poise IDs: on crit, grants all allies +7 Poise Potency & +7 Count; Skill 3 gains massive Final Power and damage scaling.'
  },
  {
    id: 'soothe-the-dead',
    name: 'Soothe the Dead',
    tier: 'IV',
    keyword: 'Burn',
    method: 'Fixed Fusion',
    ingredients: [
      { name: 'Ashes to Ashes', tier: 'I' },
      { name: 'Dust to Dust', tier: 'III' },
      { name: 'Secret Cookbook', tier: 'III', subRecipe: ['Melted Paraffin (II)', 'Decamillennial Stewpot (II)'] }
    ],
    effect: 'With 5+ Burn IDs: boosts Coin Power and Final Power against burning targets; inflicts Offense/Defense Level Down on Burn application.'
  },
  {
    id: 'glimpse-of-flames',
    name: 'Glimpse of Flames',
    tier: 'IV',
    keyword: 'Burn',
    method: 'Forced Fusion (Burn IV Pool)',
    ingredients: [
      { name: 'Any Tier IV Burn Fusion Roll', tier: 'IV' },
      { name: 'Hold Fragment of Hellfire to guarantee', tier: 'Tip' }
    ],
    effect: 'Turn End: consumes half of target Burn Count to deal Wrath damage equal to (Burn Potency x consumed Count) and lowers Defense Level.'
  },
  {
    id: 'black-sheet-music',
    name: 'Black Sheet Music',
    tier: 'IV',
    keyword: 'Sinking',
    method: 'Fixed Fusion',
    ingredients: [
      { name: 'Midwinter Nightmare', tier: 'III' },
      { name: 'Headless Portrait', tier: 'I' },
      { name: 'Tangled Bone Fragment', tier: 'II' }
    ],
    effect: 'Amplifies Sinking application and grants Coin Power / damage multipliers against targets with Sinking or Panic.'
  },
  {
    id: 'ruin',
    name: 'Ruin',
    tier: 'IV',
    keyword: 'Rupture',
    method: 'Fixed Fusion',
    ingredients: [
      { name: 'Broken Revolver', tier: 'I' },
      { name: 'Thunderbranch', tier: 'II' },
      { name: 'Eerie Effigy', tier: 'III' }
    ],
    effect: 'With 5+ Rupture IDs: increases Rupture Potency/Count infliction and grants Coin Power on Rupture skills.'
  },
  {
    id: 'spicebush-letter',
    name: 'Spicebush, Glasses, and Mailed Letter',
    tier: 'IV',
    keyword: 'Rupture',
    method: 'Fixed Fusion',
    ingredients: [
      { name: 'Spicebush Branch', tier: 'III' },
      { name: 'Ragged Umbrella', tier: 'II' },
      { name: 'Broken Glasses', tier: 'II' }
    ],
    effect: 'High-impact Rupture scaling and bonus Gluttony damage when triggering Rupture stacks.'
  },
  {
    id: 'thrill',
    name: 'Thrill',
    tier: 'IV',
    keyword: 'Rupture',
    method: 'Forced Fusion (Rupture IV Pool)',
    ingredients: [
      { name: 'Any Tier IV Rupture Fusion Roll', tier: 'IV' },
      { name: 'Fuse lower Rupture gifts under Rupture filter', tier: 'Tip' }
    ],
    effect: 'Turn Start: inflicts Rupture Potency & Count. Turn End: deals Gluttony damage scaling off total Rupture Potency x Count.'
  },
  {
    id: 't1-perpetual-motion',
    name: 'T-1 Class Perpetual Motion Machine',
    tier: 'IV',
    keyword: 'Charge',
    method: 'Fixed Fusion',
    ingredients: [
      { name: 'Wrist Guards', tier: 'II' },
      { name: 'Material Interference Force Field', tier: 'III' }
    ],
    effect: 'Generates rapid Charge Count at turn start and converts Charge consumption into substantial Coin Power and damage up.'
  },
  {
    id: 'downpour',
    name: 'Downpour',
    tier: 'IV',
    keyword: 'Tremor',
    method: 'Tremor IV Fusion Pool',
    ingredients: [
      { name: 'Tier III + Tier II Tremor Gifts (Tremor Filter)', tier: 'IV' },
      { name: 'Pair with Nixie Divergence / Bell of Truth', tier: 'Tip' }
    ],
    effect: 'Triggers repeated Tremor Bursts and accelerates Stagger threshold collapse across all enemies.'
  },
  {
    id: 'lunar-memory',
    name: 'Lunar Memory',
    tier: 'V',
    keyword: 'Universal',
    method: 'Hard Super Shop (5-Item Fusion)',
    ingredients: [
      { name: 'Sundered Memory', tier: 'IV' },
      { name: 'Crushed Memory', tier: 'IV' },
      { name: 'Punctured Memory', tier: 'IV' },
      { name: 'Any 2 Tier IV Keyword Fragment Gifts', tier: 'IV' }
    ],
    effect: 'Sets all enemy Physical and Sin resistances to Fatal (2.0x) for the remainder of the run.'
  }
];

// Official Limbus Company Uptie & Threadspin Cost Tables
export const IDENTITY_UPTIE_COSTS = {
  2: { // 00 Identity
    2: { thread: 10, shards: 0 },
    3: { thread: 40, shards: 0 },
    4: { thread: 100, shards: 30 }
  },
  3: { // 000 Identity
    2: { thread: 20, shards: 0 },
    3: { thread: 80, shards: 0 },
    4: { thread: 150, shards: 50 }
  }
};

export const EGO_THREADSPIN_COSTS = {
  ZAYIN: {
    2: { thread: 20, shards: 0 },
    3: { thread: 60, shards: 0 },
    4: { thread: 110, shards: 80 }
  },
  TETH: {
    2: { thread: 25, shards: 0 },
    3: { thread: 70, shards: 0 },
    4: { thread: 130, shards: 90 }
  },
  HE: {
    2: { thread: 30, shards: 0 },
    3: { thread: 80, shards: 0 },
    4: { thread: 150, shards: 100 }
  },
  WAW: {
    2: { thread: 35, shards: 0 },
    3: { thread: 90, shards: 0 },
    4: { thread: 170, shards: 150 }
  },
  ALEPH: {
    2: { thread: 40, shards: 0 },
    3: { thread: 100, shards: 0 },
    4: { thread: 200, shards: 180 }
  }
};

// Cumulative EXP anchors verified from Limbus Company tables (Lv 1->50: 166,084; Lv 1->55: 206,864; Lv 1->60: 251,629)
const EXP_ANCHORS = [
  [1, 0],
  [10, 4800],
  [20, 21000],
  [30, 52000],
  [40, 100000],
  [45, 131000],
  [50, 166084],
  [55, 206864],
  [60, 251629]
];

export function cumulativeExpAtLevel(level) {
  const lv = Math.max(1, Math.min(60, Math.round(Number(level) || 1)));
  for (let i = 0; i < EXP_ANCHORS.length - 1; i++) {
    const [l0, e0] = EXP_ANCHORS[i];
    const [l1, e1] = EXP_ANCHORS[i + 1];
    if (lv >= l0 && lv <= l1) {
      const t = (lv - l0) / (l1 - l0);
      return Math.round(e0 + t * (e1 - e0));
    }
  }
  return EXP_ANCHORS[EXP_ANCHORS.length - 1][1];
}

export function calcExpRequired(fromLevel, toLevel) {
  const from = Math.max(1, Math.min(60, Number(fromLevel) || 1));
  const to = Math.max(from, Math.min(60, Number(toLevel) || from));
  return Math.max(0, cumulativeExpAtLevel(to) - cumulativeExpAtLevel(from));
}

export function calcUpgradeCost({ type = 'id', rarity = 3, grade = 'HE', fromTier = 1, toTier = 4 }) {
  const start = Math.max(1, Math.min(4, Number(fromTier) || 1));
  const end = Math.max(start, Math.min(4, Number(toTier) || start));
  const table = type === 'ego'
    ? (EGO_THREADSPIN_COSTS[grade] || EGO_THREADSPIN_COSTS.HE)
    : (IDENTITY_UPTIE_COSTS[rarity === 2 ? 2 : 3] || IDENTITY_UPTIE_COSTS[3]);

  let thread = 0;
  let shards = 0;
  for (let t = start + 1; t <= end; t++) {
    if (table[t]) {
      thread += table[t].thread;
      shards += table[t].shards;
    }
  }
  return { thread, shards };
}

export const EXP_LUX_STAGES = [
  { id: 'stage4', label: 'Stage 4 (Canto IV)', manualExp: 10000, manualMod: 3, skipExp: 15000, skipMod: 6 },
  { id: 'stage5', label: 'Stage 5 (Canto V)', manualExp: 12200, manualMod: 3, skipExp: 18300, skipMod: 6 },
  { id: 'stage6', label: 'Stage 6+ (Canto VI+)', manualExp: 14000, manualMod: 3, skipExp: 21000, skipMod: 6 }
];

export const THREAD_LUX_MODES = [
  { id: 'daily_bonus', label: 'Daily Bonus (Manual, 2 mod)', threadPerRun: 10, modPerRun: 2 },
  { id: 'daily_skip', label: 'Daily Bonus (Skip, 4 mod)', threadPerRun: 15, modPerRun: 4 },
  { id: 'no_bonus', label: 'No Bonus (Manual, 2 mod)', threadPerRun: 5, modPerRun: 2 }
];
