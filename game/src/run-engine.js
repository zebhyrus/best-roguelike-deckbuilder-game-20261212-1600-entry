// Run engine for The Ninth Gale: the whole roguelike loop as pure logic
// with no DOM, so Node tests can autopilot thousands of runs and the
// browser only has to draw state and forward clicks. Screens: title, map,
// combat, reward, rest, shop, event, end. Every action appends visual fx
// events (damage numbers, flashes, sounds) that the renderer drains.

import { RUN } from './config.js';
import { makeRng, pick, randInt, shuffle, weightedPick } from './random.js';
import { CARDS, RELICS, REWARD_POOL, STARTER_DECK, cardStats } from './cards-data.js';
import { ENCOUNTERS, ENEMIES } from './enemies-data.js';
import { availableNodes, generateTowerMap } from './tower-map.js';

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'title',
    hp: RUN.playerMaxHp, maxHp: RUN.playerMaxHp, gold: RUN.startGold,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false })),
    relics: [], map: generateTowerMap(rng), currentId: null, floor: 0,
    combat: null, reward: null, shop: null, event: null, restMessage: '',
    log: ['The lamp is lit. Climb, keeper.'], fx: [],
    stats: { kills: 0, cardsPlayed: 0, fightsWon: 0, elitesWon: 0, goldEarned: 0 },
    victory: false, muted: false, paused: false, help: false,
  };
}

export function startRun(state) {
  if (state.screen === 'title') state.screen = 'map';
}

export function hasRelic(state, id) { return state.relics.includes(id); }

function say(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

function gainGold(state, amount) {
  state.gold += amount;
  if (amount > 0) state.stats.goldEarned += amount;
}

function heal(state, amount) {
  const before = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + amount);
  return state.hp - before;
}

export function scoreRun(state) {
  return state.floor * 120 + state.stats.kills * 30 + state.stats.elitesWon * 150
    + state.gold + Math.max(0, state.hp) * 2 + state.deck.length * 5
    + (state.victory ? 600 : 0);
}

// ---------- map travel ----------

export function reachable(state) {
  return availableNodes(state.map, state.currentId);
}

export function chooseNode(state, nodeId) {
  if (state.screen !== 'map' || !reachable(state).includes(nodeId)) return false;
  const node = state.map.nodes[nodeId];
  node.visited = true;
  state.currentId = nodeId;
  state.floor = node.row + 1;
  state.fx.push({ type: 'travel' });
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    startCombat(state, node.type);
  } else if (node.type === 'rest') {
    state.screen = 'rest'; state.restMessage = '';
    say(state, 'A dry landing. The lamp steadies.');
  } else if (node.type === 'shop') {
    openShop(state);
  } else if (node.type === 'event') {
    openEvent(state);
  }
  return true;
}

function backToMap(state) {
  state.combat = null; state.reward = null; state.shop = null; state.event = null;
  state.screen = 'map';
}

// ---------- combat ----------

function makeEnemy(state, id, nodeType) {
  const def = ENEMIES[id];
  let hp = randInt(state.rng, def.hp[0], def.hp[1]) + Math.max(0, state.floor - 1);
  if (nodeType === 'elite') hp = Math.round(hp * 1.4);
  return {
    id, kind: def.kind, name: def.name, boss: !!def.boss, scale: def.scale,
    hp, maxHp: hp, block: 0, soaked: hasRelic(state, 'copperCoil') ? 1 : 0,
    weakened: 0, might: nodeType === 'elite' ? 2 : 0,
    intentIdx: randInt(state.rng, 0, def.pattern.length - 1),
    intent: null, stunned: false, flash: 0, shake: 0, dead: false,
  };
}

function rollIntent(enemy) {
  const def = ENEMIES[enemy.id];
  enemy.intent = def.pattern[enemy.intentIdx % def.pattern.length];
  enemy.intentIdx += 1;
}

