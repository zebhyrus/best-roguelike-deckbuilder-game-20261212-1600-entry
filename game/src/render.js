// Canvas renderer for The Ninth Gale. Draws every screen from engine
// state (title, tower map, combat, reward, rest, shop, event, run end)
// and registers click hitboxes as it goes, so main.js only forwards
// input. All art is original shapes drawn in code; rain and lantern glow
// animate from the clock the caller passes in.

import { NODE_STYLE, PALETTE, RARITY_COLORS, VIEW_H, VIEW_W } from './config.js';
import { CARDS, RELICS, cardStats } from './cards-data.js';
import { intentText } from './enemies-data.js';
import { reachable, scoreRun } from './run-engine.js';

export const hitboxes = [];

function hit(x, y, w, h, action, data) {
  hitboxes.push({ x, y, w, h, action, data });
}

export function enemySlot(index, count) {
  if (count === 1) return { x: 880, y: 470 };
  if (count === 2) return { x: index === 0 ? 700 : 1030, y: 470 };
  return { x: 600 + index * 250, y: 470 };
}

export const PLAYER_POS = { x: 245, y: 500 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color, lineH, align = 'center', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, align, weight));
  return lines.length;
}

function pill(ctx, x, y, label, bg, fg, size = 15) {
  ctx.font = `700 ${size}px Georgia, serif`;
  const w = ctx.measureText(label).width + 22;
  rr(ctx, x - w / 2, y - 15, w, 30, 15);
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, label, x, y + 1, size, fg, 'center');
  return w;
}

// ---------- background storm ----------

function drawBackground(ctx, t, interior) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0a1626');
  grad.addColorStop(0.55, '#12314d');
  grad.addColorStop(1, '#0e2438');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // moon behind cloud
  ctx.fillStyle = 'rgba(230,240,245,0.85)';
  ctx.beginPath(); ctx.arc(1120, 96, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(18,49,77,0.75)';
  ctx.beginPath(); ctx.ellipse(1090, 88, 74, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(220, 70, 150, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(620, 52, 190, 34, 0, 0, Math.PI * 2); ctx.fill();
  if (interior) {
    // stone landing: arched window onto the storm sea
    ctx.fillStyle = '#1c2b3d';
    ctx.fillRect(0, 54, VIEW_W, 470);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 2;
    for (let y = 110; y < 524; y += 46) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke(); }
    for (let x = 40; x < VIEW_W; x += 118) { ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x, 524); ctx.stroke(); }
    // round window
    const wx = 640, wy = 255, wr = 168;
    const sea = ctx.createLinearGradient(0, wy - wr, 0, wy + wr);
    sea.addColorStop(0, '#1b4a6b'); sea.addColorStop(1, '#0d2c44');
    ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.fillStyle = sea; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.clip();
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = 'rgba(207,232,239,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = wx - wr; x <= wx + wr; x += 14) {
        const y = wy + 40 + i * 26 + Math.sin(x / 34 + t * 2 + i) * 6;
        if (x === wx - wr) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // a distant ship riding the swell, and far lightning
    ctx.fillStyle = 'rgba(10,24,40,0.9)';
    ctx.beginPath();
    ctx.moveTo(wx - 118, wy + 34); ctx.lineTo(wx - 52, wy + 34);
    ctx.lineTo(wx - 64, wy + 50); ctx.lineTo(wx - 104, wy + 50);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(wx - 88, wy - 26, 5, 60);
    ctx.beginPath();
    ctx.moveTo(wx - 83, wy - 24); ctx.lineTo(wx - 52, wy + 26); ctx.lineTo(wx - 83, wy + 26);
    ctx.closePath(); ctx.fillStyle = 'rgba(220,232,240,0.75)'; ctx.fill();
    if (Math.sin(t * 0.9) > 0.86) drawIcon(ctx, 'coil', wx + 96, wy - 84, 74, 'rgba(255,228,94,0.9)');
    ctx.restore();
    ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = 'rgba(224,168,60,0.7)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(wx - wr, wy); ctx.lineTo(wx + wr, wy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx, wy - wr); ctx.lineTo(wx, wy + wr); ctx.stroke();
    // floor boards
    ctx.fillStyle = '#2a1f18';
    ctx.fillRect(0, 524, VIEW_W, VIEW_H - 524);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
    for (let x = 0; x < VIEW_W; x += 92) { ctx.beginPath(); ctx.moveTo(x, 524); ctx.lineTo(x - 30, VIEW_H); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,179,71,0.10)';
    ctx.beginPath(); ctx.ellipse(640, 545, 560, 42, 0, 0, Math.PI * 2); ctx.fill();
  }
  // rain, slanted by the gale
  ctx.strokeStyle = 'rgba(174,214,235,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const rx = ((i * 173 + t * 620) % (VIEW_W + 120)) - 60;
    const ry = (i * 97 + t * 880) % VIEW_H;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 7, ry + 20);
  }
  ctx.stroke();
}

// ---------- icons and glyphs ----------

