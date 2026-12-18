// Moonpetal Duel — a lantern-lit card battler. Original game, hand-written.
import { CARDS, DECKS, RIVALS, SUITS, TROPHIES, byId } from './cards.js';
import { W, H, rr, text, wrap, backdrop, table, portrait, cardFace, cardBack, button, bar } from './draw.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed') || (Math.random() * 1e9)) >>> 0;
function rnd() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = a => a[Math.floor(rnd() * a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- persistent progress ----------
const save = (() => {
  try { return JSON.parse(localStorage.getItem('moonpetal-duel') || '{}'); } catch { return {}; }
})();
save.campaign = save.campaign || 0;
save.trophies = save.trophies || [];
save.duels = save.duels || 0;
save.wins = save.wins || 0;
function persist() { try { localStorage.setItem('moonpetal-duel', JSON.stringify(save)); } catch { /* private mode */ } }
function award(id) {
  if (!save.trophies.includes(id)) {
    save.trophies.push(id); persist();
    banner('🏆 Trophy: ' + (TROPHIES.find(t => t.id === id)?.name || id));
  }
}

// ---------- global state ----------
let screen = 'title';           // title | decks | play | end | gallery | help
let mode = 'campaign';          // campaign | quick | endless
let deckSuit = 'ember';
let streak = 0;
let duel = null;
let hover = { x: -99, y: -99 };
let buttons = [];
let bannerText = '', bannerUntil = 0;
let shake = 0;
const petals = Array.from({ length: 42 }, () => ({
  x: rnd() * W, y: rnd() * H, size: 4 + rnd() * 7, rot: rnd() * 6.28,
  vx: -0.25 - rnd() * 0.5, vy: 0.25 + rnd() * 0.6, alpha: 0.25 + rnd() * 0.5,
  color: pick(['#ffb7d5', '#ffd166', '#c9a7ff', '#fff1f6']),
}));

function banner(s, ms = 2200) { bannerText = s; bannerUntil = performance.now() + ms; }
function announce(s) { if (statusEl) statusEl.textContent = s; }

// ---------- duel setup ----------
let uid = 1;
function makeMinion(card) {
  return { uid: uid++, card, atk: card.atk, hp: card.hp, maxhp: card.hp, ready: card.kw === 'swift', frozen: false };
}
function makeSide(deckIds, hp) {
  return {
    hp, maxhp: hp, shield: 0, energy: 3, maxEnergy: 3,
    deck: shuffle(deckIds.map(id => byId[id])),
    hand: [], board: [], fatigue: 0,
  };
}
function drawCards(side, n, who) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) {
      side.fatigue++;
      hurtHero(side, side.fatigue, who);
      log(`${who === 'you' ? 'Your' : 'Rival'} deck is empty — fatigue ${side.fatigue}!`);
      continue;
    }
    if (side.hand.length < 8) side.hand.push(side.deck.pop());
  }
}
function foeDeck(rival) {
  const base = DECKS.find(d => d.suit === rival.suit) || DECKS[0];
  const ids = [...base.cards];
  // stronger rivals swap early cards for finishers
  for (let i = 0; i < rival.power; i++) ids[i] = pick(['comet-fall', 'ember-drake', 'pearl-whale', 'elder-oak', 'storm-serpent']);
  return ids;
}
function startDuel() {
  const deck = DECKS.find(d => d.suit === deckSuit);
  let rival;
  if (mode === 'campaign') rival = RIVALS[Math.min(save.campaign, RIVALS.length - 1)];
  else if (mode === 'endless') {
    const base = pick(RIVALS);
    rival = { ...base, hp: 26 + streak * 3, power: Math.min(5, streak), title: base.title + ` · streak ${streak}` };
  } else rival = { ...pick(RIVALS.slice(1, 5)) };
  duel = {
    rival, turn: 1, phase: 'player', over: false, won: false,
    you: makeSide(deck.cards, 30),
    foe: makeSide(foeDeck(rival), rival.hp),
    selCard: -1, selMinion: -1, aiAt: 0, aiStep: 0,
    floaters: [], particles: [], log: [], stats: { dealt: 0, played: 0, slain: 0 },
    startedAt: performance.now(),
  };
  drawCards(duel.you, 5, 'you');
  drawCards(duel.foe, 5, 'foe');
  screen = 'play';
  log(`Duel vs ${rival.name}, ${rival.title}.`);
  log(rival.line);
  banner(`⚔ ${rival.name} — ${rival.title}`, 2600);
  announce(`Duel started against ${rival.name}. Your turn.`);
  sfx.turn();
}
function log(s) { if (duel) { duel.log.push(s); if (duel.log.length > 6) duel.log.shift(); } }