export function startCombat(state, nodeType) {
  const tier = nodeType === 'boss' ? 'boss'
    : nodeType === 'elite' ? 'elite'
    : state.floor <= 3 ? 'early' : state.floor <= 6 ? 'mid' : 'late';
  const pack = pick(state.rng, ENCOUNTERS[tier]);
  const enemies = pack.map((id) => makeEnemy(state, id, nodeType));
  enemies.forEach(rollIntent);
  state.combat = {
    nodeType, enemies, turn: 0,
    drawPile: shuffle(state.rng, state.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaustPile: [],
    energy: 0, maxEnergy: RUN.energyPerTurn, playerBlock: 0,
    powers: { electricBonus: 0, blockPerTurn: 0, extraDraw: 0, might: 0 },
    playerWeak: 0, playerFrail: 0, busy: false,
  };
  state.screen = 'combat';
  say(state, nodeType === 'boss' ? 'The Mother of Squalls fills the lamp room!'
    : nodeType === 'elite' ? 'An elite horror blocks the stairs!' : 'Something wet climbs toward the light.');
  beginPlayerTurn(state);
}

export function drawCards(state, count) {
  const c = state.combat;
  for (let i = 0; i < count; i++) {
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = shuffle(state.rng, c.discard);
      c.discard = [];
      say(state, 'Discard shuffled back into the deck.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discard.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(state) {
  const c = state.combat;
  c.turn += 1;
  c.playerBlock = 0;
  c.energy = c.maxEnergy + (c.turn === 1 && hasRelic(state, 'thickGloves') ? 1 : 0);
  if (c.powers.blockPerTurn) gainBlock(state, c.powers.blockPerTurn, true);
  const draw = RUN.handSize + c.powers.extraDraw
    + (c.turn === 1 && hasRelic(state, 'seaglassLens') ? 1 : 0);
  drawCards(state, draw);
  state.fx.push({ type: 'turn' });
}

function gainBlock(state, amount, ignoreFrail = false) {
  const c = state.combat;
  const gained = !ignoreFrail && c.playerFrail > 0 ? Math.floor(amount / 2) : amount;
  c.playerBlock += gained;
  state.fx.push({ type: 'block', amount: gained });
  return gained;
}

function damageEnemy(state, enemy, raw, electric = false) {
  if (enemy.dead || raw <= 0) return 0;
  let amount = raw;
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked; amount -= blocked;
  enemy.hp -= amount;
  enemy.flash = 1; enemy.shake = 1;
  state.fx.push({ type: 'damage', enemy: state.combat.enemies.indexOf(enemy), amount: raw, hpLoss: amount, electric });
  if (enemy.hp <= 0) {
    enemy.hp = 0; enemy.dead = true;
    state.stats.kills += 1;
    state.fx.push({ type: 'kill', enemy: state.combat.enemies.indexOf(enemy), name: enemy.name });
    say(state, enemy.name + ' dissolves into spray.');
  }
  return amount;
}

export function cardNeedsTarget(stats) {
  return !stats.aoe && (stats.dmg || stats.soak || stats.weaken) && !stats.soakAll;
}

export function playCard(state, handIndex, targetIndex = 0) {
  const c = state.combat;
  if (state.screen !== 'combat' || !c || c.busy) return false;
  const copy = c.hand[handIndex];
  if (!copy) return false;
  const s = cardStats(copy);
  if (s.cost > c.energy) { state.fx.push({ type: 'deny' }); return false; }
  let target = c.enemies[targetIndex];
  if (!target || target.dead) target = c.enemies.find((e) => !e.dead);
  c.energy -= s.cost;
  c.hand.splice(handIndex, 1);
  state.stats.cardsPlayed += 1;
  state.fx.push({ type: 'card', name: s.name, cardType: s.type, icon: s.icon });

  const targets = s.aoe ? c.enemies.filter((e) => !e.dead) : (target ? [target] : []);
  if (s.soak && target) { target.soaked += s.soak; state.fx.push({ type: 'soak', enemy: c.enemies.indexOf(target), amount: s.soak }); }
  if (s.soakAll) for (const e of c.enemies) if (!e.dead) { e.soaked += s.soakAll; state.fx.push({ type: 'soak', enemy: c.enemies.indexOf(e), amount: s.soakAll }); }
  if (s.dmg) {
    for (const e of targets) {
      for (let h = 0; h < (s.hits || 1); h++) {
        if (e.dead) break;
        let dmg = s.dmg + c.powers.might - (c.playerWeak > 0 ? 2 : 0);
        let electricHit = false;
        if (s.electric && e.soaked > 0) {
          dmg += s.electric + c.powers.electricBonus + (hasRelic(state, 'stormJar') ? 2 : 0);
          e.soaked -= 1; electricHit = true;
          if (s.stunSoaked && !e.boss) { e.stunned = true; say(state, e.name + ' is STUNNED by the charge!'); }
          else if (s.stunSoaked && e.boss) say(state, 'The Mother shrugs off the stun.');
        }
        damageEnemy(state, e, Math.max(0, dmg), electricHit);
      }
    }
  }
  if (s.weaken) for (const e of (s.aoe ? targets : [target])) if (e && !e.dead) e.weakened += s.weaken;
  if (s.block) gainBlock(state, s.block);
  if (s.heal) { const healed = heal(state, s.heal); state.fx.push({ type: 'heal', amount: healed }); }
  if (s.gainEnergy) { c.energy += s.gainEnergy; state.fx.push({ type: 'energy', amount: s.gainEnergy }); }
  if (s.power) { c.powers[s.power] += s.powerAmt; say(state, s.name + ' hums with storm power.'); }
  if (s.draw) drawCards(state, s.draw);

  if (s.exhaust || s.type === 'Power') c.exhaustPile.push(copy);
  else c.discard.push(copy);

  if (c.enemies.every((e) => e.dead)) winCombat(state);
  return true;
}

export function endTurn(state) {
  const c = state.combat;
  if (state.screen !== 'combat' || !c || c.busy) return false;
  c.discard.push(...c.hand);
  c.hand = [];
  if (c.playerWeak > 0) c.playerWeak -= 1;
  if (c.playerFrail > 0) c.playerFrail -= 1;
  state.fx.push({ type: 'endTurn' });
  // Enemies act on the intents the player has been reading.
  for (const enemy of c.enemies) {
    if (enemy.dead) continue;
    enemy.block = 0;
    if (enemy.stunned) {
      enemy.stunned = false;
      say(state, enemy.name + ' crackles, stunned, and loses its turn.');
      state.fx.push({ type: 'stunned', enemy: c.enemies.indexOf(enemy) });
    } else {
      const intent = enemy.intent;
      if (intent.kind === 'attack') {
        for (let h = 0; h < (intent.hits || 1); h++) {
          const raw = Math.max(0, intent.amount + enemy.might - enemy.weakened * 2);
          const blocked = Math.min(c.playerBlock, raw);
          c.playerBlock -= blocked;
          const loss = raw - blocked;
          state.hp -= loss;
          state.fx.push({ type: 'playerHit', enemy: c.enemies.indexOf(enemy), amount: raw, hpLoss: loss });
        }
      } else if (intent.kind === 'buff') {
        enemy.might += intent.amount;
        state.fx.push({ type: 'buff', enemy: c.enemies.indexOf(enemy) });
        say(state, enemy.name + ' gathers strength (+' + intent.amount + ' Might).');
      } else if (intent.kind === 'debuff') {
        if (/Frail/.test(intent.label || '')) c.playerFrail += 1;
        else c.playerWeak += 1;
        state.fx.push({ type: 'debuff', enemy: c.enemies.indexOf(enemy) });
        say(state, enemy.name + ': ' + (intent.label || 'a curse settles on you') + '.');
      } else if (intent.kind === 'defend') {
        enemy.block += intent.amount;
        state.fx.push({ type: 'enemyBlock', enemy: c.enemies.indexOf(enemy), amount: intent.amount });
      }
    }
    if (enemy.weakened > 0) enemy.weakened -= 1;
    if (enemy.soaked > 0) enemy.soaked -= 1;
    rollIntent(enemy);
    if (state.hp <= 0) { loseRun(state); return true; }
  }
  beginPlayerTurn(state);
  return true;
}

function rollRewardCards(state, count) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 60) {
    const rarity = weightedPick(state.rng, [
      { value: 'common', weight: 55 }, { value: 'uncommon', weight: 33 }, { value: 'rare', weight: 12 },
    ]);
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !out.includes(id));
    if (pool.length) out.push(pick(state.rng, pool));
  }
  return out;
}

