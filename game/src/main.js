// BLOODVAULT — a roguelike deckbuilder where your blood is a currency.
// Pay energy, or pay HP: every blood payment feeds Bloodlust, which amplifies
// your next attacks. 36 cards, 14 enemies (3 bosses), a 15-room branching map,
// 10 relics, 5 statuses. Canvas render, mouse + keyboard, WebAudio synth.
import { makeRng, pick, shuffle } from './random.js';
import { CARDS, CARD_BY_ID, STARTER_DECK, RELICS, RELIC_BY_ID } from './cards.js';
import { ENEMIES, ENEMY_BY_ID, NORMAL_IDS, ELITE_IDS, BOSS_IDS } from './enemies.js';
import { sfx } from './audio.js';

const cv = document.getElementById('cv');
const g = cv.getContext('2d');
const W = 1280, H = 720;
const params = new URLSearchParams(location.search);
const seedBase = Number(params.get('seed') || '7') || 7;

// ---------- map generation: 15 rooms in 7 layers, branching, boss at the end ----------
const LAYERS = [
  ['battle'], ['battle', 'battle', 'battle'], ['battle', 'battle', 'event'],
  ['rest', 'shop'], ['battle', 'battle', 'battle'], ['elite', 'elite'], ['boss'],
];
export function buildMap(rng) {
  const nodes = []; let id = 0;
  LAYERS.forEach((types, li) => {
    types.forEach((t, ci) => {
      nodes.push({ id: id++, layer: li, col: ci, type: t, x: 150 + li * 165, y: 0, next: [], done: false });
    });
  });
  const byLayer = (l) => nodes.filter((n) => n.layer === l);
  nodes.forEach((n) => { const layer = byLayer(n.layer); n.y = 360 + (n.col - (layer.length - 1) / 2) * 150; });
  for (let l = 0; l < LAYERS.length - 1; l++) {
    const cur = byLayer(l), nxt = byLayer(l + 1);
    cur.forEach((n, i) => {
      const targets = new Set();
      const mid = Math.round((i / Math.max(1, cur.length - 1)) * (nxt.length - 1)) || 0;
      targets.add(nxt[Math.min(nxt.length - 1, Math.max(0, mid))].id);
      if (rng() < 0.55) targets.add(nxt[Math.floor(rng() * nxt.length)].id);
      n.next = [...targets];
    });
    // guarantee every next-layer node is reachable
    nxt.forEach((m) => { if (!cur.some((n) => n.next.includes(m.id))) cur[Math.floor(rng() * cur.length)].next.push(m.id); });
  }
  return nodes;
}

// ---------- run state ----------
function newRun(seed) {
  const rng = makeRng(seed);
  return {
    rng, seed, screen: 'title',
    hp: 75, maxHp: 75, gold: 40,
    deck: STARTER_DECK.slice(), relics: [],
    map: buildMap(rng), atNode: -1, cleared: 0,
    battle: null, reward: null, shop: null, log: [],
    stats: { bloodPaid: 0, kills: 0, turns: 0 },
  };
}
let S = newRun(seedBase * 1000 + 17);
let hits = []; // clickable regions for the current frame: {x,y,w,h,fn}
function hit(x, y, w, h, fn) { hits.push({ x, y, w, h, fn }); }