// ---------- combat ----------
function floater(x, y, s, color, size = 30) {
  duel.floaters.push({ x, y, s, color, size, born: performance.now() });
}
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, v = 1 + rnd() * 3.4;
    duel.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 1, color, size: 2 + rnd() * 4 });
  }
}
function heroPos(who) { return who === 'you' ? { x: 128, y: 738 } : { x: 640, y: 104 }; }
function boardPos(who, i, n) {
  const spacing = 132, startX = 640 - ((n - 1) * spacing) / 2;
  return { x: startX + i * spacing, y: who === 'you' ? 502 : 272 };
}
function hurtHero(side, dmg, who) {
  if (dmg <= 0 || duel.over) return;
  const absorbed = Math.min(side.shield, dmg);
  side.shield -= absorbed;
  const rest = dmg - absorbed;
  side.hp -= rest;
  const p = heroPos(who);
  floater(p.x, p.y - 56, absorbed && !rest ? `🛡 ${absorbed}` : `-${rest || absorbed}`, '#ff6b6b', dmg >= 8 ? 44 : 32);
  burst(p.x, p.y, '#ff8a5c', dmg >= 8 ? 30 : 16);
  if (who === 'foe') { duel.stats.dealt += rest; if (rest >= 8) award('big-hit'); }
  shake = Math.min(14, 4 + dmg);
  if (dmg >= 8) sfx.bigHit(); else sfx.hit();
  checkEnd();
}
function hurtMinion(side, idx, dmg, who) {
  const m = side.board[idx]; if (!m) return;
  m.hp -= dmg;
  const p = boardPos(who, idx, side.board.length);
  floater(p.x, p.y - 66, `-${dmg}`, '#ffb3b3', 28);
  burst(p.x, p.y, SUITS[m.card.suit].color, 14);
  sfx.hit();
  if (m.hp <= 0) {
    side.board.splice(idx, 1);
    burst(p.x, p.y, '#ffd166', 26);
    log(`${m.card.name} falls.`);
    if (who === 'foe') duel.stats.slain++;
    sfx.death();
  }
}
function healHero(side, val, who) {
  const before = side.hp;
  side.hp = Math.min(side.maxhp, side.hp + val);
  const p = heroPos(who);
  floater(p.x, p.y - 56, `+${side.hp - before}`, '#7ee08a', 30);
  burst(p.x, p.y, '#7ee08a', 14);
  sfx.heal();
}
function checkEnd() {
  if (!duel || duel.over) return;
  if (duel.foe.hp <= 0 || duel.you.hp <= 0) {
    duel.over = true;
    duel.won = duel.foe.hp <= 0 && duel.you.hp > 0;
    duel.phase = 'over';
    save.duels++;
    if (duel.won) {
      save.wins++;
      award('first-win');
      if (duel.you.hp >= duel.you.maxhp) award('untouched');
      if (mode === 'campaign') {
        save.campaign = Math.min(RIVALS.length, Math.max(save.campaign, RIVALS.indexOf(duel.rival) + 1));
        if (save.campaign >= 3) award('campaign-3');
        if (save.campaign >= RIVALS.length) award('campaign-6');
      }
      if (mode === 'endless') { streak++; if (streak >= 3) award('streak-3'); }
      sfx.win();
    } else {
      if (mode === 'endless') streak = 0;
      sfx.lose();
    }
    if (save.duels >= 10) award('veteran');
    persist();
    setTimeout(() => { screen = 'end'; }, shot ? 0 : 1400);
    announce(duel.won ? 'Victory!' : 'Defeat.');
  }
}

// Play a card for `who`; target = {kind:'hero'} | {kind:'minion', idx} | null
function playCard(who, handIdx, target) {
  const me = who === 'you' ? duel.you : duel.foe;
  const foe = who === 'you' ? duel.foe : duel.you;
  const foeWho = who === 'you' ? 'foe' : 'you';
  const card = me.hand[handIdx];
  if (!card || card.cost > me.energy) return false;
  if (card.kind === 'minion' && me.board.length >= 5) { if (who === 'you') { banner('Your board is full (5)'); sfx.error(); } return false; }
  me.energy -= card.cost;
  me.hand.splice(handIdx, 1);
  if (who === 'you') duel.stats.played++;
  const label = who === 'you' ? 'You play' : `${duel.rival.name} plays`;
  log(`${label} ${card.name}.`);
  switch (card.kind) {
    case 'minion': {
      me.board.push(makeMinion(card));
      const p = boardPos(who, me.board.length - 1, me.board.length);
      burst(p.x, p.y, SUITS[card.suit].color, 20);
      sfx.summon();
      break;
    }
    case 'dmg': case 'drain': {
      if (target?.kind === 'minion') hurtMinion(foe, target.idx, card.val, foeWho);
      else hurtHero(foe, card.val, foeWho);
      if (card.kind === 'drain') healHero(me, card.val, who);
      break;
    }
    case 'aoe': {
      for (let i = foe.board.length - 1; i >= 0; i--) hurtMinion(foe, i, card.val, foeWho);
      if (!foe.board.length) hurtHero(foe, 2, foeWho);
      break;
    }
    case 'heal': healHero(me, card.val, who); if (card.id === 'bloom') drawCards(me, 1, who); break;
    case 'shield': me.shield += card.val; floater(heroPos(who).x, heroPos(who).y - 56, `🛡 +${card.val}`, '#9fd8ff', 28); sfx.shield(); break;
    case 'draw': drawCards(me, card.val, who); sfx.draw(); break;
    case 'buff': me.board.forEach(m => { m.atk += card.val; }); burst(640, who === 'you' ? 502 : 272, '#ffd166', 24); sfx.play(); break;
    case 'freeze': foe.board.forEach(m => { m.frozen = true; m.ready = false; }); hurtHero(foe, card.val, foeWho); sfx.freeze(); break;
  }
  if (who === 'you') { duel.selCard = -1; duel.selMinion = -1; }
  checkEnd();
  return true;
}

function attack(who, atkIdx, target) {
  const me = who === 'you' ? duel.you : duel.foe;
  const foe = who === 'you' ? duel.foe : duel.you;
  const foeWho = who === 'you' ? 'foe' : 'you';
  const m = me.board[atkIdx];
  if (!m || !m.ready || m.frozen) return false;
  const guards = foe.board.map((x, i) => x.card.kw === 'guard' ? i : -1).filter(i => i >= 0);
  if (guards.length && !(target.kind === 'minion' && guards.includes(target.idx))) {
    if (who === 'you') { banner('A Guard minion blocks the way!'); sfx.error(); }
    return false;
  }
  m.ready = false;
  log(`${m.card.name} attacks ${target.kind === 'hero' ? (who === 'you' ? duel.rival.name : 'you') : foe.board[target.idx]?.card.name}.`);
  if (target.kind === 'hero') hurtHero(foe, m.atk, foeWho);
  else {
    const defender = foe.board[target.idx];
    const counter = defender ? defender.atk : 0;
    hurtMinion(foe, target.idx, m.atk, foeWho);
    if (counter && me.board.includes(m)) hurtMinion(me, me.board.indexOf(m), counter, who);
  }
  if (who === 'you') duel.selMinion = -1;
  checkEnd();
  return true;
}

