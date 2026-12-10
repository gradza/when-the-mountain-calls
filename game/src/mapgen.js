// The seeded mountain pass: nine connected regions, the serpentine gates,
// scattered obstacles, foes and gear. The layout skeleton is fixed (so the
// pass is always connected); the contents are seeded (so every seed plays
// differently). Tiles: '#' wall, '.' floor, 'T' pine, 'o' rock, '~' water,
// '*' snow, '=' goat trail, 'X' rockfall, 'Q' quest stone.
import { MAP } from './config.js';
import { FOES, GEAR, GATES, QUESTS, REGIONS, regionAt } from './names.js';
import { createRandom, intBetween, pick, shuffled } from './random.js';

const WALL = '#';
const FLOOR = '.';

function blankMap() {
  const tiles = [];
  for (let y = 0; y < MAP.rows; y += 1) tiles.push(new Array(MAP.cols).fill(WALL));
  return tiles;
}

function carveRegion(tiles, region) {
  for (let y = region.y; y < region.y + region.h; y += 1) {
    for (let x = region.x; x < region.x + region.w; x += 1) tiles[y][x] = FLOOR;
  }
}

function randomFloorTile(random, region, taken) {
  for (let tries = 0; tries < 40; tries += 1) {
    const x = intBetween(random, region.x, region.x + region.w - 1);
    const y = intBetween(random, region.y, region.y + region.h - 1);
    const key = `${x},${y}`;
    if (!taken.has(key)) {
      taken.add(key);
      return { x, y };
    }
  }
  return null;
}

function obstacleFor(theme, random) {
  if (theme === 'pines') return random() < 0.7 ? 'T' : 'o';
  if (theme === 'crows') return 'o';
  if (theme === 'stairs') return random() < 0.5 ? 'o' : 'T';
  if (theme === 'ford') return '~';
  if (theme === 'shrine') return 'o';
  if (theme === 'toll') return random() < 0.5 ? 'T' : 'o';
  if (theme === 'gale') return '*';
  if (theme === 'chapel') return random() < 0.5 ? '~' : 'o';
  return 'o';
}

/**
 * Build the pass for a seed. Returns { tiles, spawn, quest, keyGearRegion,
 * foes, gear, questTile }. `foes` and `gear` are placed entities; the quest
 * tile sits in region 9. The clue region for the key gear is one of 3..7.
 * One build attempt; generatePass below retries variants until the pass
 * validates as connected (both ways up and back down).
 */
function buildPass(seed, random) {
  const tiles = blankMap();
  for (const region of REGIONS) carveRegion(tiles, region);
  for (const gate of GATES) tiles[gate.y][gate.x] = FLOOR;

  // The quest: exactly one of relic / curse / beast, chosen by the seed.
  const quest = pick(random, QUESTS);
  const keyGearRegion = intBetween(random, 3, 7);

  const taken = new Set();
  const spawn = { x: REGIONS[0].x + 2, y: REGIONS[0].y + 2 };
  taken.add(`${spawn.x},${spawn.y}`);
  // Gates are the only corridors between regions: nothing may ever stand
  // on one, or the pass would be sealed. The quest stone too — and the
  // tiles beside a gate, or a tree could seal the corridor's mouth.
  const gateKeys = new Set(GATES.map((g) => `${g.x},${g.y}`));
  for (const key of gateKeys) taken.add(key);
  for (const gate of GATES) {
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        taken.add(`${gate.x + dx},${gate.y + dy}`);
      }
    }
  }
  const questTile = { x: REGIONS[8].x + Math.floor(REGIONS[8].w / 2), y: REGIONS[8].y + 2 };
  taken.add(`${questTile.x},${questTile.y}`);

  // Obstacles: a seeded scatter per region, never on the spawn or a gate.
  for (const region of REGIONS) {
    const count = region.id === 9 ? 6 : intBetween(random, 3, 6);
    for (let i = 0; i < count; i += 1) {
      const tile = randomFloorTile(random, region, taken);
      if (tile === null) break;
      if (gateKeys.has(`${tile.x},${tile.y}`)) continue;
      tiles[tile.y][tile.x] = obstacleFor(region.theme, random);
    }
  }

  // Foes: two or three per region past the trailhead, drawn from that
  // region's own foe table, plus the Summit Wyrm in region 9.
  const foes = [];
  for (const region of REGIONS) {
    if (region.id === 1) continue;
    const table = FOES.filter((f) => f.regions.includes(region.id));
    const count = region.id === 9 ? 2 : intBetween(random, 2, 3);
    for (let i = 0; i < count; i += 1) {
      const tile = randomFloorTile(random, region, taken);
      if (tile === null) break;
      const def = pick(random, table);
      foes.push({ def, x: tile.x, y: tile.y, hp: def.hp, intent: null, stirred: false });
    }
  }
  const region9 = REGIONS[8];
  const wyrmTile = randomFloorTile(random, region9, taken);
  if (wyrmTile !== null) {
    const def = FOES.find((f) => f.id === 'wyrm');
    foes.push({ def, x: wyrmTile.x, y: wyrmTile.y, hp: def.hp, intent: null, stirred: false });
  }

  // Gear: the quest's key gear in its clue region, the Lantern early
  // (region 1 or 2, so a foe's intent is readable before the first hard
  // fight), Crampons just before the Teeth (region 5 or 6, so the slip
  // hazard is always answerable), and one more piece in every other
  // region 1..8. A lethal hazard must have its answer on the mountain.
  const gear = [];
  const keyRegion = REGIONS[keyGearRegion - 1];
  const keyTile = randomFloorTile(random, keyRegion, taken);
  if (keyTile !== null) gear.push({ def: GEAR.find((g) => g.id === quest.keyGear), x: keyTile.x, y: keyTile.y });
  const lanternRegion = pick(random, REGIONS.filter((r) => r.id <= 2));
  const lanternTile = randomFloorTile(random, lanternRegion, taken);
  if (lanternTile !== null) gear.push({ def: GEAR.find((g) => g.id === 'lantern'), x: lanternTile.x, y: lanternTile.y });
  const cramponsRegion = pick(random, REGIONS.filter((r) => (r.id === 5 || r.id === 6) && r.id !== keyGearRegion));
  const cramponsTile = randomFloorTile(random, cramponsRegion, taken);
  if (cramponsTile !== null) gear.push({ def: GEAR.find((g) => g.id === 'crampons'), x: cramponsTile.x, y: cramponsTile.y });
  const rest = shuffled(random, GEAR.filter((g) => g.id !== quest.keyGear && g.id !== 'lantern' && g.id !== 'crampons'));
  let gi = 0;
  for (const region of REGIONS) {
    if (region.id === 9 || region.id === keyGearRegion || region.id === lanternRegion.id || region.id === cramponsRegion.id) continue;
    const tile = randomFloorTile(random, region, taken);
    if (tile === null || gi >= rest.length) break;
    gear.push({ def: rest[gi], x: tile.x, y: tile.y });
    gi += 1;
  }

  // The quest stone stands in the Summit Cairn.
  tiles[questTile.y][questTile.x] = 'Q';

  return { tiles, spawn, quest, keyGearRegion, foes, gear, questTile };
}