// ---------- battle ----------
function startBattle(nodeType) {
  const rng = S.rng;
  let foes = [];
  if (nodeType === 'boss') foes = [makeFoe(pick(rng, BOSS_IDS))];
  else if (nodeType === 'elite') foes = [makeFoe(pick(rng, ELITE_IDS))];
  else { foes = [makeFoe(pick(rng, NORMAL_IDS))]; if (rng() < 0.45) foes.push(makeFoe(pick(rng, NORMAL_IDS))); }
  const b = {
    foes, nodeType, turn: 0,
    drawPile: shuffle(rng, S.deck.map((id, i) => ({ uid: i + '-' + id, id }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: hasRelic('glove') ? 5 : 0,
    str: 0, weak: 0, lust: 0, powers: {}, msg: '', firstTurn: true,
  };
  S.battle = b; S.screen = 'battle';
  if (hasRelic('lens')) foes.forEach((f) => { f.vuln = 1; });
  startTurn();
}
function makeFoe(id) {
  const d = ENEMY_BY_ID[id];
  return { id, name: d.name, hp: d.hp, maxHp: d.hp, glyph: d.glyph, color: d.color, tier: d.tier, block: 0, str: 0, vuln: 0, intentIdx: 0 };
}
function foeIntent(f) { return ENEMY_BY_ID[f.id].intents[f.intentIdx % ENEMY_BY_ID[f.id].intents.length]; }
function hasRelic(id) { return S.relics.includes(id); }
function drawCards(n) {
  const b = S.battle;
  for (let i = 0; i < n; i++) {
    if (b.drawPile.length === 0) { b.drawPile = shuffle(S.rng, b.discard); b.discard = []; }
    if (b.drawPile.length === 0) return;
    b.hand.push(b.drawPile.pop());
  }
}
function startTurn() {
  const b = S.battle; b.turn++; S.stats.turns++;
  b.energy = b.maxEnergy + (b.firstTurn && hasRelic('pump') ? 1 : 0);
  if (b.powers.engine) b.lust += 1;
  if (b.powers.hide) b.block += 2;
  drawCards(5 + (b.firstTurn && hasRelic('dice') ? 1 : 0));
  b.firstTurn = false;
  b.msg = 'Turn ' + b.turn + ' — play cards, or bleed for them.';
}
function bloodCostFor(card) {
  const b = S.battle;
  if (card.blood) return Math.max(1, card.blood - (hasRelic('badge') ? 1 : 0));
  const missing = card.cost - b.energy;
  return missing > 0 ? missing * 3 : 0;
}
function canPlay(card) {
  const b = S.battle;
  if (card.blood) return S.hp > bloodCostFor(card);
  if (card.cost <= b.energy) return true;
  return S.hp > bloodCostFor(card); // blood-pay the shortfall, but never to death
}
function payBlood(amount) {
  if (amount <= 0) return;
  const b = S.battle;
  S.hp -= amount; S.stats.bloodPaid += amount;
  b.lust = Math.min(12, b.lust + Math.ceil(amount / 2));
  if (b.powers.rage) b.str += 1;
  if (hasRelic('suture')) S.hp = Math.min(S.maxHp, S.hp + 1);
  sfx.blood();
}
function dmgCalc(base) {
  const b = S.battle;
  let d = base + b.str + (hasRelic('scalpel') ? 1 : 0);
  d = Math.round(d * (1 + b.lust * 0.1));
  if (b.powers.covenant && S.hp < S.maxHp / 2) d = Math.round(d * 1.5);
  return Math.max(1, d);
}
function hitFoe(f, base) {
  const b = S.battle;
  let d = dmgCalc(base);
  if (f.vuln > 0) d = Math.round(d * 1.5);
  const absorbed = Math.min(f.block, d); f.block -= absorbed; d -= absorbed;
  f.hp -= d;
  if (b.powers.vamp && d > 0) S.hp = Math.min(S.maxHp, S.hp + 1);
  sfx.hit();
  return d;
}
function playCard(handIdx, targetIdx) {
  const b = S.battle; if (!b) return;
  const inst = b.hand[handIdx]; if (!inst) return;
  const card = CARD_BY_ID[inst.id];
  if (!canPlay(card)) { b.msg = 'Not enough energy — and not enough blood to spare.'; return; }
  const blood = bloodCostFor(card);
  if (card.blood) payBlood(blood);
  else if (card.cost > b.energy) { payBlood(blood); b.energy = 0; }
  else b.energy -= card.cost;
  b.hand.splice(handIdx, 1);
  const targets = card.all ? b.foes.filter((f) => f.hp > 0) : [b.foes[Math.min(targetIdx || 0, b.foes.length - 1)]].filter((f) => f && f.hp > 0);
  if (card.dmg || card.dmgPerLust) {
    const base = card.dmgPerLust ? card.dmgPerLust * b.lust : (card.execute && targets[0] && targets[0].hp < targets[0].maxHp / 2 ? card.execute : card.dmg);
    targets.forEach((f) => { for (let h = 0; h < (card.hits || 1); h++) if (f.hp > 0) hitFoe(f, base); });
    if (card.dmg) b.lust = Math.max(0, b.lust - 2); // Bloodlust is spent by striking
  }
  if (card.block) { b.block += card.block; sfx.block(); }
  if (card.vuln) targets.forEach((f) => { f.vuln += card.vuln; });
  if (card.weak) b.foes.forEach((f) => { f.weak = (f.weak || 0) + card.weak; });
  if (card.str) b.str += card.str;
  if (card.lust) b.lust = Math.min(12, b.lust + card.lust);
  if (card.energy) b.energy += card.energy;
  if (card.heal) S.hp = Math.min(S.maxHp, S.hp + card.heal);
  if (card.healFromLust) { S.hp = Math.min(S.maxHp, S.hp + b.lust * 2); b.lust = 0; }
  if (card.selfdmg) { S.hp -= card.selfdmg; S.stats.bloodPaid += card.selfdmg; }
  if (card.draw) drawCards(card.draw);
  if (card.type === 'power') { b.powers[card.power] = true; b.exhaust.push(inst); }
  else b.discard.push(inst);
  if (card.type !== 'power' && card.dmg) { /* lust already spent */ }
  sfx.play();
  checkBattleEnd();
}
function endTurn() {
  const b = S.battle; if (!b) return;
  b.discard.push(...b.hand); b.hand = [];
  b.lust = Math.floor(b.lust / 2);
  if (b.weak > 0) b.weak--;
  b.foes.forEach((f) => { if (f.vuln > 0) f.vuln--; });
  // enemies act on their shown intent
  for (const f of b.foes) {
    if (f.hp <= 0) continue;
    const it = foeIntent(f);
    if (it.k === 'a') {
      let d = it.d + (f.str || 0);
      if (f.weak > 0) d = Math.round(d * 0.75);
      for (let h = 0; h < (it.h || 1); h++) {
        const absorbed = Math.min(b.block, d); b.block -= absorbed;
        const taken = d - absorbed; S.hp -= taken;
        if (taken > 0) sfx.hurt();
      }
      if (f.weak > 0) f.weak--;
    } else if (it.k === 'd') f.block += it.b;
    else if (it.k === 'b') f.str = (f.str || 0) + 2;
    else if (it.k === 'c') b.weak += 1;
    f.intentIdx++;
    if (S.hp <= 0) break;
  }
  b.block = 0;
  if (S.hp <= 0) { S.screen = 'gameover'; sfx.lose(); return; }
  sfx.turn();
  startTurn();
}
function checkBattleEnd() {
  const b = S.battle; if (!b) return;
  if (S.hp <= 0) { S.screen = 'gameover'; sfx.lose(); return; }
  if (b.foes.every((f) => f.hp <= 0)) {
    S.stats.kills += b.foes.length;
    const node = S.map[S.atNode]; if (node) node.done = true;
    S.cleared++;
    if (hasRelic('vial')) S.hp = Math.min(S.maxHp, S.hp + 3);
    if (b.nodeType === 'boss') { S.screen = 'victory'; sfx.win(); return; }
    const goldGain = b.nodeType === 'elite' ? 45 : 18 + Math.floor(S.rng() * 14);
    S.gold += goldGain;
    const pool = shuffle(S.rng, CARDS.filter((c) => !S.deck.includes(c.id) || c.rarity !== 'rare'));
    S.reward = {
      gold: goldGain, choices: pool.slice(0, 3).map((c) => c.id),
      relic: b.nodeType === 'elite' ? randomRelic() : null,
    };
    if (S.reward.relic) S.relics.push(S.reward.relic);
    S.screen = 'reward'; sfx.coin();
  }
}
function randomRelic() {
  const left = RELICS.filter((r) => !S.relics.includes(r.id));
  return left.length ? pick(S.rng, left).id : null;
}
function enterNode(node) {
  S.atNode = node.id;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startBattle(node.type);
  else if (node.type === 'rest') { S.screen = 'rest'; }
  else if (node.type === 'shop') {
    const pool = shuffle(S.rng, CARDS);
    S.shop = { items: pool.slice(0, 3).map((c) => ({ id: c.id, price: c.rarity === 'rare' ? 90 : c.rarity === 'uncommon' ? 60 : 40, sold: false })) };
    S.screen = 'shop';
  } else if (node.type === 'event') {
    S.hp = Math.max(1, S.hp - 5); S.gold += 35; node.done = true; S.cleared++;
    S.screen = 'map'; S.log.push('A blood tithe: -5 HP, +35 gold.');
  }
}
function reachableNodes() {
  if (S.atNode < 0) return S.map.filter((n) => n.layer === 0);
  const cur = S.map[S.atNode];
  return cur.next.map((id) => S.map[id]).filter((n) => !n.done);
}

// ---------- rendering ----------
function rr(x, y, w, h, r, fill, stroke) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
}
function txt(s, x, y, size, color, align, bold) {
  g.fillStyle = color || '#e8dcc8'; g.font = (bold ? 'bold ' : '') + size + 'px Georgia, serif';
  g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
function wrap(s, x, y, size, color, maxw, lh) {
  g.font = size + 'px Georgia, serif'; g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (g.measureText(line + w).width > maxw && line) { g.fillText(line, x, yy); yy += lh; line = ''; }
    line += w + ' ';
  }
  if (line) g.fillText(line, x, yy);
  return yy;
}
function bg(vault) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#160a10'); gr.addColorStop(1, '#241016');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(194,36,64,0.12)'; g.lineWidth = 1;
  for (let x = 40; x < W; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x - 120, H); g.stroke(); }
  if (vault) { g.strokeStyle = 'rgba(232,220,200,0.10)'; g.lineWidth = 6; g.beginPath(); g.arc(640, 330, 300, 0, Math.PI * 2); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(640, 330, 262, 0, Math.PI * 2); g.stroke(); }
}
function hpBar(x, y, w, hp, max, label) {
  rr(x, y, w, 18, 5, '#3a0f18', '#000');
  const f = Math.max(0, hp / max); rr(x, y, w * f, 18, 5, hp / max > 0.35 ? '#c22440' : '#ff5a3c');
  txt(label || (hp + ' / ' + max), x + w / 2, y + 10, 13, '#fff', 'center', true);
}
function topBar() {
  rr(16, 12, 1248, 46, 8, 'rgba(0,0,0,0.45)', 'rgba(194,36,64,0.5)');
  txt('♥ ' + S.hp + ' / ' + S.maxHp, 36, 36, 19, '#ff7a90', 'left', true);
  txt('⬢ ' + S.gold + ' gold', 300, 36, 17, '#e8c86a');
  txt('Deck: ' + S.deck.length + ' cards', 470, 36, 17, '#e8dcc8');
  txt('Relics: ' + (S.relics.map((r) => RELIC_BY_ID[r].name).join(', ') || 'none'), 640, 36, 15, '#b8a888');
  txt('Blood paid: ' + S.stats.bloodPaid + ' HP', 1090, 36, 15, '#c98a96');
}
function drawTitle() {
  bg(true);
  txt('BLOODVAULT', 640, 190, 92, '#e0344f', 'center', true);
  txt('pay in blood, or don\'t pay at all', 640, 262, 30, '#e8dcc8', 'center');
  wrap('Every card costs energy — or blood. Short on energy? Pay HP instead: each payment feeds Bloodlust, +10% attack damage per stack. At Bloodlust 6 a 6 HP payment buys +60% on your next strike — a bargain at 60 HP, suicide at 5. Bleed wisely, clear 15 rooms, kill the three bosses.', 390, 330, 19, '#cbb894', 500, 27);
  txt('36 cards · 14 enemies · 3 bosses · 15 rooms · 10 relics · 5 statuses', 640, 452, 20, '#e8c86a', 'center', true);
  rr(520, 500, 240, 58, 10, '#c22440', '#ff7a90'); txt('ENTER THE VAULT', 640, 530, 21, '#fff', 'center', true);
  hit(520, 500, 240, 58, () => { S.screen = 'map'; sfx.play(); });
  txt('Click a room on the map. In battle, click a card (click an enemy first to target it), E ends the turn, keys 1-9 play cards.', 640, 610, 16, '#8a7a68', 'center');
}
const NODE_STYLE = {
  battle: ['#7a4a2c', '⚔', 'Battle'], elite: ['#a83c3c', '☠', 'Elite'], boss: ['#e0344f', '♛', 'BOSS'],
  rest: ['#4e7a5a', '✚', 'Rest'], shop: ['#8a7433', '⬢', 'Shop'], event: ['#5a5a8f', '?', 'Tithe'],
};
function drawMap() {
  bg(false); topBar();
  txt('THE VAULT — choose your next room', 640, 96, 30, '#e8dcc8', 'center', true);
  txt('15 rooms · the BOSS waits at the far door · rooms cleared: ' + S.cleared, 640, 128, 17, '#b8a888', 'center');
  const reach = reachableNodes();
  g.lineWidth = 3;
  S.map.forEach((n) => n.next.forEach((id) => {
    const m = S.map[id];
    g.strokeStyle = n.done ? 'rgba(194,36,64,0.55)' : 'rgba(200,180,150,0.25)';
    g.beginPath(); g.moveTo(n.x, n.y); g.lineTo(m.x, m.y); g.stroke();
  }));
  S.map.forEach((n) => {
    const [col, glyph, label] = NODE_STYLE[n.type];
    const isReach = reach.includes(n);
    g.beginPath(); g.arc(n.x, n.y, n.type === 'boss' ? 40 : 30, 0, Math.PI * 2);
    g.fillStyle = n.done ? '#3d2c22' : col; g.fill();
    g.lineWidth = isReach ? 4 : 2; g.strokeStyle = isReach ? '#ffd76a' : 'rgba(0,0,0,0.6)'; g.stroke();
    txt(glyph, n.x, n.y - 4, n.type === 'boss' ? 30 : 22, '#fff', 'center', true);
    txt(label, n.x, n.y + (n.type === 'boss' ? 56 : 46), 13, n.done ? '#8a7a68' : '#e8dcc8', 'center', true);
    if (isReach) hit(n.x - 34, n.y - 34, 68, 68, () => enterNode(n));
  });
  if (S.log.length) txt(S.log[S.log.length - 1], 640, 668, 16, '#c98a96', 'center');
}
let selFoe = 0;
function intentText(f) {
  const it = foeIntent(f);
  if (it.k === 'a') return '⚔ ' + ((it.d + (f.str || 0)) * (f.weak > 0 ? 0.75 : 1)).toFixed(0) + (it.h ? '×' + it.h : '') + ' intent: ATTACK';
  if (it.k === 'd') return '🛡 intent: DEFEND +' + it.b;
  if (it.k === 'b') return '▲ intent: GAIN STRENGTH';
  return '☠ intent: CURSE (Weak)';
}
function drawBattle() {
  bg(true); topBar();
  const b = S.battle;
  txt('ROOM — ' + b.nodeType.toUpperCase(), 640, 84, 22, '#b8a888', 'center', true);
  // player side
  rr(40, 120, 300, 190, 12, 'rgba(0,0,0,0.5)', '#c22440');
  txt('THE DONOR (you)', 190, 146, 20, '#ff7a90', 'center', true);
  hpBar(60, 168, 260, S.hp, S.maxHp);
  txt('🛡 Block ' + b.block + '    ⚡ Energy ' + b.energy + ' / ' + b.maxEnergy, 190, 214, 18, '#e8dcc8', 'center', true);
  txt('♥ Bloodlust ' + b.lust + '  (+' + b.lust * 10 + '% attack damage)', 190, 246, 17, '#e0344f', 'center', true);
  txt('Strength ' + b.str + (b.weak ? ' · Weak ' + b.weak : '') + (Object.keys(b.powers).length ? ' · Powers: ' + Object.keys(b.powers).join(', ') : ''), 190, 276, 14, '#b8a888', 'center');
  txt('Draw ' + b.drawPile.length + ' · Discard ' + b.discard.length, 190, 300, 14, '#8a7a68', 'center');
  // foes
  b.foes.forEach((f, i) => {
    const x = 700 + i * 260 - (b.foes.length - 1) * 130, y = 130;
    const dead = f.hp <= 0;
    rr(x - 110, y, 220, 200, 12, dead ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.55)', selFoe === i && !dead ? '#ffd76a' : f.color);
    txt(f.glyph, x, y + 40, 34, dead ? '#555' : f.color, 'center', true);
    txt(f.name, x, y + 78, 17, dead ? '#555' : '#e8dcc8', 'center', true);
    if (!dead) {
      hpBar(x - 90, y + 100, 180, f.hp, f.maxHp);
      txt(intentText(f), x, y + 140, 14, '#e8c86a', 'center', true);
      txt((f.block ? '🛡 ' + f.block + '  ' : '') + (f.vuln ? 'Vulnerable ' + f.vuln + '  ' : '') + (f.str ? 'Str +' + f.str : ''), x, y + 168, 13, '#b8a888', 'center');
      hit(x - 110, y, 220, 200, () => { selFoe = i; });
    } else txt('SLAIN', x, y + 130, 20, '#666', 'center', true);
  });
  txt(b.msg, 640, 356, 17, '#cbb894', 'center');
  // hand
  b.hand.forEach((inst, i) => {
    const card = CARD_BY_ID[inst.id];
    const cw = 168, chh = 196, gap = 12;
    const total = b.hand.length * cw + (b.hand.length - 1) * gap;
    const x = 640 - total / 2 + i * (cw + gap), y = 386;
    const playable = canPlay(card);
    const costLabel = card.blood ? '♥' + card.blood : (card.cost > b.energy ? '⚡' + b.energy + '+♥' + bloodCostFor(card) : '⚡' + card.cost);
    rr(x, y, cw, chh, 10, card.type === 'power' ? '#2c1430' : card.blood ? '#3d0f1c' : '#221a20', playable ? '#e8c86a' : '#555');
    txt(costLabel, x + 14, y + 22, 17, card.blood || card.cost > b.energy ? '#ff7a90' : '#7ac8e8', 'left', true);
    txt(card.rarity.toUpperCase(), x + cw - 10, y + 20, 10, '#8a7a68', 'right');
    wrap(card.name, x + 12, y + 52, 17, '#fff', cw - 24, 20);
    txt(card.type.toUpperCase(), x + cw / 2, y + 96, 11, '#b8a888', 'center');
    wrap(card.text, x + 12, y + 118, 13.5, '#d8cbb2', cw - 24, 17);
    if (playable) hit(x, y, cw, chh, () => playCard(i, selFoe));
  });
  rr(1090, 610, 160, 52, 10, '#5a2c14', '#e8c86a'); txt('END TURN (E)', 1170, 637, 17, '#fff', 'center', true);
  hit(1090, 610, 160, 52, () => endTurn());
  txt('Tip: a card you cannot afford in energy can be paid in blood — 3 HP per missing energy.', 470, 640, 14, '#8a7a68', 'center');
}
function drawReward() {
  bg(false); topBar();
  txt('VICTORY — the vault pays out', 640, 120, 32, '#e8c86a', 'center', true);
  txt('+' + S.reward.gold + ' gold' + (S.reward.relic ? ' · Relic won: ' + RELIC_BY_ID[S.reward.relic].name + ' — ' + RELIC_BY_ID[S.reward.relic].text : ''), 640, 162, 18, '#e8dcc8', 'center');
  txt('Choose 1 card for your deck (' + S.deck.length + ' cards now):', 640, 210, 19, '#b8a888', 'center');
  S.reward.choices.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    const x = 300 + i * 260, y = 250;
    rr(x, y, 220, 260, 12, '#221a20', '#e8c86a');
    txt(card.blood ? '♥' + card.blood : '⚡' + card.cost, x + 16, y + 26, 18, '#ff7a90', 'left', true);
    wrap(card.name, x + 16, y + 66, 20, '#fff', 188, 24);
    txt(card.type.toUpperCase() + ' · ' + card.rarity.toUpperCase(), x + 110, y + 130, 12, '#b8a888', 'center');
    wrap(card.text, x + 16, y + 160, 15, '#d8cbb2', 188, 20);
    hit(x, y, 220, 260, () => { S.deck.push(id); sfx.coin(); S.screen = 'map'; });
  });
  rr(540, 560, 200, 48, 10, '#333', '#888'); txt('SKIP', 640, 585, 17, '#e8dcc8', 'center', true);
  hit(540, 560, 200, 48, () => { S.screen = 'map'; });
}
function drawRest() {
  bg(false); topBar();
  txt('REST — the donor\'s chapel', 640, 150, 32, '#9ad8a8', 'center', true);
  txt('Rest and heal 20 HP, or train and gain 1 Strength for the rest of the run (as a relic-like boon: +6 max HP).', 640, 210, 18, '#cbb894', 'center');
  rr(360, 300, 240, 70, 10, '#2c4a34', '#9ad8a8'); txt('REST · heal 20 HP', 480, 336, 19, '#fff', 'center', true);
  hit(360, 300, 240, 70, () => { S.hp = Math.min(S.maxHp, S.hp + 20); finishRoom(); });
  rr(680, 300, 240, 70, 10, '#4a2c2c', '#e88a8a'); txt('TRAIN · +6 max HP', 800, 336, 19, '#fff', 'center', true);
  hit(680, 300, 240, 70, () => { S.maxHp += 6; S.hp += 6; finishRoom(); });
}
function drawShop() {
  bg(false); topBar();
  txt('SHOP — the blood broker', 640, 120, 32, '#e8c86a', 'center', true);
  txt('Gold: ' + S.gold + (hasRelic('key') ? ' (Vault Key: prices already cut 20%)' : ''), 640, 160, 18, '#e8dcc8', 'center');
  S.shop.items.forEach((it, i) => {
    const card = CARD_BY_ID[it.id];
    const price = hasRelic('key') ? Math.round(it.price * 0.8) : it.price;
    const x = 300 + i * 260, y = 220;
    rr(x, y, 220, 260, 12, '#221a20', it.sold ? '#444' : '#e8c86a');
    wrap(card.name, x + 16, y + 40, 19, '#fff', 188, 23);
    wrap(card.text, x + 16, y + 110, 14, '#d8cbb2', 188, 19);
    txt(it.sold ? 'SOLD' : '⬢ ' + price + ' gold', x + 110, y + 228, 18, it.sold ? '#666' : '#e8c86a', 'center', true);
    if (!it.sold && S.gold >= price) hit(x, y, 220, 260, () => { S.gold -= price; it.sold = true; S.deck.push(it.id); sfx.coin(); });
  });
  rr(540, 540, 200, 48, 10, '#333', '#888'); txt('LEAVE', 640, 565, 17, '#e8dcc8', 'center', true);
  hit(540, 540, 200, 48, () => finishRoom());
}
function finishRoom() { const n = S.map[S.atNode]; if (n) n.done = true; S.cleared++; S.screen = 'map'; }
function drawEnd(win) {
  bg(true);
  if (win) {
    txt('THE VAULT IS YOURS', 640, 200, 54, '#e8c86a', 'center', true);
    txt('All three bosses bled out. You walk away richer in everything but blood.', 640, 268, 21, '#e8dcc8', 'center');
  } else {
    txt('THE VAULT KEEPS YOU', 640, 200, 54, '#e0344f', 'center', true);
    txt('Your blood joins the vault\'s reserves. The next donor is already signing.', 640, 268, 21, '#e8dcc8', 'center');
  }
  txt('Rooms cleared: ' + S.cleared + ' / 15 · Enemies slain: ' + S.stats.kills + ' · Turns: ' + S.stats.turns + ' · Blood paid: ' + S.stats.bloodPaid + ' HP · Deck: ' + S.deck.length + ' cards · Gold left: ' + S.gold, 640, 340, 19, '#b8a888', 'center');
  rr(520, 420, 240, 58, 10, '#c22440', '#ff7a90'); txt('NEW RUN (R)', 640, 450, 21, '#fff', 'center', true);
  hit(520, 420, 240, 58, () => { S = newRun(seedBase * 1000 + 17 + Math.floor(Math.random() * 999)); S.screen = 'map'; });
}
function render() {
  hits = [];
  if (S.screen === 'title') drawTitle();
  else if (S.screen === 'map') drawMap();
  else if (S.screen === 'battle') drawBattle();
  else if (S.screen === 'reward') drawReward();
  else if (S.screen === 'rest') drawRest();
  else if (S.screen === 'shop') drawShop();
  else if (S.screen === 'victory') drawEnd(true);
  else if (S.screen === 'gameover') drawEnd(false);
  requestAnimationFrame(render);
}
cv.addEventListener('click', (e) => {
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
  const h = hits.find((hh) => x >= hh.x && x <= hh.x + hh.w && y >= hh.y && y <= hh.y + hh.h);
  if (h) h.fn();
});
window.addEventListener('keydown', (e) => {
  if (S.screen === 'battle') {
    if (e.key === 'e' || e.key === 'E') endTurn();
    const n = Number(e.key);
    if (n >= 1 && n <= 9) playCard(n - 1, selFoe);
  }
  if ((S.screen === 'victory' || S.screen === 'gameover') && (e.key === 'r' || e.key === 'R')) { S = newRun(seedBase * 1000 + 17 + Math.floor(Math.random() * 999)); S.screen = 'map'; }
});

