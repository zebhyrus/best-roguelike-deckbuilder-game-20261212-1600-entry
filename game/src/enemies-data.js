// Enemy roster for The Ninth Gale. Each creature is an original storm-tower
// pest drawn from shapes in render.js, with an intent pattern the player
// reads before ending the turn: attack, buff, debuff or defend. Patterns
// cycle, so a careful keeper can plan around the big hit.

export const ENEMIES = {
  brineImp: {
    name: 'Brine Imp', hp: [20, 26], kind: 'imp', scale: 1,
    pattern: [
      { kind: 'attack', amount: 6 },
      { kind: 'attack', amount: 8 },
      { kind: 'debuff', amount: 1, label: 'Weakens you' },
    ],
  },
  gullRaider: {
    name: 'Gull Raider', hp: [18, 24], kind: 'gull', scale: 1,
    pattern: [
      { kind: 'attack', amount: 5, hits: 2 },
      { kind: 'buff', amount: 2, label: '+2 Might' },
      { kind: 'attack', amount: 9 },
    ],
  },
  rustCrab: {
    name: 'Rust Crab', hp: [30, 38], kind: 'crab', scale: 1.1,
    pattern: [
      { kind: 'defend', amount: 8 },
      { kind: 'attack', amount: 10 },
      { kind: 'attack', amount: 7 },
    ],
  },
  kelpWraith: {
    name: 'Kelp Wraith', hp: [26, 34], kind: 'wraith', scale: 1.05,
    pattern: [
      { kind: 'debuff', amount: 1, label: 'Frail: your Block halved' },
      { kind: 'attack', amount: 11 },
      { kind: 'attack', amount: 7 },
    ],
  },
  drownedBell: {
    name: 'Drowned Bell', hp: [36, 44], kind: 'bell', scale: 1.15,
    pattern: [
      { kind: 'attack', amount: 8 },
      { kind: 'buff', amount: 3, label: '+3 Might' },
      { kind: 'attack', amount: 13 },
      { kind: 'defend', amount: 10 },
    ],
  },
  stormEel: {
    name: 'Storm Eel', hp: [24, 30], kind: 'eel', scale: 1,
    pattern: [
      { kind: 'attack', amount: 7 },
      { kind: 'attack', amount: 6, hits: 2 },
      { kind: 'debuff', amount: 1, label: 'Weakens you' },
    ],
  },
  lanternMoth: {
    name: 'Lantern Moth', hp: [22, 28], kind: 'moth', scale: 1,
    pattern: [
      { kind: 'buff', amount: 2, label: '+2 Might' },
      { kind: 'attack', amount: 10 },
      { kind: 'attack', amount: 6, hits: 2 },
    ],
  },
  motherOfSqualls: {
    name: 'Mother of Squalls', hp: [112, 112], kind: 'boss', scale: 1.34, boss: true,
    pattern: [
      { kind: 'attack', amount: 12 },
      { kind: 'debuff', amount: 1, label: 'Frail: your Block halved' },
      { kind: 'attack', amount: 8, hits: 2 },
      { kind: 'buff', amount: 3, label: '+3 Might' },
      { kind: 'attack', amount: 18 },
      { kind: 'defend', amount: 14 },
    ],
  },
};

// Which packs guard which heights of the tower. Elites are single bruisers
// with more HP that drop a relic.
export const ENCOUNTERS = {
  early: [['brineImp'], ['gullRaider'], ['brineImp', 'gullRaider'], ['rustCrab']],
  mid: [['rustCrab', 'brineImp'], ['kelpWraith'], ['stormEel', 'gullRaider'], ['lanternMoth', 'brineImp'], ['drownedBell']],
  late: [['drownedBell', 'stormEel'], ['kelpWraith', 'lanternMoth'], ['rustCrab', 'stormEel'], ['drownedBell', 'gullRaider']],
  elite: [['drownedBell'], ['rustCrab'], ['kelpWraith']],
  boss: [['motherOfSqualls']],
};

export function intentText(intent, enemy) {
  if (!intent) return '';
  if (intent.kind === 'attack') {
    const per = intent.amount + (enemy ? enemy.might : 0);
    return intent.hits > 1 ? `Attack ${per}x${intent.hits}` : `Attack ${per}`;
  }
  if (intent.kind === 'buff') return intent.label || 'Buffing';
  if (intent.kind === 'debuff') return intent.label || 'Debuff';
  if (intent.kind === 'defend') return `Defend ${intent.amount}`;
  return intent.kind;
}
