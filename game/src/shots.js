// Screenshot staging for The Ninth Gale. Each scene is reached by an
// autopilot playing the real engine (choosing rooms, playing cards,
// ending turns, taking rewards), never by compositing images. The boss
// scene searches seeds until the autopilot genuinely reaches the lamp
// room, which also proves the run can be climbed.

import { cardStats } from './cards-data.js';
import {
  chooseNode, endTurn, eventChoice, leaveRoom, newRun, pickReward,
  playCard, reachable, restChoice, shopBuyCard, shopBuyRelic, startRun,
} from './run-engine.js';

// One greedy combat turn: powers first, soak before electric, block when
// the shown intents would hurt, otherwise hit the weakest enemy.
export function botCombatTurn(state) {
  let guard = 0;
  while (state.screen === 'combat' && guard++ < 30) {
    const c = state.combat;
    const incoming = c.enemies
      .filter((e) => !e.dead && !e.stunned && e.intent.kind === 'attack')
      .reduce((sum, e) => sum + Math.max(0, e.intent.amount + e.might - e.weakened * 2) * (e.intent.hits || 1), 0);
    let bestI = -1, bestScore = 0, bestT = 0;
    c.hand.forEach((copy, i) => {
      const s = cardStats(copy);
      if (s.cost > c.energy) return;
      let score = 1;
      if (s.type === 'Power') score = 50;
      if (s.dmg) {
        const alive = c.enemies.filter((e) => !e.dead);
        let dmg = s.dmg * (s.hits || 1);
        if (s.electric && alive.some((e) => e.soaked > 0)) dmg += s.electric;
        if (s.aoe) dmg *= alive.length;
        score = dmg * 2 + (alive.some((e) => e.hp <= dmg) ? 40 : 0);
        if (s.electric && !alive.some((e) => e.soaked > 0)) score -= 8;
      }
      if (s.soak || s.soakAll) score = c.hand.some((h) => cardStats(h).electric) ? 35 : 12;
      if (s.block) score = incoming > c.playerBlock ? s.block * 2.2 : s.block * 0.4;
      if (s.draw) score = 18;
      if (s.gainEnergy) score = 30;
      if (s.heal) score = state.hp < state.maxHp * 0.6 ? 25 : 2;
      if (s.weaken) score += 10;
      if (score > bestScore) {
        bestScore = score; bestI = i;
        const alive = c.enemies.map((e, ti) => [e, ti]).filter(([e]) => !e.dead);
        let cand = alive;
        if (s.electric && alive.some(([e]) => e.soaked > 0)) cand = alive.filter(([e]) => e.soaked > 0);
        cand.sort((a, b) => a[0].hp - b[0].hp);
        bestT = cand[0][1];
      }
    });
    if (bestI < 0) break;
    if (!playCard(state, bestI, bestT)) break;
  }
  if (state.screen === 'combat') endTurn(state);
}

function botPickReward(state) {
  let bestI = 0, bestScore = -1;
  state.reward.cards.forEach((id, i) => {
    const s = cardStats({ id });
    const score = (s.dmg || 0) * 2 + (s.block || 0) + (s.electric || 0)
      + (s.type === 'Power' ? 15 : 0) + (s.draw || 0) * 6 - s.cost * 3;
    if (score > bestScore) { bestScore = score; bestI = i; }
  });
  pickReward(state, bestI);
}

function botChooseNode(state) {
  const options = reachable(state);
  let best = options[0], bestScore = -Infinity;
  for (const id of options) {
    const node = state.map.nodes[id];
    let score = state.rng() * 10;
    if (node.type === 'rest') score += state.hp < state.maxHp * 0.55 ? 60 : 5;
    if (node.type === 'elite') score += state.hp > state.maxHp * 0.7 ? 35 : -20;
    if (node.type === 'shop') score += state.gold > 90 ? 30 : 0;
    if (node.type === 'boss') score += 100;
    if (score > bestScore) { bestScore = score; best = id; }
  }
  chooseNode(state, best);
}