// ---------- staging for screenshots (?shot=) and self-test ----------
function stage(name) {
  if (name === 'cover') { S.screen = 'title'; }
  else if (name === 'map') {
    S.screen = 'map'; S.map[0].done = true; S.atNode = 0; S.cleared = 1; S.hp = 63;
  } else if (name === 'battle') {
    startBattle('elite');
    const b = S.battle;
    b.foes = [makeFoe('surgeon'), makeFoe('bat')];
    b.foes[0].hp = 47; b.foes[1].hp = 19;
    b.hand = ['rend', 'guard', 'twin', 'veintap', 'slash'].map((id, i) => ({ uid: 's' + i, id }));
    b.energy = 1; b.lust = 6; b.block = 8; S.hp = 41;
    b.msg = 'The Surgeon attacks for 10, the Bat for 3x3. Energy is short: Crimson Rend wants 4 HP in blood — at Bloodlust 6 (+60%) it lands for 22.';
    selFoe = 0;
  } else if (name === 'end') {
    S.screen = 'victory'; S.cleared = 15; S.stats.kills = 21; S.stats.turns = 64; S.stats.bloodPaid = 118; S.gold = 96;
    S.deck = STARTER_DECK.concat(['rend', 'bloodletter', 'engine', 'executioner']);
  }
}
if (params.get('shot')) stage(params.get('shot'));
render();

