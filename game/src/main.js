// Boot and input for The Ninth Gale. Owns the canvas loop, mouse and
// keyboard, floating damage numbers and sound triggers; all game rules
// live in run-engine.js and all drawing in render.js.

import { VIEW_H, VIEW_W } from './config.js';
import { cardStats } from './cards-data.js';
import { intentText } from './enemies-data.js';
import {
  cardNeedsTarget, chooseNode, endTurn, eventChoice, leaveRoom, newRun,
  pickReward, playCard, reachable, restChoice, scoreRun, shopBuyCard,
  shopBuyRelic, shopRemoveCard, startRun,
} from './run-engine.js';
import { PLAYER_POS, enemySlot, hitboxes, render } from './render.js';
import { ensureAudio, isMuted, playFx, setMuted } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shot = params.get('shot');

let state = newRun(seed);
const ui = {
  mouseX: -100, mouseY: -100, selectedCard: -1,
  floaters: [], showDeck: false, showHelp: false, paused: false,
  muted: false,
};
if (shot) stageShot(state, shot);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function addFloater(x, y, text, color, size = 34, delay = 0) {
  ui.floaters.push({ x, y, text, color, size, t: -delay });
}

// Turn engine fx events into floating numbers and sounds. Enemy actions
// are staggered so a multi-hit intent lands hit by hit.
function drainFx() {
  let stagger = 0;
  for (const fx of state.fx) {
    playFx(fx);
    const enemyPos = fx.enemy !== undefined && state.combat
      ? enemySlot(fx.enemy, state.combat.enemies.length) : null;
    if (fx.type === 'damage' && enemyPos) {
      addFloater(enemyPos.x, enemyPos.y - 190, '-' + fx.hpLoss + (fx.electric ? ' ⚡' : ''),
        fx.electric ? '#ffe45e' : '#ff8c7a', fx.electric ? 44 : 38);
    } else if (fx.type === 'playerHit') {
      addFloater(PLAYER_POS.x + 30, PLAYER_POS.y - 210, fx.hpLoss > 0 ? '-' + fx.hpLoss : 'BLOCKED',
        fx.hpLoss > 0 ? '#ff6b6b' : '#bfe3ff', 38, stagger);
      stagger += 0.28;
    } else if (fx.type === 'block') {
      addFloater(PLAYER_POS.x - 60, PLAYER_POS.y - 230, '+' + fx.amount + ' Block', '#bfe3ff', 28);
    } else if (fx.type === 'soak' && enemyPos) {
      addFloater(enemyPos.x, enemyPos.y - 230, 'Soaked +' + fx.amount, '#4cc9f0', 28);
    } else if (fx.type === 'heal') {
      addFloater(PLAYER_POS.x, PLAYER_POS.y - 240, '+' + fx.amount + ' HP', '#7bd88a', 32);
    } else if (fx.type === 'card') {
      addFloater(640, 500, fx.name, '#ffe9b0', 30);
    } else if (fx.type === 'kill' && enemyPos) {
      addFloater(enemyPos.x, enemyPos.y - 150, 'DISSOLVED', '#cfe8ef', 32);
    } else if (fx.type === 'stunned' && enemyPos) {
      addFloater(enemyPos.x, enemyPos.y - 240, 'STUNNED', '#ffe45e', 32, stagger);
      stagger += 0.28;
    } else if (fx.type === 'buff' && enemyPos) {
      addFloater(enemyPos.x, enemyPos.y - 240, 'MIGHT UP', '#c8a8ff', 28, stagger);
      stagger += 0.28;
    } else if (fx.type === 'debuff') {
      addFloater(PLAYER_POS.x, PLAYER_POS.y - 250, 'CURSED', '#ffb0b0', 30, stagger);
      stagger += 0.28;
    } else if (fx.type === 'enemyBlock' && enemyPos) {
      addFloater(enemyPos.x, enemyPos.y - 240, '+' + fx.amount + ' Block', '#bfe3ff', 28, stagger);
      stagger += 0.28;
    } else if (fx.type === 'energy') {
      addFloater(92, 590, '+' + fx.amount + ' Energy', '#ffe45e', 28);
    }
  }
  state.fx.length = 0;
  const last = state.log[state.log.length - 1];
  if (last) announce(last);
}

function tryPlayCard(handIndex) {
  const c = state.combat;
  if (!c) return;
  const copy = c.hand[handIndex];
  if (!copy) return;
  const s = cardStats(copy);
  const alive = c.enemies.filter((e) => !e.dead);
  if (cardNeedsTarget(s) && alive.length > 1 && s.cost <= c.energy) {
    ui.selectedCard = ui.selectedCard === handIndex ? -1 : handIndex;
    announce(s.name + ': choose a target enemy.');
    return;
  }
  ui.selectedCard = -1;
  playCard(state, handIndex, c.enemies.findIndex((e) => !e.dead));
}