function randomRelic(state) {
  const pool = Object.keys(RELICS).filter((id) => !hasRelic(state, id));
  return pool.length ? pick(state.rng, pool) : null;
}

export function grantRelic(state, id) {
  if (!id || hasRelic(state, id)) return;
  state.relics.push(id);
  if (id === 'anchorCharm') { state.maxHp += 10; heal(state, 10); }
  say(state, 'Relic gained: ' + RELICS[id].name + '.');
  state.fx.push({ type: 'relic', name: RELICS[id].name });
}

function winCombat(state) {
  const c = state.combat;
  state.stats.fightsWon += 1;
  if (c.nodeType === 'elite') state.stats.elitesWon += 1;
  if (hasRelic(state, 'dryMatches')) heal(state, 3);
  if (c.nodeType === 'boss') {
    state.victory = true;
    state.screen = 'end';
    state.fx.push({ type: 'victory' });
    say(state, 'The lamp burns clear. The storm breaks.');
    return;
  }
  let gold = randInt(state.rng, 14, 26) + state.floor * 2 + (c.nodeType === 'elite' ? 30 : 0);
  if (hasRelic(state, 'brassCompass')) gold += 12;
  gainGold(state, gold);
  state.reward = {
    cards: rollRewardCards(state, 3), gold,
    relic: c.nodeType === 'elite' ? randomRelic(state) : null,
    elite: c.nodeType === 'elite',
  };
  if (state.reward.relic) grantRelic(state, state.reward.relic);
  state.screen = 'reward';
  state.fx.push({ type: 'reward' });
}

