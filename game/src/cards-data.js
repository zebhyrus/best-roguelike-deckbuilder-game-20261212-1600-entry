// Card and relic data for The Ninth Gale. Pure data, no logic: the combat
// engine in run-engine.js reads these effect fields. The combo heart of the
// deck is Soaked: splash an enemy wet, then electric cards hit far harder
// and can stun. Upgraded copies (the + version from rest sites) get +3
// damage or +3 block, or one less cost on the big rare cards.

export const CARDS = {
  lanternSwing: { name: 'Lantern Swing', cost: 1, type: 'Attack', rarity: 'starter', icon: 'lantern', dmg: 7, text: 'Deal 7 damage.' },
  oilskinGuard: { name: 'Oilskin Guard', cost: 1, type: 'Skill', rarity: 'starter', icon: 'shield', block: 6, text: 'Gain 6 Block.' },
  bucketSplash: { name: 'Bucket Splash', cost: 1, type: 'Attack', rarity: 'starter', icon: 'bucket', dmg: 3, soak: 2, text: 'Deal 3. Apply 2 Soaked.' },
  wickTrim: { name: 'Wick Trim', cost: 0, type: 'Skill', rarity: 'starter', icon: 'flame', draw: 1, text: 'Draw 1 card.' },

  harpoonJab: { name: 'Harpoon Jab', cost: 1, type: 'Attack', rarity: 'common', icon: 'harpoon', dmg: 8, text: 'Deal 8 damage.' },
  tideKnife: { name: 'Tide Knife', cost: 0, type: 'Attack', rarity: 'common', icon: 'knife', dmg: 4, text: 'Deal 4 damage.' },
  ropeLash: { name: 'Rope Lash', cost: 1, type: 'Attack', rarity: 'common', icon: 'rope', dmg: 5, weaken: 1, text: 'Deal 5. Enemy Weakened: attacks -2.' },
  ironHook: { name: 'Iron Hook', cost: 1, type: 'Attack', rarity: 'common', icon: 'hook', dmg: 7, block: 3, text: 'Deal 7. Gain 3 Block.' },
  doubleKnot: { name: 'Double Knot', cost: 1, type: 'Attack', rarity: 'common', icon: 'knot', dmg: 4, hits: 2, text: 'Deal 4 damage twice.' },
  stormShutter: { name: 'Storm Shutter', cost: 2, type: 'Skill', rarity: 'common', icon: 'shutter', block: 13, text: 'Gain 13 Block.' },
  braceRail: { name: 'Brace the Rail', cost: 1, type: 'Skill', rarity: 'common', icon: 'rail', block: 8, text: 'Gain 8 Block.' },
  deepBreath: { name: 'Deep Breath', cost: 1, type: 'Skill', rarity: 'common', icon: 'wind', draw: 2, text: 'Draw 2 cards.' },
  rainBarrel: { name: 'Rain Barrel', cost: 1, type: 'Skill', rarity: 'common', icon: 'barrel', soak: 3, block: 4, text: 'Apply 3 Soaked. Gain 4 Block.' },
  signalFlare: { name: 'Signal Flare', cost: 1, type: 'Skill', rarity: 'common', icon: 'flare', weaken: 2, draw: 1, text: 'Enemy Weakened 2. Draw 1.' },
  bandage: { name: 'Dry Bandage', cost: 1, type: 'Skill', rarity: 'common', icon: 'bandage', heal: 5, exhaust: true, text: 'Heal 5. Exhaust.' },

  sparkCoil: { name: 'Spark Coil', cost: 1, type: 'Attack', rarity: 'uncommon', icon: 'coil', dmg: 4, electric: 7, text: 'Deal 4. If Soaked, +7 electric.' },
  breakerSlam: { name: 'Breaker Slam', cost: 2, type: 'Attack', rarity: 'uncommon', icon: 'wave', dmg: 15, soak: 1, text: 'Deal 15. Apply 1 Soaked.' },
  gullDive: { name: 'Gull Dive', cost: 1, type: 'Attack', rarity: 'uncommon', icon: 'gull', dmg: 6, draw: 1, text: 'Deal 6. Draw 1 card.' },
  mopDeck: { name: 'Mop the Deck', cost: 1, type: 'Skill', rarity: 'uncommon', icon: 'mop', block: 6, soakAll: 1, text: 'Gain 6 Block. Soak ALL enemies 1.' },
  lanternOil: { name: 'Lantern Oil', cost: 0, type: 'Skill', rarity: 'uncommon', icon: 'oil', gainEnergy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.' },
  copperVane: { name: 'Copper Weathervane', cost: 1, type: 'Power', rarity: 'uncommon', icon: 'vane', power: 'electricBonus', powerAmt: 3, text: 'POWER: electric hits +3.' },
  saltCrust: { name: 'Salt Crust Coat', cost: 1, type: 'Power', rarity: 'uncommon', icon: 'coat', power: 'blockPerTurn', powerAmt: 3, text: 'POWER: gain 3 Block each turn.' },
  keepersRhythm: { name: "Keeper's Rhythm", cost: 2, type: 'Power', rarity: 'uncommon', icon: 'bell', power: 'extraDraw', powerAmt: 1, text: 'POWER: draw 1 extra card each turn.' },
  stormLantern: { name: 'Storm Lantern', cost: 2, type: 'Power', rarity: 'uncommon', icon: 'lantern', power: 'might', powerAmt: 2, text: 'POWER: your attacks deal +2.' },

  ninthGale: { name: 'The Ninth Gale', cost: 3, type: 'Attack', rarity: 'rare', icon: 'gale', dmg: 12, aoe: true, soakAll: 2, text: 'Deal 12 to ALL. Soak all 2.' },
  lightningRod: { name: 'Lightning Rod', cost: 2, type: 'Attack', rarity: 'rare', icon: 'rod', dmg: 9, electric: 12, stunSoaked: true, text: 'Deal 9. If Soaked, +12 electric and STUN.' },
  beaconBlast: { name: 'Beacon Blast', cost: 3, type: 'Attack', rarity: 'rare', icon: 'beacon', dmg: 26, text: 'Deal 26 damage.' },
  whirlpool: { name: 'Whirlpool', cost: 2, type: 'Attack', rarity: 'rare', icon: 'whirl', dmg: 8, aoe: true, weaken: 1, text: 'Deal 8 to ALL. Weaken all.' },
  secondWind: { name: 'Second Wind', cost: 0, type: 'Skill', rarity: 'rare', icon: 'wind', draw: 3, exhaust: true, text: 'Draw 3 cards. Exhaust.' },
  brassHeart: { name: 'Brass Heart', cost: 2, type: 'Skill', rarity: 'rare', icon: 'heart', heal: 8, block: 9, exhaust: true, text: 'Heal 8. Gain 9 Block. Exhaust.' },
  chainLightning: { name: 'Chain Lightning', cost: 2, type: 'Attack', rarity: 'rare', icon: 'chain', dmg: 7, aoe: true, electric: 6, text: 'Deal 7 to ALL. Soaked ones take +6.' },
};

export const STARTER_DECK = [
  'lanternSwing', 'lanternSwing', 'lanternSwing', 'lanternSwing',
  'oilskinGuard', 'oilskinGuard', 'oilskinGuard', 'oilskinGuard',
  'bucketSplash', 'wickTrim',
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

export const RELICS = {
  brassCompass: { name: 'Brass Compass', icon: 'compass', text: '+12 gold after every fight.' },
  dryMatches: { name: 'Dry Matches', icon: 'match', text: 'Heal 3 after every fight.' },
  copperCoil: { name: 'Copper Coil', icon: 'coil', text: 'Enemies start each fight Soaked 1.' },
  thickGloves: { name: 'Thick Gloves', icon: 'glove', text: '+1 Energy on turn 1 of each fight.' },
  seaglassLens: { name: 'Seaglass Lens', icon: 'lens', text: 'Draw 1 extra card on turn 1.' },
  anchorCharm: { name: 'Anchor Charm', icon: 'anchor', text: '+10 Max HP, heal 10 now.' },
  stormJar: { name: 'Storm Jar', icon: 'jar', text: 'Electric hits deal +2.' },
  luckyBuoy: { name: 'Lucky Buoy', icon: 'buoy', text: 'Shop prices are 25% lower.' },
};

// Effective numbers for one physical copy of a card (upgraded or not).
export function cardStats(copy) {
  const base = CARDS[copy.id];
  const s = { ...base, upgraded: !!copy.upgraded };
  if (copy.upgraded) {
    if (s.dmg) s.dmg += 3;
    if (s.block) s.block += 3;
    if (s.electric) s.electric += 3;
    if (s.cost >= 3) s.cost -= 1;
    s.name = base.name + '+';
    s.text = base.text
      .replace(/Deal (\d+)/, (m, n) => 'Deal ' + (Number(n) + 3))
      .replace(/Gain (\d+) Block/, (m, n) => 'Gain ' + (Number(n) + 3) + ' Block')
      .replace(/\+(\d+) electric/, (m, n) => '+' + (Number(n) + 3) + ' electric');
  }
  return s;
}
