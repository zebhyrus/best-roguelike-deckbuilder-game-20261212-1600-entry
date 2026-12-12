// The Ninth Gale: shared constants and palette for the storm lighthouse
// deckbuilder. Everything visual reads its colours from here so the combat
// screen, the tower map and the reward screens stay one stormy family.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const RUN = {
  playerMaxHp: 84,
  startGold: 55,
  energyPerTurn: 3,
  handSize: 5,
  mapRows: 9, // branching rows below the boss landing
  healFractionAtRest: 0.32,
  cardRemovePrice: 55,
};

export const PALETTE = {
  ink: '#0b1220',
  deepSea: '#0e2438',
  sea: '#16405e',
  foam: '#cfe8ef',
  parchment: '#f3e3bc',
  parchmentDark: '#d9bc7f',
  brass: '#e0a83c',
  brassBright: '#ffd166',
  lantern: '#ffb347',
  red: '#d64541',
  redDark: '#8e2f32',
  teal: '#2ec4b6',
  soaked: '#4cc9f0',
  electric: '#ffe45e',
  violet: '#9b7ede',
  stone: '#334155',
  stoneLight: '#64748b',
  good: '#7bd88a',
};

export const RARITY_COLORS = {
  starter: '#94a3b8',
  common: '#cbd5e1',
  uncommon: '#4cc9f0',
  rare: '#ffd166',
};

export const NODE_STYLE = {
  combat: { label: 'Fight', color: '#d64541', glyph: 'swords' },
  elite: { label: 'Elite', color: '#ff8c42', glyph: 'skull' },
  rest: { label: 'Rest', color: '#7bd88a', glyph: 'flame' },
  shop: { label: 'Shop', color: '#ffd166', glyph: 'coin' },
  event: { label: 'Event', color: '#9b7ede', glyph: 'wave' },
  boss: { label: 'BOSS', color: '#ff4d6d', glyph: 'crown' },
};
