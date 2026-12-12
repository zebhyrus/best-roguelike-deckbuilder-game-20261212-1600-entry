// Branching tower map generation. Nine landings of rooms climb to the boss
// lamp room; every room links upward to one or two rooms on the next
// landing, so the keeper always chooses a road and the run always ends at
// the Mother of Squalls. Pure data out, no drawing here.

import { RUN } from './config.js';
import { randInt, weightedPick } from './random.js';

const ROW_TYPES = [
  // row 0 is the tower foot: gentle first fights only
  [{ value: 'combat', weight: 10 }],
  [{ value: 'combat', weight: 7 }, { value: 'event', weight: 2 }, { value: 'shop', weight: 1 }],
  [{ value: 'combat', weight: 6 }, { value: 'event', weight: 2 }, { value: 'rest', weight: 2 }],
  [{ value: 'combat', weight: 5 }, { value: 'elite', weight: 2 }, { value: 'shop', weight: 2 }, { value: 'event', weight: 1 }],
  [{ value: 'combat', weight: 5 }, { value: 'rest', weight: 2 }, { value: 'event', weight: 2 }, { value: 'elite', weight: 1 }],
  [{ value: 'combat', weight: 4 }, { value: 'elite', weight: 2 }, { value: 'shop', weight: 2 }, { value: 'event', weight: 2 }],
  [{ value: 'combat', weight: 5 }, { value: 'elite', weight: 2 }, { value: 'rest', weight: 2 }, { value: 'event', weight: 1 }],
  [{ value: 'combat', weight: 4 }, { value: 'elite', weight: 2 }, { value: 'shop', weight: 2 }, { value: 'rest', weight: 2 }],
  // last landing before the boss: a breather is guaranteed somewhere
  [{ value: 'rest', weight: 5 }, { value: 'shop', weight: 3 }, { value: 'combat', weight: 2 }],
];

export function generateTowerMap(rng) {
  const rows = [];
  for (let r = 0; r < RUN.mapRows; r++) {
    const count = r === 0 ? 3 : randInt(rng, 3, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `r${r}n${i}`, row: r, col: i, cols: count,
        type: weightedPick(rng, ROW_TYPES[r]),
        next: [], visited: false,
      });
    }
    // Guarantee one rest on the last landing so the boss road is fair.
    if (r === RUN.mapRows - 1 && !row.some((n) => n.type === 'rest')) row[0].type = 'rest';
    rows.push(row);
  }
  const boss = { id: 'boss', row: RUN.mapRows, col: 0, cols: 1, type: 'boss', next: [], visited: false };
  // Link each room upward to the nearest room(s) above; then repair any
  // orphan above so every room is reachable and every road can finish.
  for (let r = 0; r < RUN.mapRows; r++) {
    const above = r + 1 < RUN.mapRows ? rows[r + 1] : [boss];
    for (const node of rows[r]) {
      const x = (node.col + 0.5) / node.cols;
      const sorted = above.slice().sort((a, b) =>
        Math.abs((a.col + 0.5) / a.cols - x) - Math.abs((b.col + 0.5) / b.cols - x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    for (const up of above) {
      if (!rows[r].some((n) => n.next.includes(up.id))) {
        const x = (up.col + 0.5) / up.cols;
        const nearest = rows[r].slice().sort((a, b) =>
          Math.abs((a.col + 0.5) / a.cols - x) - Math.abs((b.col + 0.5) / b.cols - x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  const nodes = {};
  for (const row of rows) for (const n of row) nodes[n.id] = n;
  nodes[boss.id] = boss;
  return { rows, boss, nodes };
}

// Rooms the keeper may enter next: row 0 at the start, otherwise the
// upward links of the room just cleared.
export function availableNodes(map, currentId) {
  if (!currentId) return map.rows[0].map((n) => n.id);
  return map.nodes[currentId].next.slice();
}
