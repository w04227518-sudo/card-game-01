// Canvas drawing for Moonpetal Duel: table, cards, portraits, effects.
import { SUITS } from './cards.js';

export const W = 1280, H = 896;

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function text(g, s, x, y, size, color, align = 'center', weight = 700, font = 'Georgia, serif') {
  g.fillStyle = color;
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}

export function wrap(g, s, x, y, maxW, size, color, lh = size * 1.25) {
  g.font = `400 ${size}px Georgia, serif`;
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(g, l, x, y + i * lh, size, color, 'center', 400));
  return lines.length;
}

// Night-garden backdrop: gradient sky, moon, distant arches, drifting petals.
export function backdrop(g, t, petals) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#171233');
  grad.addColorStop(0.45, '#241a4d');
  grad.addColorStop(1, '#120e2a');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // stars
  g.fillStyle = 'rgba(255,244,214,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % 380;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.001 + i));
    g.globalAlpha = tw * 0.8;
    g.fillRect(x, y, 2, 2);
  }
  g.globalAlpha = 1;
  // moon
  const mx = 1090, my = 118;
  const halo = g.createRadialGradient(mx, my, 10, mx, my, 150);
  halo.addColorStop(0, 'rgba(255,236,190,0.55)');
  halo.addColorStop(1, 'rgba(255,236,190,0)');
  g.fillStyle = halo;
  g.fillRect(mx - 160, my - 160, 320, 320);
  g.fillStyle = '#ffeec2';
  g.beginPath(); g.arc(mx, my, 52, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#241a4d';
  g.beginPath(); g.arc(mx - 26, my - 12, 46, 0, Math.PI * 2); g.fill();
  // garden arches
  g.strokeStyle = 'rgba(201,167,255,0.20)';
  g.lineWidth = 10;
  for (const cx of [180, 640, 1100]) {
    g.beginPath(); g.arc(cx, 560, 300, Math.PI, 0); g.stroke();
  }
  g.strokeStyle = 'rgba(255,209,102,0.14)';
  g.lineWidth = 4;
  for (const cx of [180, 640, 1100]) {
    g.beginPath(); g.arc(cx, 560, 268, Math.PI, 0); g.stroke();
  }
  // lanterns
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 185, y = 96 + Math.sin(t * 0.0012 + i * 1.7) * 8;
    g.strokeStyle = 'rgba(255,220,160,0.35)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 16); g.stroke();
    const lg = g.createRadialGradient(x, y, 2, x, y, 42);
    lg.addColorStop(0, 'rgba(255,196,96,0.85)');
    lg.addColorStop(1, 'rgba(255,196,96,0)');
    g.fillStyle = lg; g.fillRect(x - 44, y - 44, 88, 88);
    g.fillStyle = '#ffb85c';
    rr(g, x - 11, y - 16, 22, 32, 9); g.fill();
    g.fillStyle = '#7a4a16';
    g.fillRect(x - 13, y - 19, 26, 5); g.fillRect(x - 13, y + 14, 26, 5);
  }
  // petals
  for (const p of petals) {
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = p.color;
    g.globalAlpha = p.alpha;
    g.beginPath();
    g.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}

