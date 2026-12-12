// BLOODVAULT card pool: 36 unique cards.
// cost = energy cost. blood = HP cost instead of energy (a "blood card").
// Any card may ALSO be blood-paid when energy is short: 3 HP per missing energy,
// and every blood payment feeds the Bloodlust meter.
export const CARDS = [
  // ---- attacks (12) ----
  { id: 'slash', name: 'Slash', cost: 1, type: 'attack', rarity: 'common', dmg: 6, text: 'Deal 6 damage.' },
  { id: 'heavy', name: 'Heavy Blow', cost: 2, type: 'attack', rarity: 'common', dmg: 12, text: 'Deal 12 damage.' },
  { id: 'twin', name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', dmg: 4, hits: 2, text: 'Deal 4 damage twice.' },
  { id: 'rend', name: 'Crimson Rend', cost: 0, blood: 4, type: 'attack', rarity: 'uncommon', dmg: 14, text: 'Pay 4 HP. Deal 14 damage.' },
  { id: 'hemorrhage', name: 'Hemorrhage', cost: 1, type: 'attack', rarity: 'common', dmg: 5, vuln: 2, text: 'Deal 5 damage. Apply 2 Vulnerable.' },
  { id: 'sangstrike', name: 'Sanguine Strike', cost: 0, blood: 3, type: 'attack', rarity: 'uncommon', dmg: 8, draw: 1, text: 'Pay 3 HP. Deal 8 damage. Draw 1.' },
  { id: 'leech', name: 'Leech Fang', cost: 1, type: 'attack', rarity: 'common', dmg: 7, heal: 2, text: 'Deal 7 damage. Heal 2 HP.' },
  { id: 'executioner', name: 'Executioner', cost: 2, type: 'attack', rarity: 'rare', dmg: 10, execute: 18, text: 'Deal 10 damage, or 18 if the enemy is below half HP.' },
  { id: 'whirl', name: 'Whirlwind', cost: 2, type: 'attack', rarity: 'uncommon', dmg: 7, all: true, text: 'Deal 7 damage to ALL enemies.' },
  { id: 'needle', name: 'Needle Rain', cost: 0, type: 'attack', rarity: 'common', dmg: 3, text: 'Deal 3 damage.' },
  { id: 'bloodletter', name: 'Bloodletter', cost: 0, blood: 5, type: 'attack', rarity: 'rare', dmg: 6, hits: 3, text: 'Pay 5 HP. Deal 6 damage three times.' },
  { id: 'gorerush', name: 'Gore Rush', cost: 1, type: 'attack', rarity: 'uncommon', dmg: 9, lust: 2, text: 'Deal 9 damage. Gain 2 Bloodlust.' },
  // ---- skills (12) ----
  { id: 'guard', name: 'Guard', cost: 1, type: 'skill', rarity: 'common', block: 8, text: 'Gain 8 Block.' },
  { id: 'ironskin', name: 'Iron Skin', cost: 1, type: 'skill', rarity: 'common', block: 12, text: 'Gain 12 Block.' },
  { id: 'veintap', name: 'Vein Tap', cost: 0, blood: 2, type: 'skill', rarity: 'uncommon', energy: 2, text: 'Pay 2 HP. Gain 2 Energy.' },
  { id: 'adrenal', name: 'Adrenal Surge', cost: 0, type: 'skill', rarity: 'uncommon', draw: 2, selfdmg: 3, text: 'Lose 3 HP. Draw 2 cards.' },
  { id: 'brace', name: 'Brace', cost: 1, type: 'skill', rarity: 'common', block: 6, draw: 1, text: 'Gain 6 Block. Draw 1.' },
  { id: 'veil', name: 'Smoke Veil', cost: 1, type: 'skill', rarity: 'uncommon', block: 10, weak: 2, text: 'Gain 10 Block. Apply 2 Weak.' },
  { id: 'secondwind', name: 'Second Wind', cost: 2, type: 'skill', rarity: 'rare', heal: 10, text: 'Heal 10 HP.' },
  { id: 'stonewall', name: 'Stonewall', cost: 2, type: 'skill', rarity: 'uncommon', block: 20, text: 'Gain 20 Block.' },
  { id: 'quickhands', name: 'Quick Hands', cost: 0, type: 'skill', rarity: 'common', draw: 1, text: 'Draw 1 card.' },
  { id: 'pactward', name: 'Pact Ward', cost: 0, blood: 3, type: 'skill', rarity: 'uncommon', block: 14, text: 'Pay 3 HP. Gain 14 Block.' },
  { id: 'meditation', name: 'Meditation', cost: 1, type: 'skill', rarity: 'uncommon', draw: 2, text: 'Draw 2 cards.' },
  { id: 'riposte', name: 'Riposte Stance', cost: 1, type: 'skill', rarity: 'uncommon', block: 5, str: 1, text: 'Gain 5 Block and 1 Strength.' },
  // ---- blood & bargain skills (7) ----
  { id: 'crimsonarmor', name: 'Crimson Armor', cost: 0, blood: 4, type: 'skill', rarity: 'rare', block: 16, lust: 1, text: 'Pay 4 HP. Gain 16 Block and 1 Bloodlust.' },
  { id: 'frenzy', name: 'Frenzy', cost: 0, type: 'skill', rarity: 'uncommon', lust: 3, selfdmg: 2, text: 'Lose 2 HP. Gain 3 Bloodlust.' },
  { id: 'bloodboil', name: 'Blood Boil', cost: 1, type: 'skill', rarity: 'uncommon', lust: 3, text: 'Gain 3 Bloodlust.' },
  { id: 'siphon', name: 'Siphon', cost: 1, type: 'attack', rarity: 'uncommon', dmg: 4, heal: 4, text: 'Deal 4 damage. Heal 4 HP.' },
  { id: 'offering', name: 'Grand Offering', cost: 0, blood: 8, type: 'skill', rarity: 'rare', draw: 3, text: 'Pay 8 HP. Draw 3 cards.' },
  { id: 'transfuse', name: 'Transfuse', cost: 1, type: 'skill', rarity: 'rare', healFromLust: true, text: 'Heal 2 HP per Bloodlust. Clear Bloodlust.' },
  { id: 'lastpact', name: 'Last Pact', cost: 0, blood: 6, type: 'attack', rarity: 'rare', dmgPerLust: 2, text: 'Pay 6 HP. Deal 2 damage per Bloodlust.' },
  // ---- powers (5) ----
  { id: 'engine', name: 'Bloodlust Engine', cost: 1, type: 'power', rarity: 'rare', power: 'engine', text: 'Power: gain 1 Bloodlust at the start of each turn.' },
  { id: 'thickhide', name: 'Thick Hide', cost: 1, type: 'power', rarity: 'uncommon', power: 'hide', text: 'Power: gain 2 Block at the start of each turn.' },
  { id: 'vampiric', name: 'Vampiric Pact', cost: 2, type: 'power', rarity: 'rare', power: 'vamp', text: 'Power: your attacks heal 1 HP per hit.' },
  { id: 'ragevessel', name: 'Rage Vessel', cost: 1, type: 'power', rarity: 'uncommon', power: 'rage', text: 'Power: whenever you pay blood, gain 1 Strength.' },
  { id: 'covenant', name: 'Final Covenant', cost: 2, type: 'power', rarity: 'rare', power: 'covenant', text: 'Power: while below half HP, your attacks deal +50%.' },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = ['slash', 'slash', 'slash', 'slash', 'guard', 'guard', 'guard', 'heavy', 'needle', 'brace'];
export const RELICS = [
  { id: 'vial', name: 'Blood Vial', text: 'Heal 3 HP after each battle.' },
  { id: 'chalice', name: 'Iron Chalice', text: '+10 max HP.' },
  { id: 'scalpel', name: 'Sharp Scalpel', text: 'Your attacks deal +1 damage.' },
  { id: 'glove', name: 'Velvet Glove', text: 'Start each battle with 5 Block.' },
  { id: 'badge', name: "Donor's Badge", text: 'Blood payments cost 1 less HP.' },
  { id: 'pump', name: 'Heart Pump', text: '+1 Energy on your first turn of each battle.' },
  { id: 'dice', name: 'Bone Dice', text: 'Draw +1 card on your first turn of each battle.' },
  { id: 'lens', name: 'Crimson Lens', text: 'Enemies start battles with 1 Vulnerable.' },
  { id: 'suture', name: 'Suture Kit', text: 'Heal 1 HP whenever you pay blood.' },
  { id: 'key', name: 'Vault Key', text: 'Gain 25 gold at once. Shops are 20% cheaper.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
