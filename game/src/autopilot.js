// The autopilot: breadth-first navigation across the pass plus a policy
// for answering encounters. Two policies prove the game both ways —
// BRAVE plays to win (seeks gear, answers intents, rests when winded),
// RECKLESS always strikes and never rests (and usually dies). The shot
// director and the Node playtest both drive the world through this module.
import { isWalkable } from './mapgen.js';
import { answerEncounter, createWorld, foeAt, move, rest, tryQuest, useConsumable } from './world.js';
import { canHurt, hasGear } from './gear.js';

export const POLICY_BRAVE = 'brave';
export const POLICY_RECKLESS = 'reckless';

const DIRS = [
  { dx: 0, dy: -1 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 1, dy: 0 },
];

/**
 * Cheapest path from the player to (tx, ty), or null if none. A plain tile
 * costs 1; stepping through a foe costs 7, so the pilot walks around a
 * fight when it can and fights through only when it must. No foe blocks:
 * every foe can be hurt, so the pass is never sealed by a monster.
 */
export function findPath(state, tx, ty) {
  const key = (x, y) => `${x},${y}`;
  const startKey = key(state.x, state.y);
  const dist = new Map([[startKey, 0]]);
  const prev = new Map();
  const queue = [{ x: state.x, y: state.y, cost: 0 }];
  while (queue.length > 0) {
    let bi = 0;
    for (let i = 1; i < queue.length; i += 1) if (queue[i].cost < queue[bi].cost) bi = i;
    const cur = queue.splice(bi, 1)[0];
    if (cur.cost > dist.get(key(cur.x, cur.y))) continue;
    if (cur.x === tx && cur.y === ty) {
      const path = [];
      let node = cur;
      while (node && !(node.x === state.x && node.y === state.y)) {
        path.unshift({ x: node.x, y: node.y });
        node = prev.get(key(node.x, node.y));
      }
      return path;
    }
    for (const d of DIRS) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (!isWalkable(state.pass.tiles, nx, ny)) continue;
      const foe = foeAt(state, nx, ny);
      const stepCost = foe ? 7 : 1;
      const nk = key(nx, ny);
      const nd = cur.cost + stepCost;
      if (nd < (dist.get(nk) ?? Infinity)) {
        dist.set(nk, nd);
        prev.set(nk, cur);
        queue.push({ x: nx, y: ny, cost: nd });
      }
    }
  }
  return null;
}

/** The nearest tile of a list the autopilot can reach, with its path. */
function nearestReachable(state, tiles) {
  let best = null;
  for (const t of tiles) {
    const path = findPath(state, t.x, t.y);
    if (path && (best === null || path.length < best.path.length)) best = { tile: t, path };
  }
  return best;
}

/** Cheapest path as above, but foe tiles are walls: used when the pilot
 * must reach something without opening an encounter on the way. */
