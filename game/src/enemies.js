// BLOODVAULT bestiary: 14 enemy types. Each has an intent pattern the player can read:
// intents cycle in order; an intent is {kind:'attack',dmg,hits} | {kind:'defend',block}
// | {kind:'buff'} (gain strength) | {kind:'curse'} (apply weak to player).
export const ENEMIES = [
  { id: 'rat', name: 'Vault Rat', hp: 28, tier: 'normal', glyph: 'RAT', color: '#9a7b4f', intents: [{ k: 'a', d: 5 }, { k: 'a', d: 7 }, { k: 'd', b: 6 }] },
  { id: 'golem', name: 'Rust Golem', hp: 46, tier: 'normal', glyph: 'GLM', color: '#8a5a3c', intents: [{ k: 'a', d: 9 }, { k: 'd', b: 10 }, { k: 'a', d: 11 }] },
  { id: 'imp', name: 'Thorn Imp', hp: 32, tier: 'normal', glyph: 'IMP', color: '#5f8f4e', intents: [{ k: 'a', d: 4, h: 2 }, { k: 'c' }, { k: 'a', d: 8 }] },
  { id: 'leech', name: 'Mire Leech', hp: 36, tier: 'normal', glyph: 'LCH', color: '#4e7a8f', intents: [{ k: 'a', d: 6 }, { k: 'a', d: 6 }, { k: 'b' }, { k: 'a', d: 10 }] },
  { id: 'wraith', name: 'Ash Wraith', hp: 40, tier: 'normal', glyph: 'WRA', color: '#7a7f96', intents: [{ k: 'c' }, { k: 'a', d: 10 }, { k: 'a', d: 12 }] },
  { id: 'hound', name: 'Gear Hound', hp: 34, tier: 'normal', glyph: 'HND', color: '#96754e', intents: [{ k: 'a', d: 6 }, { k: 'a', d: 6 }, { k: 'a', d: 9 }] },
  { id: 'monk', name: 'Plague Monk', hp: 44, tier: 'normal', glyph: 'MNK', color: '#6e8f5a', intents: [{ k: 'a', d: 8 }, { k: 'b' }, { k: 'a', d: 8 }, { k: 'd', b: 8 }] },
  { id: 'bat', name: 'Crystal Bat', hp: 26, tier: 'normal', glyph: 'BAT', color: '#5a6ea8', intents: [{ k: 'a', d: 3, h: 3 }, { k: 'a', d: 7 }] },
  { id: 'executioner', name: 'Iron Executioner', hp: 78, tier: 'elite', glyph: 'EXE', color: '#a83c3c', intents: [{ k: 'a', d: 13 }, { k: 'a', d: 8, h: 2 }, { k: 'd', b: 12 }, { k: 'a', d: 18 }] },
  { id: 'surgeon', name: 'The Surgeon', hp: 84, tier: 'elite', glyph: 'SRG', color: '#b0b6c4', intents: [{ k: 'a', d: 10 }, { k: 'c' }, { k: 'a', d: 6, h: 3 }, { k: 'b' }, { k: 'a', d: 15 }] },
  { id: 'knight', name: 'Mirror Knight', hp: 90, tier: 'elite', glyph: 'KNI', color: '#8f96b8', intents: [{ k: 'd', b: 14 }, { k: 'a', d: 12 }, { k: 'a', d: 12 }, { k: 'b' }, { k: 'a', d: 16 }] },
  { id: 'heart', name: 'The Vault Heart', hp: 130, tier: 'boss', glyph: 'HRT', color: '#c22440', intents: [{ k: 'a', d: 11 }, { k: 'a', d: 7, h: 2 }, { k: 'b' }, { k: 'a', d: 16 }, { k: 'd', b: 15 }] },
  { id: 'matriarch', name: 'Crimson Matriarch', hp: 150, tier: 'boss', glyph: 'MAT', color: '#d1345b', intents: [{ k: 'c' }, { k: 'a', d: 13 }, { k: 'a', d: 9, h: 2 }, { k: 'b' }, { k: 'a', d: 19 }] },
  { id: 'donor', name: 'The First Donor', hp: 170, tier: 'boss', glyph: 'DNR', color: '#e0455f', intents: [{ k: 'a', d: 14 }, { k: 'a', d: 8, h: 3 }, { k: 'd', b: 18 }, { k: 'b' }, { k: 'a', d: 22 }] },
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));
export const NORMAL_IDS = ENEMIES.filter((e) => e.tier === 'normal').map((e) => e.id);
export const ELITE_IDS = ENEMIES.filter((e) => e.tier === 'elite').map((e) => e.id);
export const BOSS_IDS = ENEMIES.filter((e) => e.tier === 'boss').map((e) => e.id);