function loseRun(state) {
  state.hp = 0;
  state.victory = false;
  state.screen = 'end';
  state.fx.push({ type: 'defeat' });
  say(state, 'The light goes out on landing ' + state.floor + '.');
}

export function pickReward(state, index) {
  if (state.screen !== 'reward' || !state.reward) return false;
  if (index >= 0 && state.reward.cards[index]) {
    const id = state.reward.cards[index];
    state.deck.push({ id, upgraded: false });
    say(state, CARDS[id].name + ' joins your deck (' + state.deck.length + ' cards).');
    state.fx.push({ type: 'cardGained', name: CARDS[id].name });
  } else {
    say(state, 'You leave the cards to the gulls.');
  }
  backToMap(state);
  return true;
}

// ---------- rest, shop, event ----------

export function restChoice(state, choice) {
  if (state.screen !== 'rest' || state.restMessage) return false;
  if (choice === 'heal') {
    const healed = heal(state, Math.round(state.maxHp * RUN.healFractionAtRest));
    state.restMessage = 'You dry your coat by the lamp and heal ' + healed + ' HP.';
    state.fx.push({ type: 'heal', amount: healed });
  } else {
    const candidates = state.deck.filter((c) => !c.upgraded);
    if (!candidates.length) { state.restMessage = 'Every card already shines. Nothing to upgrade.'; return true; }
    const copy = pick(state.rng, candidates);
    copy.upgraded = true;
    state.restMessage = CARDS[copy.id].name + ' is reforged into ' + CARDS[copy.id].name + '+.';
    state.fx.push({ type: 'upgrade', name: CARDS[copy.id].name });
  }
  return true;
}

export function leaveRoom(state) {
  if (!['rest', 'shop', 'event'].includes(state.screen)) return false;
  backToMap(state);
  return true;
}

function shopPrice(state, base) {
  return hasRelic(state, 'luckyBuoy') ? Math.round(base * 0.75) : base;
}

function openShop(state) {
  const cards = rollRewardCards(state, 4).map((id) => ({
    id, sold: false,
    price: shopPrice(state, CARDS[id].rarity === 'rare' ? 140 : CARDS[id].rarity === 'uncommon' ? 85 : 50),
  }));
  const relicId = randomRelic(state);
  state.shop = {
    cards, removing: false,
    relic: relicId ? { id: relicId, price: shopPrice(state, 150), sold: false } : null,
    removePrice: shopPrice(state, RUN.cardRemovePrice), removed: false,
  };
  state.screen = 'shop';
  say(state, 'A drowned peddler rows up to the landing.');
}

export function shopBuyCard(state, index) {
  const item = state.shop && state.shop.cards[index];
  if (!item || item.sold || state.gold < item.price) { state.fx.push({ type: 'deny' }); return false; }
  state.gold -= item.price; item.sold = true;
  state.deck.push({ id: item.id, upgraded: false });
  say(state, 'Bought ' + CARDS[item.id].name + '.');
  state.fx.push({ type: 'buy' });
  return true;
}

export function shopBuyRelic(state) {
  const item = state.shop && state.shop.relic;
  if (!item || item.sold || state.gold < item.price) { state.fx.push({ type: 'deny' }); return false; }
  state.gold -= item.price; item.sold = true;
  grantRelic(state, item.id);
  state.fx.push({ type: 'buy' });
  return true;
}

export function shopRemoveCard(state, deckIndex) {
  const shop = state.shop;
  if (!shop || shop.removed || state.gold < shop.removePrice || !state.deck[deckIndex]) {
    state.fx.push({ type: 'deny' }); return false;
  }
  state.gold -= shop.removePrice; shop.removed = true; shop.removing = false;
  const [gone] = state.deck.splice(deckIndex, 1);
  say(state, CARDS[gone.id].name + ' is fed to the sea. Deck: ' + state.deck.length + '.');
  state.fx.push({ type: 'buy' });
  return true;
}