export function drawIcon(ctx, icon, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = s / 2;
  switch (icon) {
    case 'lantern': case 'beacon': {
      rr(ctx, -u * 0.45, -u * 0.7, u * 0.9, u * 1.4, 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-u * 0.3, -u * 0.7); ctx.lineTo(0, -u); ctx.lineTo(u * 0.3, -u * 0.7); ctx.stroke();
      if (icon === 'beacon') for (const a of [-0.7, 0, 0.7]) {
        ctx.beginPath(); ctx.moveTo(Math.sin(a) * u * 0.6, -Math.cos(a) * u * 0.6);
        ctx.lineTo(Math.sin(a) * u * 1.15, -Math.cos(a) * u * 1.15); ctx.stroke();
      }
      break;
    }
    case 'shield': case 'coat': case 'shutter': case 'rail': {
      ctx.beginPath();
      ctx.moveTo(0, -u); ctx.lineTo(u * 0.8, -u * 0.6); ctx.lineTo(u * 0.8, u * 0.25);
      ctx.quadraticCurveTo(u * 0.8, u * 0.8, 0, u);
      ctx.quadraticCurveTo(-u * 0.8, u * 0.8, -u * 0.8, u * 0.25);
      ctx.lineTo(-u * 0.8, -u * 0.6); ctx.closePath();
      ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
      break;
    }
    case 'coil': case 'rod': case 'chain': case 'jar': {
      ctx.beginPath();
      ctx.moveTo(u * 0.25, -u); ctx.lineTo(-u * 0.45, u * 0.15); ctx.lineTo(u * 0.05, u * 0.15);
      ctx.lineTo(-u * 0.25, u); ctx.lineTo(u * 0.55, -u * 0.2); ctx.lineTo(u * 0.05, -u * 0.2);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'wave': case 'whirl': case 'gale': case 'wind': {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        for (let x = -u; x <= u; x += 4) {
          const y = i * u * 0.45 + Math.sin((x / u) * 2.4 + i) * u * 0.18;
          if (x === -u) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }
    case 'flame': case 'match': {
      ctx.beginPath();
      ctx.moveTo(0, -u);
      ctx.quadraticCurveTo(u * 0.75, -u * 0.1, u * 0.45, u * 0.55);
      ctx.quadraticCurveTo(u * 0.2, u, 0, u);
      ctx.quadraticCurveTo(-u * 0.55, u * 0.8, -u * 0.5, u * 0.2);
      ctx.quadraticCurveTo(-u * 0.45, -u * 0.35, 0, -u);
      ctx.fill();
      break;
    }
    case 'heart': {
      ctx.beginPath();
      ctx.moveTo(0, u * 0.85);
      ctx.bezierCurveTo(-u * 1.15, 0, -u * 0.7, -u, 0, -u * 0.35);
      ctx.bezierCurveTo(u * 0.7, -u, u * 1.15, 0, 0, u * 0.85);
      ctx.fill();
      break;
    }
    case 'bucket': case 'barrel': case 'oil': {
      ctx.beginPath();
      ctx.moveTo(-u * 0.7, -u * 0.6); ctx.lineTo(u * 0.7, -u * 0.6);
      ctx.lineTo(u * 0.5, u * 0.9); ctx.lineTo(-u * 0.5, u * 0.9); ctx.closePath();
      ctx.globalAlpha = 0.3; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -u * 0.6, u * 0.7, u * 0.18, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'harpoon': case 'knife': case 'hook': {
      ctx.beginPath(); ctx.moveTo(-u * 0.7, u); ctx.lineTo(u * 0.55, -u * 0.55); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(u * 0.55, -u * 0.55); ctx.lineTo(u * 0.95, -u); ctx.lineTo(u * 0.15, -u * 0.8);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'gull': {
      ctx.beginPath();
      ctx.moveTo(-u, 0); ctx.quadraticCurveTo(-u * 0.4, -u * 0.8, 0, -u * 0.1);
      ctx.quadraticCurveTo(u * 0.4, -u * 0.8, u, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, u * 0.25, u * 0.28, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'bell': {
      ctx.beginPath();
      ctx.moveTo(-u * 0.7, u * 0.6); ctx.quadraticCurveTo(-u * 0.7, -u * 0.7, 0, -u * 0.8);
      ctx.quadraticCurveTo(u * 0.7, -u * 0.7, u * 0.7, u * 0.6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, u * 0.82, u * 0.18, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'bandage': {
      rr(ctx, -u * 0.3, -u, u * 0.6, u * 2, 5); ctx.fill();
      rr(ctx, -u, -u * 0.3, u * 2, u * 0.6, 5); ctx.fill();
      break;
    }
    case 'rope': case 'knot': case 'mop': {
      ctx.beginPath(); ctx.arc(0, 0, u * 0.62, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(u * 0.45, u * 0.45); ctx.lineTo(u, u); ctx.stroke();
      break;
    }
    case 'flare': case 'vane': case 'compass': case 'lens': case 'anchor': case 'buoy': case 'glove': {
      ctx.beginPath(); ctx.arc(0, 0, u * 0.8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -u * 0.8); ctx.lineTo(u * 0.22, 0); ctx.lineTo(0, u * 0.8); ctx.lineTo(-u * 0.22, 0);
      ctx.closePath(); ctx.fill();
      break;
    }
    default: {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? u : u * 0.45;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function nodeGlyph(ctx, glyph, cx, cy, s, color) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (glyph === 'swords') {
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx - d * s * 0.55, cy - s * 0.55); ctx.lineTo(cx + d * s * 0.55, cy + s * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + d * s * 0.35, cy + s * 0.55); ctx.lineTo(cx + d * s * 0.55, cy + s * 0.35); ctx.stroke();
    }
  } else if (glyph === 'skull') {
    ctx.beginPath(); ctx.arc(cx, cy - s * 0.12, s * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - s * 0.3, cy + s * 0.28, s * 0.6, s * 0.34);
    ctx.fillStyle = '#12263c';
    ctx.beginPath(); ctx.arc(cx - s * 0.2, cy - s * 0.12, s * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.2, cy - s * 0.12, s * 0.13, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'crown') {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.65, cy + s * 0.45); ctx.lineTo(cx - s * 0.65, cy - s * 0.3);
    ctx.lineTo(cx - s * 0.25, cy + s * 0.05); ctx.lineTo(cx, cy - s * 0.6);
    ctx.lineTo(cx + s * 0.25, cy + s * 0.05); ctx.lineTo(cx + s * 0.65, cy - s * 0.3);
    ctx.lineTo(cx + s * 0.65, cy + s * 0.45); ctx.closePath(); ctx.fill();
  } else if (glyph === 'coin') {
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.52, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'G', cx, cy + 1, s * 0.72, '#7a5210', 'center', '900');
  } else if (glyph === 'flame') drawIcon(ctx, 'flame', cx, cy, s * 1.15, color);
  else drawIcon(ctx, 'wave', cx, cy, s * 1.15, color);
  ctx.restore();
}

// ---------- characters ----------

function drawKeeper(ctx, x, groundY, t, scale = 1) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  const bob = Math.sin(t * 2.2) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4, 52, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, bob);
  // boots and coat
  ctx.fillStyle = '#26303c';
  ctx.fillRect(-30, -26, 20, 26); ctx.fillRect(12, -26, 20, 26);
  const coat = ctx.createLinearGradient(0, -170, 0, -20);
  coat.addColorStop(0, '#f2b33d'); coat.addColorStop(1, '#c97e1e');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-38, -22); ctx.lineTo(-30, -128); ctx.quadraticCurveTo(0, -146, 30, -128);
  ctx.lineTo(40, -22); ctx.quadraticCurveTo(0, -10, -38, -22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,5,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#8e2f32'; ctx.fillRect(-31, -92, 64, 10); // belt
  // scarf and hood
  ctx.fillStyle = '#2ec4b6';
  ctx.beginPath(); ctx.ellipse(0, -132, 30, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e09a2b';
  ctx.beginPath(); ctx.arc(-2, -156, 36, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,5,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(6, -150, 23, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c97e1e';
  ctx.beginPath(); ctx.arc(-4, -168, 30, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(26, -162); ctx.lineTo(-30, -162); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.arc(12, -152, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(24, -152, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(17, -141, 7, 0.15 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  // arm holding the lantern out toward the enemy
  ctx.strokeStyle = '#c97e1e'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(26, -112); ctx.lineTo(72, -88); ctx.stroke();
  ctx.strokeStyle = '#a86a18'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(-28, -110); ctx.lineTo(-48, -62); ctx.stroke();
  const flicker = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
  const glow = ctx.createRadialGradient(88, -72, 4, 88, -72, 95 * flicker);
  glow.addColorStop(0, 'rgba(255,196,86,0.75)');
  glow.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(88, -72, 95 * flicker, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 4;
  rr(ctx, 72, -96, 32, 46, 6); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  rr(ctx, 78, -90, 20, 34, 5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(76, -96); ctx.lineTo(88, -108); ctx.lineTo(100, -96); ctx.stroke();
  ctx.restore();
}

function drawEnemy(ctx, enemy, x, groundY, t) {
  const s = enemy.scale;
  const bob = Math.sin(t * 2.6 + x * 0.01) * 5;
  const shakeX = enemy.shake > 0 ? Math.sin(t * 70) * 7 * enemy.shake : 0;
  ctx.save();
  ctx.translate(x + shakeX, groundY + bob * 0.4);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4, 62, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.lineJoin = 'round';
  const eye = (ex, ey, r = 5, color = '#ffe45e') => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10131f';
    ctx.beginPath(); ctx.arc(ex - 1, ey, r * 0.45, 0, Math.PI * 2); ctx.fill();
  };
  if (enemy.kind === 'imp') {
    ctx.fillStyle = '#3d9970'; ctx.strokeStyle = '#1f5c40';
    ctx.beginPath(); ctx.ellipse(0, -72, 52, 62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b7a57';
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(d * 30, -122); ctx.lineTo(d * 58, -168); ctx.lineTo(d * 52, -108); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(d * 58, -52, 15, 30, d * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#b8e6c9';
    ctx.beginPath(); ctx.ellipse(0, -48, 30, 34, 0, 0, Math.PI * 2); ctx.fill();
    eye(-18, -92, 7); eye(18, -92, 7);
    ctx.strokeStyle = '#123524'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -70, 18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(dx - 5, -60); ctx.lineTo(dx + 5, -60); ctx.lineTo(dx, -46); ctx.closePath(); ctx.fill(); }
  } else if (enemy.kind === 'gull') {
    ctx.fillStyle = '#e8eef2'; ctx.strokeStyle = '#8fa5b3';
    const flap = Math.sin(t * 6) * 18;
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(d * 18, -104);
      ctx.quadraticCurveTo(d * 92, -150 - flap, d * 118, -96 - flap);
      ctx.quadraticCurveTo(d * 70, -84, d * 24, -78);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, -82, 42, 52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c7d5dd';
    ctx.beginPath(); ctx.ellipse(0, -58, 26, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-6, -142, 27, 0, Math.PI * 2); ctx.fillStyle = '#f4f8fa'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f29c38';
    ctx.beginPath(); ctx.moveTo(-30, -146); ctx.lineTo(-72, -134); ctx.lineTo(-28, -128); ctx.closePath(); ctx.fill();
    eye(-14, -148, 5, '#10131f');
    ctx.strokeStyle = '#f29c38'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-12, -32); ctx.lineTo(-16, -4); ctx.moveTo(14, -32); ctx.lineTo(18, -4); ctx.stroke();
  } else if (enemy.kind === 'crab') {
    ctx.strokeStyle = '#7a2e22'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(d * 44, -42 - i * 8);
      ctx.lineTo(d * (84 + i * 10), -18 - i * 16); ctx.lineTo(d * (96 + i * 10), -2); ctx.stroke();
    }
    ctx.fillStyle = '#b84a32'; ctx.strokeStyle = '#7a2e22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -74, 72, 48, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d96a4a';
    ctx.beginPath(); ctx.ellipse(0, -88, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.arc(d * 86, -108, 27, 0, Math.PI * 2); ctx.fillStyle = '#c45238'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d * 86, -108); ctx.lineTo(d * 118, -132); ctx.lineTo(d * 104, -92); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7a2e22'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(d * 18, -116); ctx.lineTo(d * 24, -146); ctx.stroke();
      eye(d * 24, -150, 7);
    }
    ctx.fillStyle = 'rgba(90,60,40,0.65)';
    for (const [dx, dy] of [[-38, -92], [8, -104], [40, -80]]) { ctx.beginPath(); ctx.arc(dx, dy, 8, 0, Math.PI * 2); ctx.fill(); }
  } else if (enemy.kind === 'wraith') {
    const grad = ctx.createLinearGradient(0, -190, 0, 0);
    grad.addColorStop(0, 'rgba(88,214,190,0.95)'); grad.addColorStop(1, 'rgba(24,90,90,0.25)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-46, -6);
    for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(-46 + i * 23 + 11, -26 - (i % 2) * 22, -46 + (i + 1) * 23, -8);
    ctx.lineTo(46, -118);
    ctx.quadraticCurveTo(46, -188, 0, -192);
    ctx.quadraticCurveTo(-46, -188, -46, -118);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,110,90,0.8)'; ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 17, -176);
      ctx.quadraticCurveTo(i * 24 + Math.sin(t * 3 + i) * 8, -110, i * 19, -38); ctx.stroke();
    }
    eye(-17, -142, 7, '#b8fff2'); eye(17, -142, 7, '#b8fff2');
    ctx.fillStyle = '#0b2e2e';
    ctx.beginPath(); ctx.ellipse(0, -112, 11, 17, 0, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.kind === 'bell') {
    ctx.strokeStyle = '#4a3a20'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-58, -196); ctx.lineTo(58, -196); ctx.stroke();
    const swing = Math.sin(t * 1.8) * 0.06;
    ctx.rotate(swing);
    const grad = ctx.createLinearGradient(-60, 0, 60, 0);
    grad.addColorStop(0, '#8a6a34'); grad.addColorStop(0.5, '#d9a94f'); grad.addColorStop(1, '#7a5c2a');
    ctx.fillStyle = grad; ctx.strokeStyle = '#4a3a20'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-58, -34); ctx.quadraticCurveTo(-54, -150, 0, -178);
    ctx.quadraticCurveTo(54, -150, 58, -34);
    ctx.quadraticCurveTo(0, -16, -58, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c4722';
    ctx.beginPath(); ctx.arc(0, -22, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,44,18,0.7)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-50, -64); ctx.quadraticCurveTo(0, -48, 50, -64); ctx.stroke();
    eye(-20, -118, 7); eye(20, -118, 7);
    ctx.strokeStyle = '#3a2c12';
    ctx.beginPath(); ctx.arc(0, -92, 15, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(70,150,120,0.8)';
    for (const [dx, dy] of [[-40, -52], [34, -84], [12, -140]]) { ctx.beginPath(); ctx.arc(dx, dy, 9, 0, Math.PI * 2); ctx.fill(); }
  } else if (enemy.kind === 'eel') {
    ctx.strokeStyle = '#2b6cb0'; ctx.lineCap = 'round';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(76, -14);
    ctx.bezierCurveTo(10, -30 - Math.sin(t * 4) * 10, -58, -66, -34, -118);
    ctx.bezierCurveTo(-16, -158, 26, -172, 44, -146);
    ctx.stroke();
    ctx.strokeStyle = '#63b3ed'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(70, -24); ctx.bezierCurveTo(0, -44, -44, -76, -26, -116); ctx.stroke();
    ctx.fillStyle = '#2b6cb0';
    ctx.beginPath(); ctx.ellipse(48, -142, 30, 22, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bee3f8';
    ctx.beginPath(); ctx.moveTo(66, -128); ctx.lineTo(92, -116); ctx.lineTo(60, -112); ctx.closePath(); ctx.fill();
    eye(40, -150, 6);
    ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const ex = -20 + i * 34, ey = -96 - i * 22 + Math.sin(t * 9 + i * 2) * 5;
      ctx.beginPath(); ctx.moveTo(ex, ey - 12); ctx.lineTo(ex - 7, ey + 2); ctx.lineTo(ex + 3, ey + 2); ctx.lineTo(ex - 4, ey + 14); ctx.stroke();
    }
  } else if (enemy.kind === 'moth') {
    const flap = Math.sin(t * 9) * 0.25;
    for (const d of [-1, 1]) {
      ctx.save(); ctx.translate(d * 16, -112); ctx.rotate(d * (-0.5 + flap));
      ctx.fillStyle = 'rgba(243,227,188,0.92)'; ctx.strokeStyle = '#a68a54'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(d * 52, 0, 56, 30, d * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(d * 42, 34, 40, 22, d * -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d64541';
      ctx.beginPath(); ctx.arc(d * 66, -6, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#8a6a44';
    ctx.beginPath(); ctx.ellipse(0, -92, 24, 54, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -152, 21, 0, Math.PI * 2); ctx.fill();
    eye(-9, -156, 6, '#ffd166'); eye(9, -156, 6, '#ffd166');
    ctx.strokeStyle = '#5c4722'; ctx.lineWidth = 3.5;
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(d * 8, -170);
      ctx.quadraticCurveTo(d * 34, -198, d * 48, -188); ctx.stroke();
    }
  } else { // boss: Mother of Squalls, a storm queen of wave and cloud
    const grad = ctx.createLinearGradient(0, -250, 0, 0);
    grad.addColorStop(0, '#3b4a7a'); grad.addColorStop(0.6, '#1d4e6b'); grad.addColorStop(1, '#123a52');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-86, 0);
    for (let i = 0; i <= 5; i++) ctx.quadraticCurveTo(-86 + i * 34 + 17, -34 - (i % 2) * 26, -86 + (i + 1) * 34, -4);
    ctx.quadraticCurveTo(78, -120, 44, -196);
    ctx.quadraticCurveTo(30, -238, 0, -242);
    ctx.quadraticCurveTo(-34, -238, -46, -196);
    ctx.quadraticCurveTo(-80, -118, -86, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(207,232,239,0.55)'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      for (let x = -70; x <= 70; x += 10) {
        const y = -46 - i * 34 + Math.sin(x / 22 + t * 3 + i * 1.7) * 7;
        if (x === -70) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // cloud hair and crown of lightning
    ctx.fillStyle = '#26355c';
    for (const [dx, dy, r] of [[-44, -228, 34], [0, -248, 42], [44, -228, 34], [-62, -196, 26], [62, -196, 26]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath(); ctx.ellipse(0, -206, 30, 36, 0, 0, Math.PI * 2); ctx.fill();
    eye(-12, -210, 6, '#ffe45e'); eye(12, -210, 6, '#ffe45e');
    ctx.strokeStyle = '#26355c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -226); ctx.lineTo(-4, -218); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -226); ctx.lineTo(4, -218); ctx.stroke();
    ctx.strokeStyle = '#31517a'; ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let x = -14; x <= 14; x += 4) {
      const y = -186 + Math.sin(x / 5) * 3.5;
      if (x === -14) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawIcon(ctx, 'coil', 0, -272, 44, PALETTE.electric);
    // arms of rain
    ctx.strokeStyle = 'rgba(76,201,240,0.8)'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(d * 48, -168);
      ctx.quadraticCurveTo(d * 104, -140 + Math.sin(t * 3 + d) * 10, d * 116, -92); ctx.stroke();
    }
  }
  if (enemy.flash > 0) {
    ctx.globalAlpha = Math.min(0.65, enemy.flash * 0.65);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -105, 74, 105, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (enemy.soaked > 0) {
    ctx.fillStyle = 'rgba(76,201,240,0.85)';
    for (let i = 0; i < 7; i++) {
      const dx = -52 + i * 17;
      const dy = -8 - ((t * 90 + i * 37) % 60);
      ctx.beginPath(); ctx.ellipse(dx, dy, 3.5, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- cards ----------

const TYPE_COLORS = { Attack: '#b83a34', Skill: '#1f7a8c', Power: '#6d4fa1' };

export function drawCard(ctx, x, y, w, h, copy, opts = {}) {
  const s = cardStats(copy);
  const affordable = opts.affordable !== false;
  ctx.save();
  if (opts.glow) {
    ctx.shadowColor = PALETTE.brassBright; ctx.shadowBlur = 26;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  }
  rr(ctx, x, y, w, h, 14);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#f7ead0'); grad.addColorStop(1, '#e3c896');
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = RARITY_COLORS[s.rarity]; ctx.lineWidth = opts.glow ? 5 : 3.5; ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 10);
  ctx.strokeStyle = 'rgba(122,82,16,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  // art window
  const artY = y + h * 0.24, artH = h * 0.34;
  rr(ctx, x + 12, artY, w - 24, artH, 9);
  const art = ctx.createLinearGradient(0, artY, 0, artY + artH);
  art.addColorStop(0, '#1b4a6b'); art.addColorStop(1, '#0d2c44');
  ctx.fillStyle = art; ctx.fill();
  ctx.save();
  rr(ctx, x + 12, artY, w - 24, artH, 9); ctx.clip();
  ctx.strokeStyle = 'rgba(207,232,239,0.4)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let px = x + 8; px < x + w - 4; px += 8) {
    const py = artY + artH - 12 + Math.sin(px / 16) * 4;
    if (px === x + 8) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  drawIcon(ctx, s.icon, x + w / 2, artY + artH / 2 - 4, Math.min(w, h) * 0.42,
    s.type === 'Attack' ? '#ffd9a0' : s.type === 'Power' ? '#d8c8ff' : '#a8ecf5');
  ctx.restore();
  // cost orb
  ctx.beginPath(); ctx.arc(x + 24, y + 24, 19, 0, Math.PI * 2);
  ctx.fillStyle = affordable ? '#1d6fb8' : '#5b6b7a'; ctx.fill();
  ctx.strokeStyle = '#bfe3ff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, String(s.cost), x + 24, y + 25, 24, '#ffffff', 'center', '900');
  // name and type
  wrap(ctx, s.name, x + w / 2 + 12, y + 18, w - 62, Math.max(14.5, w * 0.11), '#3a2a12', w * 0.12, 'center', '900');
  const typeY = artY + artH + 15;
  rr(ctx, x + w / 2 - 44, typeY - 12, 88, 24, 12);
  ctx.fillStyle = TYPE_COLORS[s.type]; ctx.fill();
  text(ctx, s.type.toUpperCase(), x + w / 2, typeY + 1, 13, '#ffffff', 'center', '900');
  wrap(ctx, s.text, x + w / 2, typeY + 30, w - 26, Math.max(13.5, w * 0.1), '#4a3818', w * 0.125, 'center', '700');
  if (opts.keyLabel) {
    rr(ctx, x + w - 34, y + h - 30, 24, 22, 6);
    ctx.fillStyle = 'rgba(20,32,48,0.85)'; ctx.fill();
    text(ctx, opts.keyLabel, x + w - 22, y + h - 18, 14, '#ffe9b0', 'center', '900');
  }
  if (!affordable) {
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(20,28,40,0.42)'; ctx.fill();
  }
  ctx.restore();
}

function drawPile(ctx, x, y, label, count, color) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x - 34 + i * 4, y - 48 - i * 4, 68, 96, 9);
    ctx.fillStyle = i === 0 ? color : '#22364e'; ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  }
  drawIcon(ctx, 'lantern', x + 8, y - 4, 40, '#ffe9b0');
  text(ctx, String(count), x + 8, y + 30, 26, '#ffffff', 'center', '900');
  text(ctx, label, x + 8, y + 64, 14, '#cfe8ef', 'center', '900');
}

function button(ctx, x, y, w, h, label, action, data, opts = {}) {
  const hover = opts.hover;
  ctx.save();
  if (opts.primary) { ctx.shadowColor = 'rgba(255,180,60,0.65)'; ctx.shadowBlur = hover ? 24 : 12; }
  rr(ctx, x, y, w, h, 14);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (opts.disabled) { grad.addColorStop(0, '#475569'); grad.addColorStop(1, '#334155'); }
  else if (opts.primary) { grad.addColorStop(0, hover ? '#ffc65c' : '#f0a832'); grad.addColorStop(1, '#c97e1e'); }
  else { grad.addColorStop(0, hover ? '#2c4a68' : '#1f3a54'); grad.addColorStop(1, '#16293d'); }
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.primary ? '#ffe9b0' : PALETTE.brass; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 21, opts.primary ? '#3a2405' : '#f3e3bc', 'center', '900');
  ctx.restore();
  if (!opts.disabled && action) hit(x, y, w, h, action, data);
}

function inBox(ui, x, y, w, h) {
  return ui.mouseX >= x && ui.mouseX <= x + w && ui.mouseY >= y && ui.mouseY <= y + h;
}

// ---------- top bar ----------

function drawTopBar(ctx, state, ui) {
  ctx.fillStyle = 'rgba(8,18,32,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, 54, VIEW_W, 2);
  text(ctx, 'THE NINTH GALE', 22, 28, 21, PALETTE.brassBright, 'left', '900');
  text(ctx, 'a lighthouse deckbuilder', 22, 46, 11, '#9fb8c8', 'left', '600');
  drawIcon(ctx, 'heart', 268, 27, 26, PALETTE.red);
  text(ctx, `${Math.max(0, state.hp)} / ${state.maxHp} HP`, 288, 28, 20, '#ffffff', 'left', '900');
  // hp bar
  rr(ctx, 392, 19, 130, 16, 8); ctx.fillStyle = '#334155'; ctx.fill();
  rr(ctx, 392, 19, 130 * Math.max(0, state.hp / state.maxHp), 16, 8);
  ctx.fillStyle = state.hp / state.maxHp > 0.3 ? '#7bd88a' : PALETTE.red; ctx.fill();
  drawIcon(ctx, 'compass', 552, 27, 24, PALETTE.brassBright);
  text(ctx, state.gold + ' gold', 572, 28, 19, '#ffe9b0', 'left', '900');
  text(ctx, state.floor > 0 ? 'Landing ' + state.floor + ' / 10' : 'Tower foot', 700, 28, 19, '#cfe8ef', 'left', '800');
  // deck button
  const deckHover = inBox(ui, 838, 10, 128, 34);
  rr(ctx, 838, 10, 128, 34, 10);
  ctx.fillStyle = deckHover ? '#2c4a68' : '#1f3a54'; ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'Deck: ' + state.deck.length + '  [D]', 902, 28, 17, '#f3e3bc', 'center', '900');
  hit(838, 10, 128, 34, 'deckView');
  // relic chips
  let rx = 982;
  for (const id of state.relics.slice(0, 4)) {
    ctx.beginPath(); ctx.arc(rx + 14, 27, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#3a2c5c'; ctx.fill();
    ctx.strokeStyle = PALETTE.violet; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, rx + 14, 27, 20, '#e6dcff');
    rx += 36;
  }
  if (state.relics.length > 4) text(ctx, '+' + (state.relics.length - 4), rx + 8, 28, 15, '#e6dcff', 'left', '900');
  button(ctx, 1146, 10, 52, 34, ui.muted ? 'MUTE' : '♪', 'mute', null, { size: ui.muted ? 12 : 19, hover: inBox(ui, 1146, 10, 52, 34) });
  button(ctx, 1206, 10, 52, 34, '?', 'help', null, { size: 20, hover: inBox(ui, 1206, 10, 52, 34) });
}

// ---------- combat screen ----------

function statusChips(ctx, x, y, chips) {
  let total = 0;
  ctx.font = "700 14px Georgia, serif";
  const widths = chips.map(([label]) => ctx.measureText(label).width + 20);
  total = widths.reduce((a, b) => a + b + 6, -6);
  let cx = x - total / 2;
  chips.forEach(([label, bg, fg], i) => {
    rr(ctx, cx, y - 13, widths[i], 26, 13);
    ctx.fillStyle = bg; ctx.fill();
    text(ctx, label, cx + widths[i] / 2, y + 1, 14, fg, 'center', '900');
    cx += widths[i] + 6;
  });
}

function drawCombat(ctx, state, ui, t) {
  const c = state.combat;
  drawBackground(ctx, t, true);
  // keeper
  drawKeeper(ctx, PLAYER_POS.x, PLAYER_POS.y, t, 1.12);
  // player block shield bubble
  if (c.playerBlock > 0) {
    ctx.strokeStyle = 'rgba(120,200,255,0.9)'; ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(90,170,255,0.16)';
    ctx.beginPath(); ctx.ellipse(PLAYER_POS.x + 14, PLAYER_POS.y - 105, 92, 122, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    drawIcon(ctx, 'shield', PLAYER_POS.x - 72, PLAYER_POS.y - 178, 40, '#bfe3ff');
    text(ctx, String(c.playerBlock), PLAYER_POS.x - 72, PLAYER_POS.y - 178, 21, '#ffffff', 'center', '900');
    text(ctx, 'BLOCK', PLAYER_POS.x - 72, PLAYER_POS.y - 148, 12, '#bfe3ff', 'center', '900');
  }
  text(ctx, 'You, the Keeper', PLAYER_POS.x, PLAYER_POS.y + 24, 18, '#ffe9b0', 'center', '900');
  const playerChips = [];
  if (c.playerWeak > 0) playerChips.push(['Weakened: attacks -2', '#5c2e35', '#ffc9c9']);
  if (c.playerFrail > 0) playerChips.push(['Frail: Block halved', '#5c2e35', '#ffc9c9']);
  if (c.powers.might) playerChips.push(['Might +' + c.powers.might, '#6d4fa1', '#ffffff']);
  if (c.powers.electricBonus) playerChips.push(['Electric +' + c.powers.electricBonus, '#8a6a10', '#fff3b0']);
  if (c.powers.blockPerTurn) playerChips.push(['Block/turn ' + c.powers.blockPerTurn, '#1f5c6e', '#d8f4ff']);
  if (c.powers.extraDraw) playerChips.push(['Draw +' + c.powers.extraDraw, '#1f5c6e', '#d8f4ff']);
  if (playerChips.length) statusChips(ctx, PLAYER_POS.x, PLAYER_POS.y + 52, playerChips);

  // enemies with intent bubbles
  c.enemies.forEach((enemy, i) => {
    const slot = enemySlot(i, c.enemies.length);
    if (enemy.dead) {
      ctx.fillStyle = 'rgba(207,232,239,0.25)';
      ctx.beginPath(); ctx.ellipse(slot.x, slot.y - 6, 58, 13, 0, 0, Math.PI * 2); ctx.fill();
      text(ctx, enemy.name + ' dissolved', slot.x, slot.y + 24, 15, 'rgba(207,232,239,0.6)', 'center', '700');
      return;
    }
    const targeted = ui.selectedCard >= 0 && inBox(ui, slot.x - 95, slot.y - 300, 190, 310);
    if (targeted) {
      ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 4; ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.ellipse(slot.x, slot.y - 118, 102, 138, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawEnemy(ctx, enemy, slot.x, slot.y, t);
    hit(slot.x - 95, slot.y - 300, 190, 310, 'enemy', i);
    // intent bubble: what it will do when you end the turn
    const intent = enemy.intent;
    const intentColor = enemy.stunned ? '#64748b'
      : intent.kind === 'attack' ? '#b83a34'
      : intent.kind === 'buff' ? '#6d4fa1'
      : intent.kind === 'debuff' ? '#8a5a10' : '#1f7a8c';
    const label = enemy.stunned ? 'STUNNED' : intentText(intent, enemy);
    const iy = Math.max(118, slot.y - 252 * enemy.scale - 34);
    ctx.font = "900 20px Georgia, serif";
    const iw = ctx.measureText(label).width + 64;
    rr(ctx, slot.x - iw / 2, iy - 24, iw, 48, 16);
    ctx.fillStyle = intentColor; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(slot.x - 10, iy + 24); ctx.lineTo(slot.x + 10, iy + 24); ctx.lineTo(slot.x, iy + 38);
    ctx.closePath(); ctx.fillStyle = intentColor; ctx.fill();
    const glyph = enemy.stunned ? 'coil' : intent.kind === 'attack' ? 'harpoon'
      : intent.kind === 'buff' ? 'flare' : intent.kind === 'debuff' ? 'wave' : 'shield';
    drawIcon(ctx, glyph, slot.x - iw / 2 + 26, iy, 30, '#ffffff');
    text(ctx, label, slot.x + 14, iy + 1, 20, '#ffffff', 'center', '900');
    text(ctx, 'INTENT', slot.x, iy - 36, 12, 'rgba(255,255,255,0.75)', 'center', '900');
    // name, hp bar, block
    text(ctx, enemy.name, slot.x, slot.y + 26, 20, '#ffffff', 'center', '900');
    const barW = 190;
    rr(ctx, slot.x - barW / 2, slot.y + 40, barW, 20, 10);
    ctx.fillStyle = '#1e293b'; ctx.fill();
    rr(ctx, slot.x - barW / 2, slot.y + 40, barW * Math.max(0, enemy.hp / enemy.maxHp), 20, 10);
    ctx.fillStyle = enemy.hp / enemy.maxHp > 0.35 ? '#d64541' : '#ff8c42'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
    rr(ctx, slot.x - barW / 2, slot.y + 40, barW, 20, 10); ctx.stroke();
    text(ctx, enemy.hp + ' / ' + enemy.maxHp, slot.x, slot.y + 51, 15, '#ffffff', 'center', '900');
    const chips = [];
    if (enemy.block > 0) chips.push(['Block ' + enemy.block, '#1f5c8c', '#d8f4ff']);
    if (enemy.soaked > 0) chips.push(['Soaked ' + enemy.soaked, '#0e5a7a', '#b8ecff']);
    if (enemy.weakened > 0) chips.push(['Weakened', '#5c2e35', '#ffc9c9']);
    if (enemy.might > 0) chips.push(['Might +' + enemy.might, '#6d4fa1', '#ffffff']);
    if (chips.length) statusChips(ctx, slot.x, slot.y + 80, chips);
  });

  // turn banner and log line
  pill(ctx, 640, 84, 'TURN ' + c.turn + (c.nodeType === 'boss' ? '  ·  BOSS' : c.nodeType === 'elite' ? '  ·  ELITE' : ''), 'rgba(8,18,32,0.85)', '#ffe9b0', 17);
  const lastLog = state.log[state.log.length - 1] || '';
  text(ctx, lastLog, 640, 548, 17, '#e8f2f7', 'center', '700');

  // energy orb
  const ex = 92, ey = 668;
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  const orb = ctx.createRadialGradient(ex - 14, ey - 16, 6, ex, ey, 52 * pulse);
  orb.addColorStop(0, '#bfe3ff'); orb.addColorStop(0.45, '#2b8fd9'); orb.addColorStop(1, '#14507e');
  ctx.beginPath(); ctx.arc(ex, ey, 50 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = orb; ctx.fill();
  ctx.strokeStyle = '#d8f4ff'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, c.energy + '/' + c.maxEnergy, ex, ey - 6, 34, '#ffffff', 'center', '900');
  text(ctx, 'ENERGY', ex, ey + 24, 14, '#d8f4ff', 'center', '900');
  for (let i = 0; i < c.maxEnergy; i++) {
    ctx.beginPath(); ctx.arc(ex - (c.maxEnergy - 1) * 13 + i * 26, ey + 64, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < c.energy ? PALETTE.electric : 'rgba(255,255,255,0.22)'; ctx.fill();
  }

  drawPile(ctx, 196, 668, 'DRAW PILE', c.drawPile.length, '#1f4a6e');
  drawPile(ctx, 1052, 668, 'DISCARD', c.discard.length, '#4a3040');
  if (c.exhaustPile.length) text(ctx, 'Exhausted: ' + c.exhaustPile.length, 1052, 752, 13, '#b8a8c8', 'center', '700');

  // hand of cards, fanned; hover and selection raise the card
  const hand = c.hand;
  const cardW = 152, cardH = 214;
  const spacing = hand.length <= 5 ? 140 : Math.min(140, 700 / Math.max(1, hand.length - 1));
  const startX = 640 - ((hand.length - 1) * spacing) / 2 - cardW / 2;
  hand.forEach((copy, i) => {
    const s = cardStats(copy);
    const cx = startX + i * spacing;
    const hovered = inBox(ui, cx, 558, cardW, cardH);
    const selected = ui.selectedCard === i;
    const lift = selected ? 44 : hovered ? 30 : 0;
    const cy = 564 - lift + Math.abs(i - (hand.length - 1) / 2) * 5;
    drawCard(ctx, cx, cy, cardW, cardH, copy, {
      affordable: s.cost <= c.energy, glow: selected || hovered,
      keyLabel: String(i + 1),
    });
    hit(cx, cy, cardW, cardH, 'card', i);
  });
  if (ui.selectedCard >= 0) {
    pill(ctx, 640, 120, 'Choose a target enemy  (Esc to cancel)', 'rgba(142,47,50,0.92)', '#ffffff', 17);
  }

  // end turn, with the incoming damage it would let through
  const incoming = c.enemies.filter((e) => !e.dead && !e.stunned && e.intent.kind === 'attack')
    .reduce((sum, e) => sum + Math.max(0, e.intent.amount + e.might - e.weakened * 2) * (e.intent.hits || 1), 0);
  const through = Math.max(0, incoming - c.playerBlock);
  button(ctx, 1122, 430, 140, 64, 'END TURN', 'endTurn', null,
    { primary: true, size: 20, hover: inBox(ui, 1122, 430, 140, 64) });
  text(ctx, 'Space / Enter', 1192, 512, 13, '#cfe8ef', 'center', '700');
  if (incoming > 0) {
    pill(ctx, 1146, 404, through > 0 ? 'Incoming ' + incoming + ' · ' + through + ' through' : 'Incoming ' + incoming + ' · Blocked',
      through > 0 ? 'rgba(142,47,50,0.92)' : 'rgba(31,92,64,0.92)', '#ffffff', 14);
  }
}

// ---------- tower map screen ----------

function nodePos(node) {
  const x = node.type === 'boss' ? 640 : 360 + ((node.col + 0.5) / node.cols) * 560;
  const y = node.type === 'boss' ? 152 : 692 - node.row * 58;
  return { x, y };
}

function drawMap(ctx, state, ui, t) {
  drawBackground(ctx, t, false);
  // lighthouse silhouette behind the rooms
  ctx.fillStyle = 'rgba(13,30,48,0.92)';
  ctx.beginPath();
  ctx.moveTo(470, 760); ctx.lineTo(548, 150); ctx.lineTo(732, 150); ctx.lineTo(810, 760);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(214,69,65,0.22)';
  for (let i = 0; i < 4; i++) {
    const y = 250 + i * 130;
    const halfW = 92 + ((y - 150) / 610) * 78;
    ctx.fillRect(640 - halfW, y, halfW * 2, 44);
  }
  ctx.fillStyle = '#1c2b3d';
  ctx.fillRect(560, 126, 160, 40);
  const beam = ctx.createRadialGradient(640, 152, 8, 640, 152, 120);
  beam.addColorStop(0, 'rgba(255,214,120,0.95)'); beam.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.arc(640, 152, 120, 0, Math.PI * 2); ctx.fill();
  // sea at the foot
  ctx.fillStyle = '#0d2c44';
  ctx.fillRect(0, 736, VIEW_W, 64);
  ctx.strokeStyle = 'rgba(207,232,239,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = 748 + i * 18 + Math.sin(x / 44 + t * 2.4 + i * 2) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  text(ctx, 'CLIMB THE LIGHTHOUSE', 640, 84, 34, '#ffffff', 'center', '900');
  text(ctx, 'Choose your next room. Every road ends at the Mother of Squalls in the lamp room.', 640, 112, 17, '#cfe8ef', 'center', '700');

  const open = reachable(state);
  // paths first
  for (const node of Object.values(state.map.nodes)) {
    const from = nodePos(node);
    for (const nextId of node.next) {
      const to = nodePos(state.map.nodes[nextId]);
      const isOpen = state.currentId === node.id && open.includes(nextId);
      const isStart = !state.currentId && node.row === 0;
      ctx.strokeStyle = isOpen ? PALETTE.brassBright : 'rgba(207,232,239,0.4)';
      ctx.lineWidth = isOpen ? 4.5 : 2.5;
      ctx.setLineDash(isOpen || isStart ? [] : [6, 7]);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // rooms
  for (const node of Object.values(state.map.nodes)) {
    const { x, y } = nodePos(node);
    const style = NODE_STYLE[node.type];
    const isOpen = open.includes(node.id);
    const isCurrent = state.currentId === node.id;
    const r = node.type === 'boss' ? 30 : 21;
    if (isOpen) {
      const pulse = 1 + Math.sin(t * 5) * 0.1;
      ctx.beginPath(); ctx.arc(x, y, (r + 11) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 4; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = node.visited && !isCurrent ? '#334155' : '#12263c'; ctx.fill();
    ctx.strokeStyle = isOpen ? PALETTE.brassBright : style.color;
    ctx.lineWidth = isOpen ? 4.5 : 3; ctx.stroke();
    nodeGlyph(ctx, style.glyph, x, y, r * 0.95, node.visited && !isCurrent ? '#94a3b8' : style.color);
    if (node.visited && !isCurrent) text(ctx, '✓', x + r - 4, y - r + 4, 18, '#7bd88a', 'center', '900');
    if (isCurrent) {
      drawKeeper(ctx, x - 54, y + 28, t, 0.34);
      pill(ctx, x, y + r + 18, 'YOU ARE HERE', 'rgba(8,18,32,0.9)', '#ffe9b0', 12);
    } else {
      text(ctx, style.label, x, y + r + 10, node.type === 'boss' ? 16 : 13.5,
        isOpen ? '#ffffff' : 'rgba(207,232,239,0.75)', 'center', '900');
    }
    if (isOpen) hit(x - r - 8, y - r - 8, (r + 8) * 2, (r + 8) * 2 + 18, 'node', node.id);
  }

  // left legend panel
  rr(ctx, 26, 150, 252, 430, 16);
  ctx.fillStyle = 'rgba(8,18,32,0.88)'; ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'ROOMS', 152, 182, 20, PALETTE.brassBright, 'center', '900');
  const legend = [
    ['combat', 'Fight: win a card'], ['elite', 'Elite: win a relic'],
    ['rest', 'Rest: heal or upgrade'], ['shop', 'Shop: buy and remove'],
    ['event', 'Event: a strange choice'], ['boss', 'Boss: end the run'],
  ];
  legend.forEach(([type, label], i) => {
    const y = 222 + i * 46;
    ctx.beginPath(); ctx.arc(62, y, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#12263c'; ctx.fill();
    ctx.strokeStyle = NODE_STYLE[type].color; ctx.lineWidth = 2.5; ctx.stroke();
    nodeGlyph(ctx, NODE_STYLE[type].glyph, 62, y, 19, NODE_STYLE[type].color);
    text(ctx, label, 94, y, 16, '#e8f2f7', 'left', '700');
  });
  text(ctx, 'Glowing rooms are open.', 152, 500, 15, '#ffe9b0', 'center', '800');

  // right run panel: relics and deck summary
  rr(ctx, 1002, 150, 252, 430, 16);
  ctx.fillStyle = 'rgba(8,18,32,0.88)'; ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'YOUR RUN', 1128, 182, 20, PALETTE.brassBright, 'center', '900');
  text(ctx, 'Deck: ' + state.deck.length + ' cards', 1128, 216, 18, '#ffffff', 'center', '800');
  const counts = { Attack: 0, Skill: 0, Power: 0 };
  for (const copy of state.deck) counts[CARDS[copy.id].type] += 1;
  text(ctx, `${counts.Attack} Attack · ${counts.Skill} Skill · ${counts.Power} Power`, 1128, 244, 15, '#cfe8ef', 'center', '700');
  text(ctx, 'Fights won: ' + state.stats.fightsWon + '   Elites: ' + state.stats.elitesWon, 1128, 272, 15, '#cfe8ef', 'center', '700');
  text(ctx, 'RELICS', 1128, 310, 16, PALETTE.violet, 'center', '900');
  if (!state.relics.length) {
    wrap(ctx, 'None yet. Elites and shops carry them.', 1128, 342, 216, 15, '#9fb8c8', 21);
  } else {
    state.relics.slice(0, 5).forEach((id, i) => {
      const y = 344 + i * 44;
      drawIcon(ctx, RELICS[id].icon, 1036, y, 26, '#e6dcff');
      text(ctx, RELICS[id].name, 1058, y - 8, 15, '#ffffff', 'left', '900');
      wrap(ctx, RELICS[id].text, 1058, y + 11, 184, 12.5, '#b8c8d8', 15, 'left', '600');
    });
  }
  const lastLog = state.log[state.log.length - 1] || '';
  wrap(ctx, lastLog, 152, 530, 220, 14.5, '#e8f2f7', 20);
}

// ---------- reward, rest, shop, event ----------

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 20);
  ctx.fillStyle = 'rgba(10,22,38,0.94)'; ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.stroke();
}

function drawReward(ctx, state, ui, t) {
  drawBackground(ctx, t, true);
  drawKeeper(ctx, 190, 520, t, 1.05);
  panel(ctx, 300, 96, 760, 600);
  text(ctx, state.reward.elite ? 'ELITE DEFEATED!' : 'VICTORY!', 680, 146, 42, PALETTE.brassBright, 'center', '900');
  text(ctx, 'You salvage ' + state.reward.gold + ' gold from the spray.', 680, 188, 20, '#e8f2f7', 'center', '700');
  if (state.reward.relic) {
    pill(ctx, 680, 226, 'Relic gained: ' + RELICS[state.reward.relic].name + ' — ' + RELICS[state.reward.relic].text,
      '#3a2c5c', '#e6dcff', 16);
  }
  text(ctx, 'Choose 1 card for your deck  (keys 1-3, or skip)', 680, 268, 20, '#ffffff', 'center', '900');
  state.reward.cards.forEach((id, i) => {
    const x = 372 + i * 216, y = 300, w = 192, h = 270;
    const hovered = inBox(ui, x, y, w, h);
    drawCard(ctx, x, y, w, h, { id, upgraded: false }, { glow: hovered, keyLabel: String(i + 1) });
    hit(x, y, w, h, 'rewardCard', i);
  });
  button(ctx, 580, 606, 200, 56, 'SKIP CARD', 'rewardSkip', null,
    { size: 19, hover: inBox(ui, 580, 606, 200, 56) });
  text(ctx, 'Your deck grows: ' + state.deck.length + ' cards', 680, 680, 16, '#9fb8c8', 'center', '700');
}

function drawRest(ctx, state, ui, t) {
  drawBackground(ctx, t, true);
  drawKeeper(ctx, 300, 540, t, 1.25);
  // little stove flame
  drawIcon(ctx, 'flame', 470, 470 + Math.sin(t * 7) * 4, 90, '#ff9c42');
  drawIcon(ctx, 'flame', 470, 486, 54, '#ffd166');
  panel(ctx, 580, 150, 560, 470);
  text(ctx, 'A DRY LANDING', 860, 205, 36, PALETTE.brassBright, 'center', '900');
  wrap(ctx, 'Rain hisses on the stove. For one quiet minute, the tower lets you choose.', 860, 248, 480, 19, '#e8f2f7', 27);
  if (!state.restMessage) {
    button(ctx, 640, 320, 440, 84, 'REST  ·  Heal ' + Math.round(state.maxHp * 0.32) + ' HP', 'restHeal', null,
      { primary: true, size: 23, hover: inBox(ui, 640, 320, 440, 84) });
    text(ctx, 'Current HP ' + state.hp + ' / ' + state.maxHp, 860, 428, 16, '#cfe8ef', 'center', '700');
    button(ctx, 640, 452, 440, 84, 'FORGE  ·  Upgrade a card', 'restUpgrade', null,
      { size: 23, hover: inBox(ui, 640, 452, 440, 84) });
    text(ctx, 'A random card becomes its + version, forever.', 860, 560, 16, '#cfe8ef', 'center', '700');
  } else {
    wrap(ctx, state.restMessage, 860, 350, 470, 23, '#ffffff', 33);
    button(ctx, 700, 470, 320, 68, 'CLIMB ON  →', 'leaveRoom', null,
      { primary: true, size: 23, hover: inBox(ui, 700, 470, 320, 68) });
  }
}

function drawShop(ctx, state, ui, t) {
  drawBackground(ctx, t, true);
  panel(ctx, 90, 84, 1100, 640);
  text(ctx, "THE DROWNED PEDDLER'S SHOP", 640, 128, 34, PALETTE.brassBright, 'center', '900');
  text(ctx, 'Cards, a relic, and one honest card removal. You hold ' + state.gold + ' gold.', 640, 164, 18, '#e8f2f7', 'center', '700');
  if (state.shop.removing) {
    text(ctx, 'Choose a card to feed to the sea (' + state.shop.removePrice + ' gold)', 640, 208, 22, '#ffffff', 'center', '900');
    const perRow = 6;
    state.deck.slice(0, 12).forEach((copy, i) => {
      const x = 170 + (i % perRow) * 160, y = 232 + Math.floor(i / perRow) * 196;
      const hovered = inBox(ui, x, y, 142, 184);
      drawCard(ctx, x, y, 142, 184, copy, { glow: hovered });
      hit(x, y, 142, 184, 'shopRemoveDeck', i);
    });
    button(ctx, 540, 640, 200, 54, 'CANCEL', 'shopRemoveCancel', null,
      { size: 19, hover: inBox(ui, 540, 640, 200, 54) });
    return;
  }
  state.shop.cards.forEach((item, i) => {
    const x = 140 + i * 212, y = 200, w = 188, h = 264;
    if (item.sold) {
      rr(ctx, x, y, w, h, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, 'SOLD', x + w / 2, y + h / 2, 30, '#94a3b8', 'center', '900');
    } else {
      const hovered = inBox(ui, x, y, w, h);
      drawCard(ctx, x, y, w, h, { id: item.id, upgraded: false }, { glow: hovered, affordable: state.gold >= item.price });
      hit(x, y, w, h, 'shopCard', i);
    }
    pill(ctx, x + w / 2, y + h + 28, item.sold ? '—' : item.price + ' gold',
      state.gold >= item.price && !item.sold ? '#6b4e10' : '#3a2c35', '#ffe9b0', 17);
  });
  // relic + removal column
  const rx = 1006;
  if (state.shop.relic) {
    rr(ctx, rx, 200, 160, 264, 14);
    ctx.fillStyle = '#241a40'; ctx.fill();
    ctx.strokeStyle = PALETTE.violet; ctx.lineWidth = 3; ctx.stroke();
    if (state.shop.relic.sold) {
      text(ctx, 'SOLD', rx + 80, 330, 28, '#94a3b8', 'center', '900');
    } else {
      drawIcon(ctx, RELICS[state.shop.relic.id].icon, rx + 80, 262, 74, '#e6dcff');
      wrap(ctx, RELICS[state.shop.relic.id].name, rx + 80, 322, 142, 19, '#ffffff', 24, 'center', '900');
      wrap(ctx, RELICS[state.shop.relic.id].text, rx + 80, 372, 140, 15, '#c8bce8', 20);
      hit(rx, 200, 160, 264, 'shopRelic');
    }
    pill(ctx, rx + 80, 492, state.shop.relic.sold ? '—' : state.shop.relic.price + ' gold', '#3a2c5c', '#e6dcff', 17);
  }
  button(ctx, 140, 580, 430, 62,
    state.shop.removed ? 'CARD REMOVED ✓' : 'REMOVE A CARD  ·  ' + state.shop.removePrice + ' gold',
    'shopRemoveMode', null,
    { size: 20, disabled: state.shop.removed || state.gold < state.shop.removePrice, hover: inBox(ui, 140, 580, 430, 62) });
  text(ctx, 'A thinner deck draws its best cards more often.', 355, 668, 15, '#9fb8c8', 'center', '700');
  button(ctx, 820, 580, 320, 62, 'LEAVE SHOP  →', 'leaveRoom', null,
    { primary: true, size: 22, hover: inBox(ui, 820, 580, 320, 62) });
}

function drawEvent(ctx, state, ui, t) {
  drawBackground(ctx, t, true);
  drawKeeper(ctx, 240, 540, t, 1.2);
  panel(ctx, 440, 130, 700, 520);
  drawIcon(ctx, 'wave', 790, 196, 58, PALETTE.violet);
  text(ctx, state.event.title.toUpperCase(), 790, 252, 31, PALETTE.brassBright, 'center', '900');
  wrap(ctx, state.event.body, 790, 296, 600, 20, '#e8f2f7', 29);
  if (!state.event.done) {
    state.event.choices.forEach((choice, i) => {
      const y = 372 + i * 84;
      button(ctx, 520, y, 540, 66, choice.label, 'eventChoice', i,
        { size: 21, hover: inBox(ui, 520, y, 540, 66) });
      text(ctx, choice.hint, 790, y + 78, 14, '#9fb8c8', 'center', '700');
    });
  } else {
    wrap(ctx, state.event.done, 790, 410, 580, 23, '#ffffff', 33);
    button(ctx, 630, 530, 320, 68, 'CLIMB ON  →', 'leaveRoom', null,
      { primary: true, size: 23, hover: inBox(ui, 630, 530, 320, 68) });
  }
}

// ---------- title and run end ----------

function drawTitle(ctx, state, ui, t) {
  drawBackground(ctx, t, false);
  // lighthouse with sweeping beam
  ctx.fillStyle = '#16293d';
  ctx.beginPath();
  ctx.moveTo(880, 800); ctx.lineTo(952, 210); ctx.lineTo(1068, 210); ctx.lineTo(1140, 800);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(214,69,65,0.75)';
  ctx.fillRect(934, 330, 152, 62); ctx.fillRect(912, 500, 196, 70); ctx.fillRect(892, 672, 236, 76);
  ctx.fillStyle = '#1c2b3d'; ctx.fillRect(942, 150, 136, 66);
  const sweep = Math.sin(t * 0.55) * 0.5;
  ctx.save();
  ctx.translate(1010, 182); ctx.rotate(sweep);
  const beam = ctx.createLinearGradient(0, 0, -720, 0);
  beam.addColorStop(0, 'rgba(255,214,120,0.5)'); beam.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-720, -95); ctx.lineTo(-720, 95); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(1010, 182, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd166'; ctx.fill();
  ctx.fillStyle = '#0d2c44'; ctx.fillRect(0, 742, VIEW_W, 58);
  ctx.strokeStyle = 'rgba(207,232,239,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = 756 + Math.sin(x / 44 + t * 2.4) * 4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  text(ctx, 'THE NINTH GALE', 420, 168, 76, '#ffffff', 'center', '900');
  text(ctx, 'a roguelike deckbuilder in a storm lighthouse', 420, 222, 24, PALETTE.brassBright, 'center', '800');
  drawKeeper(ctx, 150, 700, t, 1.35);
  const lines = [
    'Climb 10 landings of branching rooms: fights, elites,',
    'rest, shops and strange events, to the lamp room boss.',
    'Each turn: 3 Energy, draw 5 cards. Read enemy INTENTS,',
    'Block the big hits, splash foes Soaked, then strike',
    'with electric cards for bonus damage and stuns.',
    'Win cards, relics and gold. Build the deck that',
    'survives the Mother of Squalls.',
  ];
  lines.forEach((line, i) => text(ctx, line, 470, 292 + i * 34, 21, '#e8f2f7', 'center', '700'));
  // sample hand fanned under the pitch
  const sample = ['bucketSplash', 'sparkCoil', 'stormShutter'];
  sample.forEach((id, i) => {
    ctx.save();
    ctx.translate(296 + i * 140, 640);
    ctx.rotate((i - 1) * 0.07);
    drawCard(ctx, -72, -100, 144, 200, { id, upgraded: false }, {});
    ctx.restore();
  });
  button(ctx, 676, 560, 280, 72, 'BEGIN THE CLIMB', 'start', null,
    { primary: true, size: 24, hover: inBox(ui, 676, 560, 280, 72) });
  text(ctx, 'Mouse + keyboard · 1-9 play cards · Space ends turn · D deck · H help · M mute', 640, 772, 16, '#cfe8ef', 'center', '700');
}

function drawEnd(ctx, state, ui, t) {
  drawBackground(ctx, t, !state.victory);
  if (state.victory) {
    const glow = ctx.createRadialGradient(640, 300, 20, 640, 300, 480);
    glow.addColorStop(0, 'rgba(255,214,120,0.5)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawKeeper(ctx, 640, 470, t, 1.3);
  }
  panel(ctx, 250, 92, 780, 616);
  text(ctx, state.victory ? 'THE LAMP BURNS CLEAR!' : 'THE LIGHT GOES OUT',
    640, 152, 44, state.victory ? PALETTE.brassBright : '#ff9c9c', 'center', '900');
  text(ctx, state.victory
    ? 'The Mother of Squalls breaks apart. Ships will find the shore tonight.'
    : 'The storm keeps the tower this time, keeper. Landing ' + state.floor + ' of 10.',
  640, 198, 19, '#e8f2f7', 'center', '700');
  const stats = [
    ['Floor reached', state.floor + ' / 10'],
    ['Fights won', String(state.stats.fightsWon)],
    ['Elites beaten', String(state.stats.elitesWon)],
    ['Cards played', String(state.stats.cardsPlayed)],
    ['Gold held', String(state.gold)],
    ['Relics', String(state.relics.length)],
  ];
  stats.forEach(([label, value], i) => {
    const x = 400 + (i % 3) * 240, y = 258 + Math.floor(i / 3) * 74;
    text(ctx, value, x, y, 34, '#ffffff', 'center', '900');
    text(ctx, label.toUpperCase(), x, y + 30, 13, '#9fb8c8', 'center', '900');
  });
  text(ctx, 'FINAL DECK (' + state.deck.length + ' cards)', 640, 428, 19, PALETTE.brassBright, 'center', '900');
  const names = state.deck.map((c) => CARDS[c.id].name + (c.upgraded ? '+' : ''));
  const perCol = Math.ceil(names.length / 3);
  for (let col = 0; col < 3; col++) {
    names.slice(col * perCol, (col + 1) * perCol).forEach((name, i) => {
      text(ctx, '· ' + name, 360 + col * 250, 462 + i * 24, 15.5, '#d8e6ef', 'left', '700');
    });
  }
  pill(ctx, 640, 636, 'SCORE  ' + scoreRun(state), '#6b4e10', '#ffe9b0', 24);
  button(ctx, 990, 600, 220, 64, 'NEW RUN  [R]', 'newRun', null,
    { primary: true, size: 21, hover: inBox(ui, 990, 600, 220, 64) });
}

// ---------- overlays ----------

function drawDeckOverlay(ctx, state, ui) {
  ctx.fillStyle = 'rgba(4,10,18,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 110, 76, 1060, 648);
  text(ctx, 'YOUR DECK — ' + state.deck.length + ' cards', 640, 122, 32, PALETTE.brassBright, 'center', '900');
  text(ctx, 'Cards you win join here. Thinner decks draw their best cards more often.', 640, 156, 16, '#cfe8ef', 'center', '700');
  const sorted = state.deck.slice().sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  const perRow = 6;
  sorted.slice(0, 18).forEach((copy, i) => {
    const x = 170 + (i % perRow) * 160, y = 182 + Math.floor(i / perRow) * 182;
    drawCard(ctx, x, y, 142, 170, copy, {});
  });
  if (sorted.length > 18) text(ctx, '…and ' + (sorted.length - 18) + ' more', 640, 700, 16, '#9fb8c8', 'center', '700');
  button(ctx, 1086, 96, 56, 44, '✕', 'closeDeck', null, { size: 20, hover: inBox(ui, 1086, 96, 56, 44) });
}

function drawHelpOverlay(ctx, state, ui) {
  ctx.fillStyle = 'rgba(4,10,18,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 96, 700, 608);
  text(ctx, 'HOW TO KEEP THE LIGHT', 640, 148, 32, PALETTE.brassBright, 'center', '900');
  const rows = [
    ['Goal', 'Climb the branching tower map to landing 10 and defeat the Mother of Squalls.'],
    ['Turns', 'You get 3 Energy and draw 5 cards each turn. Unplayed cards are discarded.'],
    ['Intents', 'The bubble over each enemy shows its next move BEFORE you end your turn. Block the big attacks.'],
    ['Combo', 'Splash enemies Soaked, then electric cards (Spark Coil, Lightning Rod) hit far harder. Lightning Rod stuns a Soaked foe.'],
    ['Deck', 'Win 1 of 3 cards after fights, buy at shops, remove weak cards, upgrade at rest landings. Relics are permanent passives.'],
    ['Keys', '1-9 play a card · Space/Enter end turn · D view deck · H help · P pause · M mute · R new run (on end screen)'],
    ['Mouse', 'Click a glowing room, a card, then a target enemy if asked. Click END TURN when ready.'],
  ];
  rows.forEach(([label, body], i) => {
    const y = 206 + i * 66;
    text(ctx, label.toUpperCase(), 350, y, 16, PALETTE.brassBright, 'left', '900');
    wrap(ctx, body, 520, y - 8, 430, 16.5, '#e8f2f7', 22, 'left', '600');
  });
  button(ctx, 520, 640, 240, 52, 'BACK TO THE STORM', 'help', null,
    { primary: true, size: 18, hover: inBox(ui, 520, 640, 240, 52) });
}

function drawPauseOverlay(ctx, ui) {
  ctx.fillStyle = 'rgba(4,10,18,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', 640, 340, 54, '#ffffff', 'center', '900');
  text(ctx, 'The storm waits. Press P to resume.', 640, 396, 20, '#cfe8ef', 'center', '700');
  button(ctx, 520, 440, 240, 58, 'RESUME  [P]', 'pause', null,
    { primary: true, size: 20, hover: inBox(ui, 520, 440, 240, 58) });
}

// ---------- entry point ----------

export function render(ctx, state, ui, t) {
  hitboxes.length = 0;
  if (state.screen === 'title') drawTitle(ctx, state, ui, t);
  else if (state.screen === 'map') drawMap(ctx, state, ui, t);
  else if (state.screen === 'combat') drawCombat(ctx, state, ui, t);
  else if (state.screen === 'reward') drawReward(ctx, state, ui, t);
  else if (state.screen === 'rest') drawRest(ctx, state, ui, t);
  else if (state.screen === 'shop') drawShop(ctx, state, ui, t);
  else if (state.screen === 'event') drawEvent(ctx, state, ui, t);
  else if (state.screen === 'end') drawEnd(ctx, state, ui, t);
  if (state.screen !== 'title') drawTopBar(ctx, state, ui);
  // floating combat numbers
  for (const f of ui.floaters) {
    const alpha = Math.max(0, 1 - f.t / 1.15);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${f.size || 34}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,14,24,0.85)';
    const y = f.y - f.t * 74;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }
  if (ui.showDeck) drawDeckOverlay(ctx, state, ui);
  if (ui.showHelp) drawHelpOverlay(ctx, state, ui);
  if (ui.paused) drawPauseOverlay(ctx, ui);
}