export function findPathNoFoes(state, tx, ty) {
  const key = (x, y) => `${x},${y}`;
  const start = key(state.x, state.y);
  const seen = new Map([[start, null]]);
  const queue = [{ x: state.x, y: state.y }];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === tx && cur.y === ty) {
      const path = [];
      let node = cur;
      while (node && !(node.x === state.x && node.y === state.y)) {
        path.unshift({ x: node.x, y: node.y });
        node = seen.get(key(node.x, node.y));
      }
      return path;
    }
    for (const d of DIRS) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (!isWalkable(state.pass.tiles, nx, ny)) continue;
      if (foeAt(state, nx, ny)) continue;
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      seen.set(k, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

/** One step toward the nearest foe (and into it when adjacent). */
export function stepTowardFoe(state) {
  let best = null;
  for (const foe of state.foes) {
    for (const d of DIRS) {
      const ax = foe.x + d.dx;
      const ay = foe.y + d.dy;
      if (!isWalkable(state.pass.tiles, ax, ay)) continue;
      if (foeAt(state, ax, ay)) continue;
      const path = findPath(state, ax, ay);
      if (path && (best === null || path.length < best.path.length)) {
        best = { path, foe };
      }
    }
  }
  if (!best) return false;
  if (best.path.length === 0) {
    // Already adjacent: step into the foe and open the encounter.
    const foe = best.foe;
    move(state, foe.x - state.x, foe.y - state.y);
    return true;
  }
  const step = best.path[0];
  move(state, step.x - state.x, step.y - state.y);
  return true;
}

/** Is a foe standing next to the player? */
function adjacentFoe(state) {
  for (const d of DIRS) {
    const foe = foeAt(state, state.x + d.dx, state.y + d.dy);
    if (foe) return foe;
  }
  return null;
}
function braveTarget(state) {
  if (!state.questDone) {
    if (!hasGear(state.gear, state.pass.quest.keyGear)) {
      const keyItem = state.gearOnMap.find((g) => g.def.id === state.pass.quest.keyGear);
      if (keyItem) return { x: keyItem.x, y: keyItem.y };
    }
    return { x: state.pass.questTile.x, y: state.pass.questTile.y };
  }
  return { x: state.pass.spawn.x, y: state.pass.spawn.y };
}

/** Brave: detour for nearby gear (within 6 steps) on the way to the target. */
function braveNextStep(state) {
  const target = braveTarget(state);
  if (state.x === target.x && state.y === target.y) return null;
  if (!state.questDone) {
    const near = nearestReachable(state, state.gearOnMap.map((g) => ({ x: g.x, y: g.y })));
    const direct = findPath(state, target.x, target.y);
    if (near && direct && near.path.length <= 6 && near.path.length < direct.length + 4) {
      const step = near.path[0];
      if (step) return { dx: step.x - state.x, dy: step.y - state.y };
    }
  }
  const path = findPath(state, target.x, target.y);
  if (!path || path.length === 0) return null;
  const step = path[0];
  return { dx: step.x - state.x, dy: step.y - state.y };
}

/** Brave encounter policy: heal or eat when it matters, use the gear answer, dodge a heavy telegraph when winded, retreat from a fight it cannot win. */
function braveChoice(state) {
  const choices = state.encounter.choices;
  const foe = state.encounter.foe;
  const find = (id) => choices.find((c) => c.id === id);
  const gearChoice = find('gear');
  const strike = find('strike');
  const dodge = find('dodge');
  const retreat = find('retreat');
  const poultice = choices.find((c) => c.id === 'consumable' && c.itemId === 'poultice');
  const rations = choices.find((c) => c.id === 'consumable' && c.itemId === 'rations');
  // An immune foe with no gear answer: leave at once, do not feed it turns.
  if (strike && strike.disabled && !gearChoice) return choices.indexOf(retreat);
  if (state.hp <= 5 && poultice) return choices.indexOf(poultice);
  if (state.stamina < 2 && rations) return choices.indexOf(rations);
  if (gearChoice && (foe.def.id === 'wraith' || foe.hp <= 4)) return choices.indexOf(gearChoice);
  if (state.hp <= 3 && (foe.intent === 'LUNGE' || foe.intent === 'DIVE') && retreat) {
    return choices.indexOf(retreat);
  }
  if ((foe.intent === 'LUNGE' || foe.intent === 'DIVE') && state.stamina < 4 && dodge) {
    return choices.indexOf(dodge);
  }
  if (strike && !strike.disabled && state.stamina >= 2) return choices.indexOf(strike);
  if (dodge) return choices.indexOf(dodge);
  if (strike && !strike.disabled) return choices.indexOf(strike);
  return choices.indexOf(retreat);
}

/**
 * One autopilot turn. Returns false when the pilot has nothing left to do
 * (won, dead, or stuck). Handles encounters, healing, resting and movement.
 */
export function autopilotStep(state, policy) {
  if (state.over) return false;
  if (state.encounter) {
    let index;
    if (policy === POLICY_RECKLESS) {
      // Reckless always strikes; an immune foe gets dodged, never fled from.
      index = state.encounter.choices.findIndex((c) => c.id === 'strike' && !c.disabled);
      if (index < 0) index = state.encounter.choices.findIndex((c) => c.id === 'dodge');
    } else {
      index = braveChoice(state);
    }
    if (index < 0) index = 0;
    answerEncounter(state, index);
    return true;
  }
  if (policy === POLICY_BRAVE) {
    if (state.hp <= 4 && hasGear(state.gear, 'poultice')) {
      useConsumable(state, 'poultice');
      return true;
    }
    if (state.stamina < 5 && state.hp > 6 && !adjacentFoe(state)) {
      rest(state);
      return true;
    }
    if (state.stamina < 3 && hasGear(state.gear, 'rations')) {
      useConsumable(state, 'rations');
      return true;
    }
    if (state.x === state.pass.questTile.x && state.y === state.pass.questTile.y && !state.questDone) {
      // Only try the quest when the key gear is carried; otherwise walk
      // for it instead of asking the cairn forever.
      if (hasGear(state.gear, state.pass.quest.keyGear)) {
        tryQuest(state);
        return true;
      }
      const keyItem = state.gearOnMap.find((g) => g.def.id === state.pass.quest.keyGear);
      if (!keyItem) return false;
    }
    // A healthy pilot fights a weak foe standing next to the path; strong
    // or unhurtable foes are walked around, not fed turns.
    const near = adjacentFoe(state);
    if (near && near.def.hp <= 5 && canHurt(state.gear, near.def) && state.hp >= 9 && state.stamina >= 6) {
      move(state, near.x - state.x, near.y - state.y);
      return true;
    }
    const step = braveNextStep(state);
    if (!step) {
      // Standing on the target but the quest did not fire (no key gear):
      // head for the key gear instead.
      return false;
    }
    move(state, step.dx, step.dy);
    return true;
  }
  // Reckless: hunt the nearest foe and always strike; never rests, never
  // heals, never detours for gear. It usually dies before the cairn.
  if (state.foes.length > 0 && stepTowardFoe(state)) return true;
  if (state.x === state.pass.questTile.x && state.y === state.pass.questTile.y && !state.questDone) {
    tryQuest(state);
    return true;
  }
  const target = state.questDone
    ? { x: state.pass.spawn.x, y: state.pass.spawn.y }
    : { x: state.pass.questTile.x, y: state.pass.questTile.y };
  const path = findPath(state, target.x, target.y);
  if (!path || path.length === 0) return false;
  const step = path[0];
  move(state, step.x - state.x, step.y - state.y);
  return true;
}

/** Run a whole run headlessly: returns the finished state. */
export function runHeadless(seedText, policy, maxTurns = 4000) {
  const state = createWorld(seedText);
  let steps = 0;
  while (!state.over && steps < maxTurns) {
    if (!autopilotStep(state, policy)) break;
    steps += 1;
  }
  return { state, steps };
}