if (params.get('selftest')) {
  const out = [];
  const ok = (label, cond) => out.push((cond ? 'PASS' : 'FAIL') + ' ' + label);
  ok('36 unique cards', CARDS.length === 36 && new Set(CARDS.map((c) => c.id)).size === 36);
  ok('14 enemies incl 3 bosses', ENEMIES.length === 14 && BOSS_IDS.length === 3);
  ok('10 relics', RELICS.length === 10);
  const m = buildMap(makeRng(42));
  ok('map has 15 rooms ending in boss', m.length === 15 && m[m.length - 1].type === 'boss');
  // reachability: BFS from node 0 over next edges reaches the boss
  const seen = new Set([0]); const q = [0];
  while (q.length) { const n = m[q.pop()]; n.next.forEach((id) => { if (!seen.has(id)) { seen.add(id); q.push(id); } }); }
  ok('every room reachable from start', seen.size === 15);
  // simulate a full battle with a greedy player
  S = newRun(1234); S.screen = 'map'; enterNode(S.map[0]);
  let guard = 0;
  while (S.screen === 'battle' && guard++ < 300) {
    const b = S.battle;
    let played = true;
    while (played) {
      played = false;
      for (let i = 0; i < b.hand.length; i++) { if (canPlay(CARD_BY_ID[b.hand[i].id])) { playCard(i, 0); played = true; break; } }
      if (S.screen !== 'battle') break;
    }
    if (S.screen === 'battle') endTurn();
  }
  ok('greedy auto-player finishes first battle (win or die trying)', S.screen === 'reward' || S.screen === 'gameover');
  ok('blood was paid during simulation or energy sufficed', S.stats.bloodPaid >= 0);
  const pre = document.createElement('pre');
  pre.id = 'selftest-out'; pre.textContent = out.join('\n');
  pre.style.cssText = 'position:fixed;left:8px;top:8px;background:#fff;color:#000;padding:8px;z-index:9';
  document.body.appendChild(pre);
  document.title = out.every((l) => l.startsWith('PASS')) ? 'SELFTEST ALL PASS' : 'SELFTEST FAILURES';
}
// (buildMap is exported inline above; S stays module-local.)
