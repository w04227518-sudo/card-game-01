// Moonpetal Duel — card pool, decks and rivals. All names and art are original.
export const SUITS = {
  ember: { name: 'Ember', glyph: '♠', color: '#ff7a4d', deep: '#7a2413', soft: '#ffd9c4' },
  tide:  { name: 'Tide',  glyph: '♥', color: '#4dc3ff', deep: '#123d63', soft: '#cfeeff' },
  thorn: { name: 'Thorn', glyph: '♣', color: '#7ee08a', deep: '#174d27', soft: '#d8f7dc' },
  moon:  { name: 'Moon',  glyph: '♦', color: '#c9a7ff', deep: '#3c2566', soft: '#eadfff' },
};

// kind: minion | dmg (targeted) | aoe | heal | shield | draw | buff | freeze | drain
// kw: guard = enemies must attack it first; swift = may attack the turn it is played.
export const CARDS = [
  // Ember — aggression and burn
  { id:'cinder-imp',   suit:'ember', name:'Cinder Imp',    cost:1, kind:'minion', atk:2, hp:1, glyph:'♠', text:'A spark with opinions.' },
  { id:'ash-hound',    suit:'ember', name:'Ash Hound',     cost:2, kind:'minion', atk:3, hp:2, glyph:'♠', kw:'swift', text:'Swift. It arrives already running.' },
  { id:'kiln-golem',   suit:'ember', name:'Kiln Golem',    cost:4, kind:'minion', atk:4, hp:5, glyph:'♠', kw:'guard', text:'Guard. Warm to the touch, briefly.' },
  { id:'ember-drake',  suit:'ember', name:'Ember Drake',   cost:6, kind:'minion', atk:7, hp:6, glyph:'♠', kw:'swift', text:'Swift. The sky, briefly, is on fire.' },
  { id:'spark-shot',   suit:'ember', name:'Spark Shot',    cost:1, kind:'dmg', val:2, glyph:'✦', text:'Deal 2 damage.' },
  { id:'flame-lance',  suit:'ember', name:'Flame Lance',   cost:3, kind:'dmg', val:5, glyph:'✦', text:'Deal 5 damage.' },
  { id:'wildfire',     suit:'ember', name:'Wildfire',      cost:5, kind:'aoe', val:3, glyph:'✦', text:'Deal 3 damage to all enemy minions.' },
  { id:'kindle',       suit:'ember', name:'Kindle',        cost:2, kind:'buff', val:2, glyph:'✦', text:'Give your minions +2 attack.' },
  // Tide — control, healing, card flow
  { id:'tide-sprite',  suit:'tide', name:'Tide Sprite',    cost:1, kind:'minion', atk:1, hp:3, glyph:'♥', text:'It hums in a key only shells know.' },
  { id:'reef-knight',  suit:'tide', name:'Reef Knight',    cost:3, kind:'minion', atk:3, hp:4, glyph:'♥', kw:'guard', text:'Guard. Coral plate, salt-polished.' },
  { id:'storm-serpent',suit:'tide', name:'Storm Serpent',  cost:5, kind:'minion', atk:6, hp:5, glyph:'♥', text:'Thunder follows it like a pet.' },
  { id:'pearl-whale',  suit:'tide', name:'Pearl Whale',    cost:7, kind:'minion', atk:8, hp:9, glyph:'♥', kw:'guard', text:'Guard. A slow moon with fins.' },
  { id:'riptide',      suit:'tide', name:'Riptide',        cost:2, kind:'dmg', val:3, glyph:'≈', text:'Deal 3 damage.' },
  { id:'healing-rain', suit:'tide', name:'Healing Rain',   cost:2, kind:'heal', val:6, glyph:'≈', text:'Restore 6 life.' },
  { id:'deep-current', suit:'tide', name:'Deep Current',   cost:3, kind:'draw', val:2, glyph:'≈', text:'Draw 2 cards.' },
  { id:'frost-tide',   suit:'tide', name:'Frost Tide',     cost:4, kind:'freeze', val:2, glyph:'≈', text:'Freeze enemy minions and deal 2 to the rival.' },
  // Thorn — sturdy bodies, shields, growth
  { id:'briar-cub',    suit:'thorn', name:'Briar Cub',     cost:1, kind:'minion', atk:1, hp:2, glyph:'♣', kw:'guard', text:'Guard. Small, brave, prickly.' },
  { id:'mossback',     suit:'thorn', name:'Mossback',      cost:3, kind:'minion', atk:2, hp:6, glyph:'♣', kw:'guard', text:'Guard. A hill that decided to walk.' },
  { id:'thorn-stag',   suit:'thorn', name:'Thorn Stag',    cost:4, kind:'minion', atk:5, hp:4, glyph:'♣', text:'Its antlers bloom before battle.' },
  { id:'elder-oak',    suit:'thorn', name:'Elder Oak',     cost:6, kind:'minion', atk:5, hp:10, glyph:'♣', kw:'guard', text:'Guard. Older than the table itself.' },
  { id:'vine-lash',    suit:'thorn', name:'Vine Lash',     cost:2, kind:'dmg', val:3, glyph:'❀', text:'Deal 3 damage.' },
  { id:'bark-ward',    suit:'thorn', name:'Bark Ward',     cost:2, kind:'shield', val:6, glyph:'❀', text:'Gain 6 shield.' },
  { id:'bloom',        suit:'thorn', name:'Bloom',         cost:3, kind:'heal', val:4, glyph:'❀', text:'Restore 4 life and draw a card.' },
  { id:'overgrowth',   suit:'thorn', name:'Overgrowth',    cost:4, kind:'buff', val:2, glyph:'❀', text:'Give your minions +2 attack.' },
  // Moon — shared tricks every deck may splash
  { id:'moon-moth',    suit:'moon', name:'Moon Moth',      cost:2, kind:'minion', atk:2, hp:3, glyph:'♦', kw:'swift', text:'Swift. It navigates by lanterns.' },
  { id:'star-fox',     suit:'moon', name:'Star Fox',       cost:4, kind:'minion', atk:5, hp:3, glyph:'♦', kw:'swift', text:'Swift. Nine tails, all of them smug.' },
  { id:'lunar-drain',  suit:'moon', name:'Lunar Drain',    cost:3, kind:'drain', val:3, glyph:'☾', text:'Deal 3 damage. Restore 3 life.' },
  { id:'petal-veil',   suit:'moon', name:'Petal Veil',     cost:1, kind:'shield', val:4, glyph:'☾', text:'Gain 4 shield.' },
  { id:'night-market', suit:'moon', name:'Night Market',   cost:2, kind:'draw', val:2, glyph:'☾', text:'Draw 2 cards. No refunds.' },
  { id:'comet-fall',   suit:'moon', name:'Comet Fall',     cost:6, kind:'dmg', val:8, glyph:'☾', text:'Deal 8 damage.' },
];