const EVENTS = [
  {
    title: 'The Sunken Chapel Bell',
    body: 'A bronze bell hangs in a flooded stairwell. Ringing it might wake something kind, or something hungry.',
    choices: [
      { label: 'Ring it softly', hint: 'Heal 12 HP' },
      { label: 'Pry out the clapper', hint: 'Gain 45 gold, lose 6 HP' },
      { label: 'Leave it silent', hint: 'Nothing happens' },
    ],
  },
  {
    title: 'A Gull With a Brass Key',
    body: 'A huge gull guards a key and watches your pockets. It clearly wants a trade.',
    choices: [
      { label: 'Trade 30 gold', hint: 'Gain a random relic' },
      { label: 'Offer a card instead', hint: 'Lose a random card, gain 60 gold' },
      { label: 'Shoo it away', hint: 'Nothing happens' },
    ],
  },
  {
    title: 'The Oil Cache',
    body: 'Sealed tins of lamp oil, still dry. Enough to feel strong, or to sell at the next landing.',
    choices: [
      { label: 'Drink the tonic tin', hint: '+6 Max HP and heal 6' },
      { label: 'Sell the cache', hint: 'Gain 55 gold' },
      { label: 'Sharpen cards on the whetstone', hint: 'Upgrade a random card' },
    ],
  },
  {
    title: 'Writing on the Wet Wall',
    body: 'Chalk arrows point up, then down, then up again. A previous keeper left one clear word: CHOOSE.',
    choices: [
      { label: 'Study the arrows', hint: 'Add a rare card to your deck' },
      { label: 'Rest under the writing', hint: 'Heal 16 HP' },
      { label: 'Scrub it clean', hint: 'Gain 35 gold' },
    ],
  },
];

function openEvent(state) {
  const def = pick(state.rng, EVENTS);
  state.event = { ...def, done: '', index: EVENTS.indexOf(def) };
  state.screen = 'event';
}

export function eventChoice(state, index) {
  const ev = state.event;
  if (state.screen !== 'event' || !ev || ev.done) return false;
  const key = ev.index * 10 + index;
  if (key === 0) ev.done = 'Warmth spreads through you. Healed ' + heal(state, 12) + ' HP.';
  else if (key === 1) { state.hp = Math.max(1, state.hp - 6); gainGold(state, 45); ev.done = 'The clapper is solid brass. +45 gold, -6 HP.'; }
  else if (key === 10) {
    if (state.gold >= 30) { state.gold -= 30; const r = randomRelic(state); grantRelic(state, r); ev.done = r ? 'The gull drops its treasure: ' + RELICS[r].name + '.' : 'The gull had nothing left. Gold gone.'; }
    else ev.done = 'The gull laughs at your empty pockets.';
  } else if (key === 11) {
    const i = randInt(state.rng, 0, state.deck.length - 1);
    const [gone] = state.deck.splice(i, 1);
    gainGold(state, 60);
    ev.done = 'The gull flies off with ' + CARDS[gone.id].name + '. +60 gold.';
  } else if (key === 20) { state.maxHp += 6; heal(state, 6); ev.done = 'It burns clean and bright. +6 Max HP.'; }
  else if (key === 21) { gainGold(state, 55); ev.done = 'A passing boat pays well. +55 gold.'; }
  else if (key === 22) {
    const candidates = state.deck.filter((c) => !c.upgraded);
    if (candidates.length) { const copy = pick(state.rng, candidates); copy.upgraded = true; ev.done = CARDS[copy.id].name + ' becomes ' + CARDS[copy.id].name + '+.'; }
    else ev.done = 'Every edge already gleams.';
  } else if (key === 30) {
    const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare');
    const id = pick(state.rng, rares);
    state.deck.push({ id, upgraded: false });
    ev.done = 'The arrows were a lesson. ' + CARDS[id].name + ' joins your deck.';
  } else if (key === 31) ev.done = 'You sleep dry for once. Healed ' + heal(state, 16) + ' HP.';
  else if (key === 32) { gainGold(state, 35); ev.done = 'Behind the chalk: a keeper cache. +35 gold.'; }
  else ev.done = 'The storm moves on. So do you.';
  state.fx.push({ type: 'event' });
  return true;
}