function dispatch(action, data) {
  ensureAudio();
  if (ui.paused && action !== 'pause') return;
  if (ui.showHelp && action !== 'help') return;
  if (ui.showDeck && action !== 'closeDeck' && action !== 'deckView') return;
  switch (action) {
    case 'start': startRun(state); break;
    case 'node': chooseNode(state, data); break;
    case 'card': tryPlayCard(data); break;
    case 'enemy':
      if (ui.selectedCard >= 0) {
        const idx = ui.selectedCard;
        ui.selectedCard = -1;
        playCard(state, idx, data);
      }
      break;
    case 'endTurn': ui.selectedCard = -1; endTurn(state); break;
    case 'rewardCard': pickReward(state, data); break;
    case 'rewardSkip': pickReward(state, -1); break;
    case 'restHeal': restChoice(state, 'heal'); break;
    case 'restUpgrade': restChoice(state, 'upgrade'); break;
    case 'leaveRoom': leaveRoom(state); break;
    case 'shopCard': shopBuyCard(state, data); break;
    case 'shopRelic': shopBuyRelic(state); break;
    case 'shopRemoveMode': if (state.shop) state.shop.removing = true; break;
    case 'shopRemoveCancel': if (state.shop) state.shop.removing = false; break;
    case 'shopRemoveDeck': shopRemoveCard(state, data); break;
    case 'eventChoice': eventChoice(state, data); break;
    case 'newRun': state = newRun(seed + Math.floor(Math.random() * 100000)); startRun(state); break;
    case 'deckView': ui.showDeck = !ui.showDeck; break;
    case 'closeDeck': ui.showDeck = false; break;
    case 'help': ui.showHelp = !ui.showHelp; break;
    case 'pause': ui.paused = !ui.paused; break;
    case 'mute': ui.muted = !ui.muted; setMuted(ui.muted); break;
    default: break;
  }
  drainFx();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const pos = canvasPos(event);
  ui.mouseX = pos.x; ui.mouseY = pos.y;
});

canvas.addEventListener('click', (event) => {
  const pos = canvasPos(event);
  ui.mouseX = pos.x; ui.mouseY = pos.y;
  // Topmost hitbox wins: overlays register last, cards after piles.
  for (let i = hitboxes.length - 1; i >= 0; i--) {
    const box = hitboxes[i];
    if (pos.x >= box.x && pos.x <= box.x + box.w && pos.y >= box.y && pos.y <= box.y + box.h) {
      dispatch(box.action, box.data);
      return;
    }
  }
  if (ui.selectedCard >= 0) ui.selectedCard = -1;
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'm' || key === 'M') { dispatch('mute'); return; }
  if (key === 'h' || key === 'H' || key === '?') { dispatch('help'); return; }
  if (key === 'p' || key === 'P') { dispatch('pause'); return; }
  if (key === 'd' || key === 'D') { dispatch('deckView'); return; }
  if (key === 'Escape') {
    ui.selectedCard = -1; ui.showDeck = false; ui.showHelp = false;
    return;
  }
  if (ui.paused || ui.showHelp || ui.showDeck) return;
  ensureAudio();
  if (state.screen === 'title' && (key === 'Enter' || key === ' ')) { event.preventDefault(); dispatch('start'); return; }
  if (state.screen === 'end' && (key === 'r' || key === 'R' || key === 'Enter')) { dispatch('newRun'); return; }
  if (state.screen === 'combat') {
    if (key === ' ' || key === 'Enter') { event.preventDefault(); dispatch('endTurn'); return; }
    const n = Number(key);
    if (n >= 1 && n <= 9) tryPlayCard(n - 1);
    drainFx();
    return;
  }
  if (state.screen === 'reward') {
    const n = Number(key);
    if (n >= 1 && n <= 3) dispatch('rewardCard', n - 1);
    if (key === 's' || key === 'S') dispatch('rewardSkip');
    return;
  }
  if ((state.screen === 'rest' || state.screen === 'shop' || state.screen === 'event')
    && (key === 'Enter' || key === ' ')) {
    event.preventDefault();
    if (state.screen === 'rest' && !state.restMessage) dispatch('restHeal');
    else if (state.screen === 'event' && !state.event.done) dispatch('eventChoice', 0);
    else dispatch('leaveRoom');
  }
});

let lastTime = performance.now();
let shotFrames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!ui.paused) {
    for (const f of ui.floaters) f.t += dt;
    ui.floaters = ui.floaters.filter((f) => f.t < 1.2);
    if (state.combat) {
      for (const enemy of state.combat.enemies) {
        enemy.flash = Math.max(0, enemy.flash - dt * 3.2);
        enemy.shake = Math.max(0, enemy.shake - dt * 2.6);
      }
    }
  }
  render(ctx, state, ui, now / 1000);
  if (shot && ++shotFrames === 24) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test and playtest hook: read-only snapshot plus live hitboxes.
window.__gale = {
  get state() { return state; },
  hitboxes: () => hitboxes.map((b) => ({ ...b })),
  snapshot() {
    const c = state.combat;
    return {
      screen: state.screen, hp: state.hp, maxHp: state.maxHp, gold: state.gold,
      floor: state.floor, deck: state.deck.length, relics: state.relics.slice(),
      score: scoreRun(state), victory: state.victory,
      reachable: state.screen === 'map' ? reachable(state) : [],
      energy: c ? c.energy : null,
      hand: c ? c.hand.map((copy) => cardStats(copy).name) : [],
      drawPile: c ? c.drawPile.length : null,
      discard: c ? c.discard.length : null,
      playerBlock: c ? c.playerBlock : null,
      enemies: c ? c.enemies.map((e) => ({
        name: e.name, hp: e.hp, maxHp: e.maxHp, soaked: e.soaked,
        intent: e.stunned ? 'STUNNED' : intentText(e.intent, e), dead: e.dead,
      })) : [],
      reward: state.reward ? state.reward.cards.slice() : null,
      log: state.log.slice(),
    };
  },
};