function endPlayerTurn() {
  if (duel.phase !== 'player' || duel.over) return;
  duel.phase = 'foe';
  duel.selCard = -1; duel.selMinion = -1;
  duel.foe.maxEnergy = Math.min(8, duel.foe.maxEnergy + (duel.turn > 1 ? 1 : 0));
  duel.foe.energy = duel.foe.maxEnergy;
  drawCards(duel.foe, 1, 'foe');
  duel.foe.board.forEach(m => { m.ready = !m.frozen; });
  duel.aiAt = performance.now() + 650;
  duel.aiStep = 0;
  banner(`${duel.rival.name}'s turn`);
  sfx.turn();
  announce(`${duel.rival.name}'s turn.`);
}
function startPlayerTurn() {
  duel.turn++;
  duel.phase = 'player';
  duel.you.maxEnergy = Math.min(8, duel.you.maxEnergy + 1);
  duel.you.energy = duel.you.maxEnergy;
  drawCards(duel.you, 1, 'you');
  duel.you.board.forEach(m => { m.ready = !m.frozen; m.frozen = false; });
  duel.foe.board.forEach(m => { m.frozen = false; });
  banner('Your turn');
  sfx.turn();
  announce('Your turn.');
}

// ---------- foe AI (one action per tick) ----------
function aiTick(now) {
  if (duel.phase !== 'foe' || duel.over || now < duel.aiAt) return;
  duel.aiAt = now + 780;
  const foe = duel.foe, you = duel.you;
  // 1) play cards while possible
  const playable = foe.hand.map((c, i) => ({ c, i })).filter(x => x.c.cost <= foe.energy);
  const tryPlay = (pred, target) => {
    const x = playable.find(pred);
    return x ? playCard('foe', x.i, target) : false;
  };
  if (foe.hp <= 10 && tryPlay(x => x.c.kind === 'heal' || x.c.kind === 'drain', { kind: 'hero' })) return;
  if (you.board.length >= 2 && tryPlay(x => x.c.kind === 'aoe' || x.c.kind === 'freeze')) return;
  if (tryPlay(x => x.c.kind === 'minion')) return;
  // removal: kill a threatening minion, else burn face when ahead
  const dmgCard = playable.find(x => x.c.kind === 'dmg');
  if (dmgCard) {
    const killIdx = you.board.findIndex(m => m.hp <= dmgCard.c.val && m.atk >= 3);
    if (killIdx >= 0) { playCard('foe', dmgCard.i, { kind: 'minion', idx: killIdx }); return; }
    if (you.hp <= dmgCard.c.val + 4 || foe.board.length >= 3) { playCard('foe', dmgCard.i, { kind: 'hero' }); return; }
  }
  if (foe.board.length >= 2 && tryPlay(x => x.c.kind === 'buff')) return;
  if (tryPlay(x => x.c.kind === 'draw' || x.c.kind === 'shield' || x.c.kind === 'heal')) return;
  if (dmgCard && foe.energy >= dmgCard.c.cost + 2) { playCard('foe', dmgCard.i, { kind: 'hero' }); return; }
  // 2) attack with ready minions
  const atkIdx = foe.board.findIndex(m => m.ready && !m.frozen);
  if (atkIdx >= 0) {
    const m = foe.board[atkIdx];
    const guards = you.board.map((x, i) => x.card.kw === 'guard' ? i : -1).filter(i => i >= 0);
    if (guards.length) attack('foe', atkIdx, { kind: 'minion', idx: guards[0] });
    else {
      const trade = you.board.findIndex(x => x.hp <= m.atk && x.atk >= 4);
      if (trade >= 0 && rnd() < 0.7) attack('foe', atkIdx, { kind: 'minion', idx: trade });
      else attack('foe', atkIdx, { kind: 'hero' });
    }
    return;
  }
  // 3) done
  if (!duel.over) startPlayerTurn();
}

// ---------- layout helpers ----------
function handRects() {
  const n = duel.you.hand.length;
  const w = 152, h = 212;
  const spacing = n > 1 ? Math.min(128, 760 / (n - 1)) : 0;
  const startX = 640 - ((n - 1) * spacing) / 2;
  return duel.you.hand.map((card, i) => {
    const cx = startX + i * spacing;
    const lift = (hoverCard === i || duel.selCard === i) ? 34 : 0;
    const rot = (i - (n - 1) / 2) * 0.045;
    return { card, i, x: cx - w / 2, y: 642 - lift + Math.abs(i - (n - 1) / 2) * 7, w, h, rot, cx };
  });
}
let hoverCard = -1;
function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