export const byId = Object.fromEntries(CARDS.map(c => [c.id, c]));

function deckOf(suit) {
  const own = CARDS.filter(c => c.suit === suit).map(c => c.id);
  const moon = CARDS.filter(c => c.suit === 'moon').map(c => c.id);
  // 24 cards: two copies of the suit's eight, one copy of six moon tricks, two extra finishers.
  const list = [...own, ...own, ...moon, own[3], own[5]];
  return list.slice(0, 24);
}

export const DECKS = [
  { suit: 'ember', name: 'Ember Rush',   blurb: 'Fast minions and direct burn. End it before the petals fall.', cards: deckOf('ember') },
  { suit: 'tide',  name: 'Tide Control', blurb: 'Healing, freeze and card flow. Outlast, then drown them.',   cards: deckOf('tide') },
  { suit: 'thorn', name: 'Thorn Wall',   blurb: 'Guard minions and shields. Grow a forest they cannot pass.', cards: deckOf('thorn') },
];

export const RIVALS = [
  { name: 'Pippa',   title: 'the Lantern Keeper', suit: 'moon',  hp: 24, power: 0, hue: '#c9a7ff', line: 'Mind the lanterns, dear. They mind you back.' },
  { name: 'Bram',    title: 'the Ash Cartographer', suit: 'ember', hp: 28, power: 1, hue: '#ff7a4d', line: 'I mapped every fire. Yours is next.' },
  { name: 'Sella',   title: 'the Tide Accountant', suit: 'tide', hp: 32, power: 2, hue: '#4dc3ff', line: 'Every wave is a debt. I collect.' },
  { name: 'Old Fen', title: 'the Root Speaker', suit: 'thorn', hp: 36, power: 3, hue: '#7ee08a', line: 'The roots remember your name, little duelist.' },
  { name: 'Vesper',  title: 'the Comet Thief', suit: 'moon', hp: 40, power: 4, hue: '#ffd166', line: 'I stole a comet once. Your crown is smaller.' },
  { name: 'The Marigold Court', title: 'final arbiters', suit: 'ember', hp: 46, power: 5, hue: '#ff5d8f', line: 'The court is in session. Petals will fall.' },
];

export const TROPHIES = [
  { id: 'first-win',  name: 'First Petal',    text: 'Win your first duel.' },
  { id: 'campaign-3', name: 'Halfway Bloom',  text: 'Defeat three campaign rivals.' },
  { id: 'campaign-6', name: 'Court Champion', text: 'Defeat the Marigold Court.' },
  { id: 'streak-3',   name: 'Hot Streak',     text: 'Win three Endless duels in a row.' },
  { id: 'big-hit',    name: 'Comet Strike',   text: 'Deal 8 or more damage in one blow.' },
  { id: 'untouched',  name: 'Untouched',      text: 'Win a duel at full life.' },
  { id: 'collector',  name: 'Full Garden',    text: 'Open the card gallery.' },
  { id: 'veteran',    name: 'Veteran',        text: 'Play ten duels.' },
];