/** Flood fill over walkable tiles from (sx, sy); returns the reached set. */
function floodFrom(tiles, sx, sy) {
  const seen = new Set([`${sx},${sy}`]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const d of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nx = cur.x + d[0];
      const ny = cur.y + d[1];
      const key = `${nx},${ny}`;
      if (seen.has(key)) continue;
      if (!isWalkable(tiles, nx, ny)) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}

/**
 * A pass is connected when the spawn reaches at least half of every
 * region's floor and the quest stone — and when, after the return change
 * (rockfall seals the stair, the goat trail opens), the cairn still
 * reaches home. Foes never count here: any foe can be fought through.
 */
function passIsConnected(pass) {
  const reached = floodFrom(pass.tiles, pass.spawn.x, pass.spawn.y);
  for (const region of REGIONS) {
    let floor = 0;
    let got = 0;
    for (let y = region.y; y < region.y + region.h; y += 1) {
      for (let x = region.x; x < region.x + region.w; x += 1) {
        if (pass.tiles[y][x] === '.') {
          floor += 1;
          if (reached.has(`${x},${y}`)) got += 1;
        }
      }
    }
    if (got < floor / 2) return false;
  }
  if (!reached.has(`${pass.questTile.x},${pass.questTile.y}`)) return false;
  const changed = pass.tiles.map((row) => row.slice());
  applyReturnChange(changed);
  const back = floodFrom(changed, pass.questTile.x, pass.questTile.y);
  return back.has(`${pass.spawn.x},${pass.spawn.y}`);
}

/**
 * Generate the pass for a seed, retrying deterministic variants until it
 * validates as connected. The first attempt uses the caller's stream; a
 * retry draws from its own, so the same seed always builds the same pass.
 */
export function generatePass(seed, random) {
  let attemptSeed = seed;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const stream = attempt === 0 ? random : createRandom(attemptSeed);
    const pass = buildPass(attemptSeed, stream);
    if (passIsConnected(pass)) return pass;
    attemptSeed += 7919;
  }
  return buildPass(attemptSeed, createRandom(attemptSeed));
}

/** Is the tile walkable right now (walls, obstacles and rockfall block)? */
export function isWalkable(tiles, x, y) {
  if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return false;
  const t = tiles[y][x];
  return t === FLOOR || t === '=' || t === 'Q';
}

/** The true clue: quest, cairn, key gear and the region that gear lies in. */
export function clueText(quest, keyGearRegion) {
  const region = REGIONS[keyGearRegion - 1];
  return `${quest.verb} at the Summit Cairn — bring the ${quest.keyName} from ${region.name}.`;
}

/**
 * The pass CHANGES on the way back: the Weeping Stair gate (region 3 to 4)
 * is sealed by rockfall, and a goat trail opens from the Ford down to
 * Crows' Crag, so the return route is different from the way up.
 */
export function applyReturnChange(tiles) {
  // Seal the stair gate: rockfall where the corridor was.
  tiles[14][31] = 'X';
  tiles[14][32] = 'X';
  tiles[14][33] = 'X';
  // Open the goat trail: a new cut from the Ford (region 4) to Crows' Crag.
  tiles[14][20] = '=';
  tiles[14][21] = '=';
  tiles[14][22] = '=';
  return tiles;
}

export { regionAt };