// Play until stop(state) is true or the run ends. Returns the state.
export function botPlayUntil(state, stop, maxSteps = 4000) {
  let steps = 0;
  while (state.screen !== 'end' && steps++ < maxSteps) {
    if (stop(state)) return state;
    if (state.screen === 'title') startRun(state);
    else if (state.screen === 'map') botChooseNode(state);
    else if (state.screen === 'combat') botCombatTurn(state);
    else if (state.screen === 'reward') botPickReward(state);
    else if (state.screen === 'rest') {
      restChoice(state, state.hp < state.maxHp * 0.6 ? 'heal' : 'upgrade');
      leaveRoom(state);
    } else if (state.screen === 'shop') {
      let bought = true;
      while (bought) {
        bought = false;
        for (let i = 0; i < state.shop.cards.length; i++) {
          if (!state.shop.cards[i].sold && state.gold >= state.shop.cards[i].price + 20) {
            shopBuyCard(state, i); bought = true;
          }
        }
        if (state.shop.relic && !state.shop.relic.sold && state.gold >= state.shop.relic.price) {
          shopBuyRelic(state); bought = true;
        }
      }
      leaveRoom(state);
    } else if (state.screen === 'event') {
      eventChoice(state, state.hp < state.maxHp * 0.5 ? 0 : 1);
      leaveRoom(state);
    } else break;
  }
  return state;
}

function stageCover(state) {
  // Climb to a mid-tower fight first, so the cover shows a grown deck.
  // Then splash an enemy Soaked and cycle a free draw card if dealt: the
  // frame keeps four readable cards in hand (ideally an electric one
  // waiting for the Soaked target), spent energy and a discard pile.
  botPlayUntil(state, (s) => s.screen === 'combat' && s.floor >= 3 && s.combat.turn === 1);
  if (state.screen !== 'combat') return;
  const soakIdx = state.combat.hand.findIndex((copy) => cardStats(copy).soak || cardStats(copy).soakAll);
  if (soakIdx >= 0) playCard(state, soakIdx, 0);
  const drawIdx = state.combat.hand.findIndex((copy) => cardStats(copy).cost === 0 && cardStats(copy).draw);
  if (drawIdx >= 0) playCard(state, drawIdx, 0);
  else {
    const blockIdx = state.combat.hand.findIndex((copy) => cardStats(copy).block);
    if (blockIdx >= 0 && state.combat.hand.length > 3) playCard(state, blockIdx, 0);
  }
}

function stageMap(state) {
  // Win the first fight and take the reward, so the map shows progress,
  // a visited room, glowing choices and a grown deck.
  botPlayUntil(state, (s) => s.screen === 'map' && s.stats.fightsWon >= 1);
}

function stageReward(state) {
  botPlayUntil(state, (s) => s.screen === 'reward');
}

function stageBoss(state) {
  let seed = state.seed;
  for (let attempt = 0; attempt < 80; attempt++) {
    const fresh = newRun(seed + attempt);
    botPlayUntil(fresh, (s) => s.screen === 'combat' && s.combat.nodeType === 'boss');
    if (fresh.screen === 'combat' && fresh.combat.nodeType === 'boss') {
      // Soak the boss and raise Block so the shot shows the combo live.
      const soakIdx = fresh.combat.hand.findIndex((copy) => cardStats(copy).soak || cardStats(copy).soakAll);
      if (soakIdx >= 0) playCard(fresh, soakIdx, 0);
      const blockIdx = fresh.combat.hand.findIndex((copy) => cardStats(copy).block);
      if (blockIdx >= 0) playCard(fresh, blockIdx, 0);
      Object.assign(state, fresh);
      return;
    }
  }
}

export function stageShot(state, name) {
  if (name === 'cover') stageCover(state);
  else if (name === 'map') stageMap(state);
  else if (name === 'reward') stageReward(state);
  else if (name === 'boss') stageBoss(state);
  state.fx.length = 0;
  return state;
}