// ---------- drawing: shared ----------
function drawHeroPanel(who) {
  const side = who === 'you' ? duel.you : duel.foe;
  const p = heroPos(who);
  const hurt = duel.floaters.some(f => Math.abs(f.x - p.x) < 4 && performance.now() - f.born < 350) ? 1 : 0;
  if (who === 'foe') portrait(g, p.x, p.y, 52, duel.rival.hue, SUITS[duel.rival.suit].glyph, hurt);
  else portrait(g, p.x, p.y, 52, SUITS[deckSuit].color, SUITS[deckSuit].glyph, hurt);
  const name = who === 'you' ? 'You · ' + DECKS.find(d => d.suit === deckSuit).name : `${duel.rival.name}, ${duel.rival.title}`;
  if (who === 'you') {
    // compact panel left of the hand so cards never cover your life total
    text(g, name, p.x, p.y - 72, 20, '#fff3d6');
    bar(g, p.x - 92, p.y + 60, 184, 22, side.hp / side.maxhp, side.hp > side.maxhp * 0.3 ? '#57cc6a' : '#e5484d');
    text(g, `♥ ${Math.max(0, side.hp)} / ${side.maxhp}${side.shield ? `   🛡 ${side.shield}` : ''}`, p.x, p.y + 72, 16.5, '#ffffff');
    for (let i = 0; i < side.maxEnergy; i++) {
      g.fillStyle = i < side.energy ? '#57b8ff' : 'rgba(255,255,255,0.18)';
      g.beginPath(); g.arc(p.x - 84 + i * 24, p.y + 102, 9, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(190,227,248,0.8)'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(p.x - 84 + i * 24, p.y + 102, 9, 0, Math.PI * 2); g.stroke();
    }
    text(g, `⚡ ${side.energy}/${side.maxEnergy}`, p.x + 118, p.y + 103, 16, '#bfe3ff', 'left');
    return { x: p.x - 56, y: p.y - 56, w: 112, h: 112 };
  }
  const bx = p.x + 66;
  const by = p.y - 34;
  text(g, name, bx, by, 21, '#fff3d6', 'left');
  bar(g, bx, by + 16, 210, 20, side.hp / side.maxhp, side.hp > side.maxhp * 0.3 ? '#57cc6a' : '#e5484d');
  text(g, `♥ ${Math.max(0, side.hp)} / ${side.maxhp}${side.shield ? `   🛡 ${side.shield}` : ''}`, bx + 105, by + 27, 16, '#ffffff');
  for (let i = 0; i < side.maxEnergy; i++) {
    g.fillStyle = i < side.energy ? '#57b8ff' : 'rgba(255,255,255,0.18)';
    g.beginPath(); g.arc(bx + 12 + i * 24, by + 56, 9, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(190,227,248,0.8)'; g.lineWidth = 1.4;
    g.beginPath(); g.arc(bx + 12 + i * 24, by + 56, 9, 0, Math.PI * 2); g.stroke();
  }
  text(g, `⚡ ${side.energy}/${side.maxEnergy}`, bx + 12 + side.maxEnergy * 24 + 8, by + 57, 16, '#bfe3ff', 'left');
  return { x: p.x - 56, y: p.y - 56, w: 112, h: 112 };
}
function drawMinion(who, m, i, n, t) {
  const p = boardPos(who, i, n);
  const w = 116, h = 162;
  const x = p.x - w / 2, y = p.y - h / 2;
  const ready = who === 'you' && duel.phase === 'player' && m.ready && !m.frozen;
  if (ready) {
    g.save();
    g.shadowColor = '#ffd166'; g.shadowBlur = 16 + Math.sin(t * 0.006) * 7;
    g.strokeStyle = '#ffd166'; g.lineWidth = 3;
    rr(g, x - 3, y - 3, w + 6, h + 6, 14); g.stroke();
    g.restore();
  }
  const shown = { ...m.card, atk: m.atk, hp: m.hp };
  cardFace(g, shown, x, y, w, h, { selected: who === 'you' && duel.selMinion === i, dim: m.frozen });
  if (m.hp < m.maxhp) text(g, String(m.hp), x + w * 0.85, y + h * 0.92, 19, '#ffb3b3');
  if (m.frozen) text(g, '❄', p.x, y + 16, 26, '#bfe9ff');
  if (m.card.kw === 'guard') {
    g.fillStyle = '#8a6d1f'; rr(g, p.x - 34, y + h - 11, 68, 22, 11); g.fill();
    g.strokeStyle = '#ffe9b0'; g.lineWidth = 1.4; rr(g, p.x - 34, y + h - 11, 68, 22, 11); g.stroke();
    text(g, '🛡 GUARD', p.x, y + h, 12.5, '#ffe9b0');
  }
  return { x, y, w, h };
}
function drawFloaters(now) {
  duel.floaters = duel.floaters.filter(f => now - f.born < 1300);
  for (const f of duel.floaters) {
    const k = (now - f.born) / 1300;
    g.globalAlpha = 1 - k * k;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 6;
    text(g, f.s, f.x, f.y - k * 64, f.size, f.color);
    g.restore();
  }
  g.globalAlpha = 1;
}
function drawParticles() {
  duel.particles = duel.particles.filter(p => p.life > 0);
  for (const p of duel.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life -= 0.025;
    g.globalAlpha = Math.max(0, p.life);
    g.fillStyle = p.color;
    g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

// ---------- drawing: screens ----------
function drawTitle(t) {
  backdrop(g, t, petals);
  table(g);
  text(g, '☾', 640, 96, 44, '#ffeec2');
  g.save();
  g.shadowColor = 'rgba(255,183,71,0.65)'; g.shadowBlur = 30;
  text(g, 'MOONPETAL DUEL', 640, 158, 76, '#fff3d6');
  g.restore();
  text(g, 'A lantern-lit card battler in the marigold garden', 640, 206, 23, '#d9ccff', 'center', 400);
  // fan of showcase cards
  const show = ['ember-drake', 'pearl-whale', 'elder-oak', 'star-fox', 'comet-fall'].map(id => byId[id]);
  show.forEach((card, i) => {
    const cx = 640 + (i - 2) * 168;
    const cy = 408 + Math.abs(i - 2) * 16 + Math.sin(t * 0.0016 + i) * 5;
    g.save();
    g.translate(cx, cy); g.rotate((i - 2) * 0.07);
    cardFace(g, card, -82, -116, 164, 232, { lift: true });
    g.restore();
  });
  buttons = [];
  const items = [
    ['⚔  Campaign', 'campaign', true],
    ['🎴  Quick Duel', 'quick', false],
    ['🔥  Endless Streak', 'endless', false],
    ['❀  Card Gallery', 'gallery', false],
    ['?  How to Play', 'help', false],
  ];
  items.forEach(([label, act, primary], i) => {
    const x = 640 - 300 + (i % 3) * 210 - (i >= 3 ? -105 : 0);
    const y = i < 3 ? 600 : 678;
    const r = { x: i < 3 ? 250 + i * 270 : 385 + (i - 3) * 270, y, w: 240, h: 58 };
    button(g, r.x, r.y, r.w, r.h, label, { primary, hover: inRect(hover.x, hover.y, r), size: 21 });
    buttons.push({ ...r, act });
  });
  const prog = save.campaign >= RIVALS.length ? 'Campaign complete — Court Champion!' : `Campaign: rival ${Math.min(save.campaign + 1, RIVALS.length)} of ${RIVALS.length} · ${RIVALS[Math.min(save.campaign, RIVALS.length - 1)].name}`;
  text(g, `${prog}    ·    Wins ${save.wins}/${save.duels}    ·    Trophies ${save.trophies.length}/${TROPHIES.length}`, 640, 782, 19, '#ffe9b0');
  text(g, 'Click a mode, choose a deck, duel.  Space = end turn · 1–8 = play card · M = mute', 640, 820, 17, '#b8aee0', 'center', 400);
  const muteR = { x: 1160, y: 24, w: 96, h: 42 };
  button(g, muteR.x, muteR.y, muteR.w, muteR.h, isMuted() ? '🔇 Off' : '🔊 On', { hover: inRect(hover.x, hover.y, muteR), size: 17 });
  buttons.push({ ...muteR, act: 'mute' });
}

function drawDecks(t) {
  backdrop(g, t, petals);
  table(g);
  const modeName = mode === 'campaign' ? `Campaign — vs ${RIVALS[Math.min(save.campaign, RIVALS.length - 1)].name}` : mode === 'endless' ? `Endless Streak · current streak ${streak}` : 'Quick Duel';
  text(g, 'Choose your deck', 640, 104, 52, '#fff3d6');
  text(g, modeName, 640, 148, 22, '#d9ccff', 'center', 400);
  buttons = [];
  DECKS.forEach((deck, i) => {
    const cx = 300 + i * 340;
    const finisher = byId[deck.cards[3]];
    const r = { x: cx - 150, y: 196, w: 300, h: 520 };
    const hov = inRect(hover.x, hover.y, r);
    g.fillStyle = hov ? 'rgba(60,44,102,0.92)' : 'rgba(36,26,77,0.88)';
    rr(g, r.x, r.y, r.w, r.h, 20); g.fill();
    g.strokeStyle = SUITS[deck.suit].color; g.lineWidth = hov ? 4 : 2.4;
    rr(g, r.x, r.y, r.w, r.h, 20); g.stroke();
    text(g, `${SUITS[deck.suit].glyph} ${deck.name}`, cx, r.y + 42, 30, SUITS[deck.suit].soft);
    cardFace(g, finisher, cx - 82, r.y + 72, 164, 232, { lift: true });
    wrap(g, deck.blurb, cx, r.y + 348, 258, 18, '#e8defc', 24);
    text(g, '24 cards · click to duel', cx, r.y + 478, 17, '#ffe9b0');
    buttons.push({ ...r, act: 'deck:' + deck.suit });
  });
  const back = { x: 540, y: 762, w: 200, h: 52 };
  button(g, back.x, back.y, back.w, back.h, '← Back', { hover: inRect(hover.x, hover.y, back) });
  buttons.push({ ...back, act: 'title' });
}

function drawPlay(t) {
  backdrop(g, t, petals);
  g.save();
  if (shake > 0.2) { g.translate((rnd() - 0.5) * shake, (rnd() - 0.5) * shake); shake *= 0.86; }
  table(g);
  buttons = [];
  // foe hand backs + deck piles
  duel.foe.hand.forEach((_, i) => {
    cardBack(g, 56 + i * 46, 26 + Math.abs(i - 2) * 4, 62, 88, duel.rival.hue);
  });
  text(g, `Rival hand ${duel.foe.hand.length}`, 56 + duel.foe.hand.length * 23, 132, 15, '#cfc4f5');
  cardBack(g, 1146, 34, 76, 108, duel.rival.hue);
  text(g, `Deck ${duel.foe.deck.length}`, 1184, 158, 16, '#cfc4f5');
  cardBack(g, 1146, 560, 76, 108, SUITS[deckSuit].color);
  text(g, `Deck ${duel.you.deck.length}`, 1184, 684, 16, '#cfc4f5');

  const foeHeroR = drawHeroPanel('foe');
  drawHeroPanel('you');
  g.fillStyle = 'rgba(18,14,42,0.78)';
  rr(g, 1022, 176, 232, 34, 17); g.fill();
  g.strokeStyle = 'rgba(255,209,102,0.55)'; g.lineWidth = 1.6;
  rr(g, 1022, 176, 232, 34, 17); g.stroke();
  text(g, `Turn ${duel.turn} · ${mode === 'campaign' ? 'Campaign' : mode === 'endless' ? `Endless · streak ${streak}` : 'Quick Duel'}`, 1138, 194, 16.5, '#fff3d6');

  // boards
  const foeRects = duel.foe.board.map((m, i) => drawMinion('foe', m, i, duel.foe.board.length, t));
  const youRects = duel.you.board.map((m, i) => drawMinion('you', m, i, duel.you.board.length, t));
  if (!duel.foe.board.length) text(g, '— rival board empty —', 640, 272, 18, 'rgba(255,255,255,0.4)', 'center', 400);
  if (!duel.you.board.length) text(g, '— play a minion from your hand —', 640, 502, 18, 'rgba(255,255,255,0.45)', 'center', 400);

  // targeting highlights
  const targeting = duel.selCard >= 0 || duel.selMinion >= 0;
  if (targeting && duel.phase === 'player') {
    const pulse = 3 + Math.sin(t * 0.01) * 1.6;
    g.strokeStyle = '#ff5d5d'; g.lineWidth = pulse;
    const guards = duel.foe.board.some(m => m.card.kw === 'guard');
    if (!(duel.selMinion >= 0 && guards)) { rr(g, foeHeroR.x - 6, foeHeroR.y - 6, foeHeroR.w + 12, foeHeroR.h + 12, 60); g.stroke(); }
    foeRects.forEach((r, i) => {
      if (duel.selMinion >= 0 && guards && duel.foe.board[i].card.kw !== 'guard') return;
      rr(g, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 14); g.stroke();
    });
    text(g, duel.selCard >= 0 ? 'Choose a target — rival or a rival minion (Esc to cancel)' : 'Choose who to attack (Esc to cancel)', 640, 612, 20, '#ffd9d9');
  }

  // log panel
  g.fillStyle = 'rgba(18,14,42,0.72)';
  rr(g, 24, 300, 300, 150, 14); g.fill();
  g.strokeStyle = 'rgba(201,167,255,0.4)'; g.lineWidth = 1.6;
  rr(g, 24, 300, 300, 150, 14); g.stroke();
  text(g, 'Duel log', 44, 322, 16, '#ffe9b0', 'left');
  duel.log.slice(-5).forEach((s, i) => {
    g.font = '400 14.5px Georgia, serif';
    let line = s;
    while (g.measureText(line).width > 262 && line.length > 4) line = line.slice(0, -2);
    text(g, line, 44, 348 + i * 21, 14.5, '#e8defc', 'left', 400);
  });

  // hand
  const rects = handRects();
  hoverCard = -1;
  for (let i = rects.length - 1; i >= 0; i--) {
    if (inRect(hover.x, hover.y, rects[i])) { hoverCard = i; break; }
  }
  rects.forEach(r => {
    const playable = duel.phase === 'player' && r.card.cost <= duel.you.energy && (r.card.kind !== 'minion' || duel.you.board.length < 5);
    g.save();
    g.translate(r.cx, r.y + r.h / 2); g.rotate(r.rot);
    cardFace(g, r.card, -r.w / 2, -r.h / 2, r.w, r.h, {
      playable, selected: duel.selCard === r.i, dim: !playable && duel.phase === 'player', lift: hoverCard === r.i,
    });
    g.restore();
    text(g, String(r.i + 1), r.cx, r.y + r.h + 4, 14, 'rgba(255,255,255,0.55)');
  });

  // end turn / concede
  const endR = { x: 1046, y: 724, w: 196, h: 60 };
  button(g, endR.x, endR.y, endR.w, endR.h, duel.phase === 'player' ? 'End Turn ⏭' : 'Rival thinking…', {
    primary: duel.phase === 'player', disabled: duel.phase !== 'player', hover: inRect(hover.x, hover.y, endR), size: 22,
  });
  buttons.push({ ...endR, act: 'end-turn' });
  const quitR = { x: 1072, y: 800, w: 144, h: 44 };
  button(g, quitR.x, quitR.y, quitR.w, quitR.h, 'Concede', { hover: inRect(hover.x, hover.y, quitR), size: 17 });
  buttons.push({ ...quitR, act: 'concede' });

  drawParticles();
  drawFloaters(performance.now());
  g.restore();

  // banner
  if (bannerText && performance.now() < bannerUntil) {
    const k = Math.min(1, (bannerUntil - performance.now()) / 400);
    g.globalAlpha = k;
    g.fillStyle = 'rgba(18,14,42,0.82)';
    const w = Math.max(360, bannerText.length * 17);
    rr(g, 640 - w / 2, 356, w, 54, 27); g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 2;
    rr(g, 640 - w / 2, 356, w, 54, 27); g.stroke();
    text(g, bannerText, 640, 384, 26, '#fff3d6');
    g.globalAlpha = 1;
  }
  // store hit rects for click handling
  duel._foeRects = foeRects; duel._youRects = youRects; duel._foeHeroR = foeHeroR; duel._handRects = rects;
}

function drawEnd(t) {
  backdrop(g, t, petals);
  table(g);
  const won = duel.won;
  text(g, won ? '🌼' : '🌧', 640, 150, 64, '#ffeec2');
  g.save();
  g.shadowColor = won ? 'rgba(255,183,71,0.8)' : 'rgba(120,140,255,0.6)'; g.shadowBlur = 28;
  text(g, won ? 'VICTORY' : 'DEFEAT', 640, 232, 84, won ? '#ffd166' : '#aebfff');
  g.restore();
  text(g, won ? `${duel.rival.name} bows beneath the marigolds.` : `${duel.rival.name} keeps the garden… this time.`, 640, 292, 24, '#e8defc', 'center', 400);
  portrait(g, 640, 410, 74, duel.rival.hue, SUITS[duel.rival.suit].glyph, won ? 1 : 0);
  const secs = Math.round((performance.now() - duel.startedAt) / 1000);
  const lines = [
    `Turns ${duel.turn}   ·   Cards played ${duel.stats.played}   ·   Minions slain ${duel.stats.slain}`,
    `Damage dealt ${duel.stats.dealt}   ·   Your life ${Math.max(0, duel.you.hp)}/${duel.you.maxhp}   ·   Time ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`,
    `Wins ${save.wins}/${save.duels}   ·   Trophies ${save.trophies.length}/${TROPHIES.length}${mode === 'endless' ? `   ·   Streak ${streak}` : ''}`,
  ];
  lines.forEach((s, i) => text(g, s, 640, 536 + i * 34, 21, '#fff3d6'));
  buttons = [];
  const opts = [];
  if (won && mode === 'campaign' && save.campaign < RIVALS.length) opts.push(['⚔ Next Rival', 'next', true]);
  opts.push([won && mode === 'endless' ? '🔥 Next Streak Duel' : '↻ Rematch', 'rematch', !opts.length]);
  opts.push(['⌂ Title', 'title', false]);
  opts.forEach(([label, act, primary], i) => {
    const r = { x: 640 - (opts.length * 270 - 30) / 2 + i * 270, y: 668, w: 240, h: 58 };
    button(g, r.x, r.y, r.w, r.h, label, { primary, hover: inRect(hover.x, hover.y, r), size: 21 });
    buttons.push({ ...r, act });
  });
}

function drawGallery(t) {
  backdrop(g, t, petals);
  text(g, '❀ Card Gallery', 640, 56, 44, '#fff3d6');
  text(g, 'Thirty original cards across Ember, Tide, Thorn and Moon', 640, 96, 19, '#d9ccff', 'center', 400);
  const cols = 8, w = 132, h = 184, gapX = 146, gapY = 196;
  const startX = 640 - ((cols - 1) * gapX) / 2;
  CARDS.forEach((card, i) => {
    const cx = startX + (i % cols) * gapX;
    const cy = 216 + Math.floor(i / cols) * gapY;
    if (cy > 820) return;
    cardFace(g, card, cx - w / 2, cy - h / 2, w, h, {});
  });
  buttons = [];
  const back = { x: 1096, y: 806, w: 160, h: 52 };
  button(g, back.x, back.y, back.w, back.h, '← Back', { hover: inRect(hover.x, hover.y, back) });
  buttons.push({ ...back, act: 'title' });
}

function drawHelp(t) {
  backdrop(g, t, petals);
  table(g);
  text(g, 'How to Play', 640, 110, 52, '#fff3d6');
  const lines = [
    '🎯  Reduce the rival from their life total to zero before they do the same to you.',
    '⚡  Energy refills each turn and grows by 1 (max 8). Cards cost the blue gem number.',
    '🎴  Click a glowing card in your hand to play it. Damage spells then ask for a target.',
    '⚔  Minions cannot attack the turn they are played — unless they are Swift.',
    '🛡  Guard minions must be attacked first. Shield absorbs damage before life.',
    '❄  Freeze stops enemy minions attacking for a turn. Fatigue punishes an empty deck.',
    '⌨  Keys: 1–8 play a card · Space ends the turn · Esc cancels · M mutes.',
    '🌼  Campaign: six rivals, each stronger. Endless: how long can your streak bloom?',
  ];
  g.fillStyle = 'rgba(18,14,42,0.85)';
  rr(g, 240, 160, 800, 470, 20); g.fill();
  g.strokeStyle = 'rgba(201,167,255,0.55)'; g.lineWidth = 2;
  rr(g, 240, 160, 800, 470, 20); g.stroke();
  lines.forEach((s, i) => text(g, s, 640, 212 + i * 54, 20.5, '#f3eaff', 'center', 400));
  // trophies strip
  text(g, 'Trophies', 640, 676, 24, '#ffe9b0');
  TROPHIES.forEach((tr, i) => {
    const x = 170 + i * 134;
    const got = save.trophies.includes(tr.id);
    text(g, got ? '🏆' : '☆', x, 716, 30, got ? '#ffd166' : '#6b6390');
    wrap(g, tr.name, x, 748, 126, 13.5, got ? '#fff3d6' : '#8d84b5', 16);
  });
  buttons = [];
  const back = { x: 540, y: 806, w: 200, h: 52 };
  button(g, back.x, back.y, back.w, back.h, '← Back', { hover: inRect(hover.x, hover.y, back) });
  buttons.push({ ...back, act: 'title' });
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointermove', e => { hover = canvasPos(e); });
canvas.addEventListener('pointerdown', e => {
  const p = canvasPos(e);
  hover = p;
  handleClick(p.x, p.y);
});
function handleClick(x, y) {
  const btn = [...buttons].reverse().find(b => inRect(x, y, b));
  if (screen !== 'play') {
    if (!btn) return;
    sfx.click();
    const act = btn.act;
    if (act === 'mute') { setMuted(!isMuted()); return; }
    if (act === 'title') { screen = 'title'; return; }
    if (act === 'gallery') { screen = 'gallery'; award('collector'); return; }
    if (act === 'help') { screen = 'help'; return; }
    if (['campaign', 'quick', 'endless'].includes(act)) { mode = act; if (act === 'endless') streak = 0; screen = 'decks'; return; }
    if (act.startsWith('deck:')) { deckSuit = act.slice(5); startDuel(); return; }
    if (act === 'rematch' || act === 'next') { startDuel(); return; }
    return;
  }
  // play screen
  if (btn?.act === 'end-turn') { endPlayerTurn(); return; }
  if (btn?.act === 'concede') {
    duel.you.hp = 0; duel.over = false; checkEnd(); screen = 'end'; return;
  }
  if (duel.phase !== 'player' || duel.over) return;
  // targeting a card spell
  if (duel.selCard >= 0) {
    const card = duel.you.hand[duel.selCard];
    const mi = duel._foeRects.findIndex(r => inRect(x, y, r));
    if (mi >= 0) { playCard('you', duel.selCard, { kind: 'minion', idx: mi }); return; }
    if (inRect(x, y, duel._foeHeroR)) { playCard('you', duel.selCard, { kind: 'hero' }); return; }
    duel.selCard = -1;
    if (!card) return;
  }
  // attacking with selected minion
  if (duel.selMinion >= 0) {
    const mi = duel._foeRects.findIndex(r => inRect(x, y, r));
    if (mi >= 0) { attack('you', duel.selMinion, { kind: 'minion', idx: mi }); return; }
    if (inRect(x, y, duel._foeHeroR)) { attack('you', duel.selMinion, { kind: 'hero' }); return; }
    duel.selMinion = -1;
  }
  // select own ready minion
  const own = duel._youRects.findIndex(r => inRect(x, y, r));
  if (own >= 0) {
    const m = duel.you.board[own];
    if (m.ready && !m.frozen) { duel.selMinion = own; sfx.click(); banner(`${m.card.name} ready — choose a target`, 1400); }
    else { banner(m.frozen ? 'Frozen — it cannot attack this turn' : 'It cannot attack yet (summoning sickness)', 1500); sfx.error(); }
    return;
  }
  // play / select hand card (topmost last drawn wins: search reverse)
  const rects = duel._handRects;
  for (let i = rects.length - 1; i >= 0; i--) {
    if (!inRect(x, y, rects[i])) continue;
    const card = duel.you.hand[i];
    if (card.cost > duel.you.energy) { banner(`Need ${card.cost} energy — you have ${duel.you.energy}`); sfx.error(); return; }
    if (card.kind === 'minion' && duel.you.board.length >= 5) { banner('Your board is full (5)'); sfx.error(); return; }
    if (card.kind === 'dmg' || card.kind === 'drain') {
      duel.selCard = i; duel.selMinion = -1; sfx.click();
      banner(`${card.name}: choose a target`, 1600);
    } else playCard('you', i, null);
    return;
  }
}
window.addEventListener('keydown', e => {
  if (e.key === 'm' || e.key === 'M') { setMuted(!isMuted()); banner(isMuted() ? 'Sound off' : 'Sound on', 900); return; }
  if (screen === 'play' && duel) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endPlayerTurn(); }
    if (e.key === 'Escape') { duel.selCard = -1; duel.selMinion = -1; }
    const n = Number(e.key);
    if (n >= 1 && n <= duel.you.hand.length && duel.phase === 'player') {
      const r = duel._handRects?.[n - 1];
      if (r) handleClick(r.cx, r.y + r.h / 2);
    }
  } else if (e.key === 'Escape') screen = 'title';
});

// ---------- screenshot staging ----------
function stageShot(kind) {
  if (kind === 'start') { screen = 'title'; return; }
  if (kind === 'gallery') { screen = 'gallery'; return; }
  deckSuit = 'ember'; mode = 'campaign';
  startDuel();
  const you = duel.you, foe = duel.foe;
  you.board = ['kiln-golem', 'ash-hound', 'moon-moth'].map(id => { const m = makeMinion(byId[id]); m.ready = true; return m; });
  foe.board = ['reef-knight', 'storm-serpent'].map(id => { const m = makeMinion(byId[id]); m.ready = true; return m; });
  you.hand = ['flame-lance', 'ember-drake', 'kindle', 'petal-veil', 'spark-shot'].map(id => byId[id]);
  foe.hand = foe.hand.slice(0, 4);
  you.hp = 24; you.shield = 4; you.energy = 5; you.maxEnergy = 6;
  foe.hp = 19; foe.shield = 0; foe.energy = 2; foe.maxEnergy = 6;
  duel.turn = 6;
  duel.log = ['Duel vs Pippa, the Lantern Keeper.', 'You play Kiln Golem.', 'Storm Serpent attacks Kiln Golem.', 'You play Ash Hound.', 'Your turn — energy 5/6.'];
  bannerText = ''; bannerUntil = 0;
  if (kind === 'deep') {
    you.board.push(makeMinion(byId['star-fox']));
    foe.board.push(makeMinion(byId['pearl-whale']));
    foe.hp = 9; you.hp = 13;
    duel.selMinion = 1;
    duel.turn = 9;
    banner('Ash Hound ready — choose a target', 99999);
  }
  if (kind === 'end') {
    duel.stats = { dealt: 24, played: 9, slain: 3 };
    duel.startedAt = performance.now() - 214000;
    foe.hp = 0; duel.over = false; checkEnd(); screen = 'end';
  }
  screen = kind === 'end' ? 'end' : 'play';
}

// ---------- main loop ----------
function frame(t) {
  for (const p of petals) {
    p.x += p.vx; p.y += p.vy; p.rot += 0.008;
    if (p.y > H + 16) { p.y = -16; p.x = rnd() * W; }
    if (p.x < -16) p.x = W + 16;
  }
  if (screen === 'title') drawTitle(t);
  else if (screen === 'decks') drawDecks(t);
  else if (screen === 'play') { aiTick(t); drawPlay(t); }
  else if (screen === 'end') drawEnd(t);
  else if (screen === 'gallery') drawGallery(t);
  else if (screen === 'help') drawHelp(t);
  requestAnimationFrame(frame);
}
if (shot) stageShot(shot);
requestAnimationFrame(frame);