// The duelling table: felt ellipse with gold inlay.
export function table(g) {
  const grad = g.createRadialGradient(640, 448, 80, 640, 448, 620);
  grad.addColorStop(0, '#2e5d4b');
  grad.addColorStop(0.7, '#1f4436');
  grad.addColorStop(1, '#143026');
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(640, 448, 600, 330, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#c9a44d'; g.lineWidth = 5;
  g.beginPath(); g.ellipse(640, 448, 600, 330, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,220,150,0.35)'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(640, 448, 566, 302, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(640, 448, 210, 108, 0, 0, Math.PI * 2); g.stroke();
  // centre marigold
  g.save(); g.translate(640, 448);
  for (let i = 0; i < 12; i++) {
    g.rotate(Math.PI / 6);
    g.fillStyle = 'rgba(255,183,71,0.5)';
    g.beginPath(); g.ellipse(0, -52, 17, 42, 0, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = 'rgba(255,140,66,0.75)';
  g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill();
  g.restore();
}

// Stylised portrait medallion for a hero/rival.
export function portrait(g, x, y, r, hue, glyph, hurt = 0) {
  const grad = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.2, x, y, r);
  grad.addColorStop(0, '#3a2c66');
  grad.addColorStop(1, '#1b1440');
  g.fillStyle = grad;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = hue; g.lineWidth = 4;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  g.save();
  g.beginPath(); g.arc(x, y, r - 3, 0, Math.PI * 2); g.clip();
  // hood / cloak silhouette
  g.fillStyle = hue;
  g.globalAlpha = 0.9;
  g.beginPath();
  g.moveTo(x - r * 0.72, y + r);
  g.quadraticCurveTo(x - r * 0.66, y - r * 0.1, x - r * 0.34, y - r * 0.55);
  g.quadraticCurveTo(x, y - r * 0.95, x + r * 0.34, y - r * 0.55);
  g.quadraticCurveTo(x + r * 0.66, y - r * 0.1, x + r * 0.72, y + r);
  g.closePath(); g.fill();
  g.globalAlpha = 1;
  // face
  g.fillStyle = '#f6dcc0';
  g.beginPath(); g.ellipse(x, y - r * 0.28, r * 0.30, r * 0.36, 0, 0, Math.PI * 2); g.fill();
  // eyes
  g.fillStyle = '#241a3d';
  const blink = hurt > 0 ? 1 : 3.2;
  g.beginPath(); g.ellipse(x - r * 0.12, y - r * 0.30, 3.4, blink, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(x + r * 0.12, y - r * 0.30, 3.4, blink, 0, 0, Math.PI * 2); g.fill();
  // mouth
  g.strokeStyle = '#8a5a3b'; g.lineWidth = 2.4;
  g.beginPath();
  if (hurt > 0) g.arc(x, y - r * 0.02, r * 0.10, Math.PI * 1.15, Math.PI * 1.85);
  else g.arc(x, y - r * 0.16, r * 0.11, Math.PI * 0.15, Math.PI * 0.85);
  g.stroke();
  // suit glyph on cloak
  text(g, glyph, x, y + r * 0.52, r * 0.62, 'rgba(255,255,255,0.92)');
  g.restore();
}

function cardArt(g, card, x, y, w, h) {
  const suit = SUITS[card.suit];
  const grad = g.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suit.deep);
  grad.addColorStop(1, '#171233');
  g.fillStyle = grad;
  rr(g, x, y, w, h, 8); g.fill();
  // scene: moon + hills + big glyph creature silhouette
  g.save();
  rr(g, x, y, w, h, 8); g.clip();
  g.fillStyle = 'rgba(255,238,194,0.9)';
  g.beginPath(); g.arc(x + w * 0.78, y + h * 0.24, w * 0.13, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.beginPath();
  g.moveTo(x, y + h);
  g.quadraticCurveTo(x + w * 0.3, y + h * 0.55, x + w * 0.55, y + h * 0.8);
  g.quadraticCurveTo(x + w * 0.8, y + h * 0.6, x + w, y + h * 0.85);
  g.lineTo(x + w, y + h); g.closePath(); g.fill();
  g.shadowColor = suit.color; g.shadowBlur = 18;
  text(g, card.glyph, x + w / 2, y + h * 0.52, h * 0.62, suit.soft);
  g.shadowBlur = 0;
  // sparkles
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const sx = x + ((i * 37) % Math.max(10, w - 8)) + 4;
    const sy = y + ((i * 23) % Math.max(10, h * 0.5)) + 4;
    g.fillRect(sx, sy, 2.4, 2.4);
  }
  g.restore();
}

// Full card face. (x,y) is top-left, w/h size. opts: playable, selected, dim
export function cardFace(g, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  g.save();
  if (opts.lift) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 22; g.shadowOffsetY = 10; }
  const body = g.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fff8ea');
  body.addColorStop(1, '#f3e3c2');
  g.fillStyle = body;
  rr(g, x, y, w, h, 12); g.fill();
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = opts.selected ? '#ffd166' : suit.deep;
  g.lineWidth = opts.selected ? 5 : 3;
  rr(g, x, y, w, h, 12); g.stroke();
  // header band
  g.fillStyle = suit.color;
  rr(g, x + 4, y + 4, w - 8, h * 0.16, 8); g.fill();
  const nameSize = Math.max(10.5, w * 0.094);
  text(g, card.name, x + w / 2 + w * 0.085, y + h * 0.085, nameSize, '#241a3d');
  // cost gem
  g.fillStyle = '#2b6cb0';
  g.beginPath(); g.arc(x + w * 0.14, y + h * 0.085, w * 0.115, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#bee3f8'; g.lineWidth = 2;
  g.beginPath(); g.arc(x + w * 0.14, y + h * 0.085, w * 0.115, 0, Math.PI * 2); g.stroke();
  text(g, String(card.cost), x + w * 0.14, y + h * 0.09, w * 0.15, '#ffffff');
  // art
  cardArt(g, card, x + w * 0.07, y + h * 0.20, w * 0.86, h * 0.40);
  // type line
  const type = card.kind === 'minion' ? `${suit.name} Minion${card.kw ? ' · ' + card.kw : ''}` : `${suit.name} Spell`;
  text(g, type, x + w / 2, y + h * 0.655, Math.max(10, w * 0.088), suit.deep, 'center', 700, 'Georgia, serif');
  // rules text
  wrap(g, card.text, x + w / 2, y + h * 0.74, w * 0.84, Math.max(10, w * 0.088), '#4a3b2a', h * 0.085);
  // atk / hp gems
  if (card.kind === 'minion') {
    g.fillStyle = '#c53030';
    g.beginPath(); g.arc(x + w * 0.15, y + h * 0.915, w * 0.12, 0, Math.PI * 2); g.fill();
    text(g, String(card.atk), x + w * 0.15, y + h * 0.92, w * 0.155, '#fff');
    g.fillStyle = '#276749';
    g.beginPath(); g.arc(x + w * 0.85, y + h * 0.915, w * 0.12, 0, Math.PI * 2); g.fill();
    text(g, String(card.hp), x + w * 0.85, y + h * 0.92, w * 0.155, '#fff');
  } else {
    text(g, suit.glyph, x + w / 2, y + h * 0.92, w * 0.16, suit.color);
  }
  if (opts.dim) {
    g.fillStyle = 'rgba(18,14,42,0.45)';
    rr(g, x, y, w, h, 12); g.fill();
  }
  if (opts.playable) {
    g.strokeStyle = 'rgba(255,209,102,0.95)';
    g.lineWidth = 3;
    g.setLineDash([8, 6]);
    rr(g, x - 4, y - 4, w + 8, h + 8, 14); g.stroke();
    g.setLineDash([]);
  }
  g.restore();
}

export function cardBack(g, x, y, w, h, hue = '#c9a7ff') {
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
  const grad = g.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#3c2566');
  grad.addColorStop(1, '#1b1440');
  g.fillStyle = grad;
  rr(g, x, y, w, h, 12); g.fill();
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = '#c9a44d'; g.lineWidth = 3;
  rr(g, x, y, w, h, 12); g.stroke();
  g.strokeStyle = 'rgba(255,220,150,0.5)'; g.lineWidth = 1.6;
  rr(g, x + 8, y + 8, w - 16, h - 16, 9); g.stroke();
  // marigold emblem
  g.save(); g.translate(x + w / 2, y + h / 2);
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    g.fillStyle = hue;
    g.globalAlpha = 0.85;
    g.beginPath(); g.ellipse(0, -h * 0.16, w * 0.09, h * 0.15, 0, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#ffd166';
  g.beginPath(); g.arc(0, 0, w * 0.13, 0, Math.PI * 2); g.fill();
  g.restore();
  text(g, '☾', x + w / 2, y + h * 0.16, w * 0.2, '#ffeec2');
  text(g, '☾', x + w / 2, y + h * 0.84, w * 0.2, '#ffeec2');
  g.restore();
}

export function button(g, x, y, w, h, label, opts = {}) {
  const hover = opts.hover, disabled = opts.disabled;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = hover ? 18 : 10; g.shadowOffsetY = 5;
  const grad = g.createLinearGradient(x, y, x, y + h);
  if (disabled) { grad.addColorStop(0, '#5a5470'); grad.addColorStop(1, '#3c3752'); }
  else if (opts.primary) { grad.addColorStop(0, hover ? '#ffc65c' : '#f6ad3c'); grad.addColorStop(1, '#d97b1e'); }
  else { grad.addColorStop(0, hover ? '#4a3a7d' : '#3c2c66'); grad.addColorStop(1, '#241a4d'); }
  g.fillStyle = grad;
  rr(g, x, y, w, h, h / 2); g.fill();
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = opts.primary ? '#ffe1a8' : 'rgba(201,167,255,0.7)';
  g.lineWidth = 2;
  rr(g, x, y, w, h, h / 2); g.stroke();
  text(g, label, x + w / 2, y + h / 2 + 1, opts.size || 21, disabled ? '#b8b2cc' : (opts.primary ? '#3a2205' : '#f3eaff'));
  g.restore();
  return { x, y, w, h };
}

export function bar(g, x, y, w, h, frac, color, back = 'rgba(0,0,0,0.45)') {
  g.fillStyle = back;
  rr(g, x, y, w, h, h / 2); g.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) {
    g.fillStyle = color;
    rr(g, x, y, fw, h, h / 2); g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.4;
  rr(g, x, y, w, h, h / 2); g.stroke();
}
