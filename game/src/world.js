// The world: the run's state and one fixed-step turn at a time. No drawing
// and no browser in here — the renderer and the Node playtest both drive
// this module, so the rules are identical in the browser and in the test.
import { COST, NOISE, PLAYER, RESTORE, SCORE } from './config.js';
import { createRandom } from './random.js';
import { generatePass, isWalkable, regionAt } from './mapgen.js';
import { REGIONS } from './names.js';
import { addGear, hasGear, spendGear, startingGear } from './gear.js';
import { rollIntent } from './foes.js';
import { buildChoices, resolveChoice } from './encounter.js';
import { completeQuest, hasWon } from './quest.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_ENCOUNTER = 4;
export const EVENT_QUEST = 8;
export const EVENT_DEAD = 16;
export const EVENT_WIN = 32;
export const EVENT_NOISE = 64;

/** Create a fresh run for a seed. `seedText` is shown in the HUD. */
export function createWorld(seedText) {
  const seed = Number.parseInt(seedText, 10);
  const numericSeed = Number.isInteger(seed) ? seed : 0;
  const random = createRandom(numericSeed || 1);
  const pass = generatePass(numericSeed || 1, random);
  const state = {
    seedText: String(seedText),
    pass,
    random,
    x: pass.spawn.x,
    y: pass.spawn.y,
    hp: PLAYER.startHp,
    stamina: PLAYER.startStamina,
    noise: 0,
    echoes: 0,
    turns: 0,
    gear: startingGear(),
    foes: pass.foes,
    gearOnMap: pass.gear,
    regionId: 1,
    visited: new Set([1]),
    foesFelled: 0,
    gearFound: 0,
    questDone: false,
    returnPhase: false,
    over: false,
    won: false,
    outcome: '',
    log: [],
    encounter: null,
    slipTimer: 0,
    message: '',
  };
  return state;
}

/** The region the player stands in right now. */
export function currentRegion(state) {
  return regionAt(state.x, state.y) || REGIONS[state.regionId - 1];
}

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

/** The foe standing on (x, y), if any. */
export function foeAt(state, x, y) {
  return state.foes.find((f) => f.x === x && f.y === y) || null;
}

function gearAt(state, x, y) {
  return state.gearOnMap.find((g) => g.x === x && g.y === y) || null;
}

function stepHazards(state) {
  const region = currentRegion(state);
  let events = EVENT_NONE;
  if (region.hazard === 'cold' && !hasGear(state.gear, 'cloak')) {
    state.stamina = Math.max(0, state.stamina - 1);
    pushLog(state, 'The meltwater bites — cold drains 1 stamina!');
    events |= EVENT_HIT;
  }
  if (region.hazard === 'slip' && !hasGear(state.gear, 'crampons')) {
    state.slipTimer += 1;
    if (state.slipTimer >= 3) {
      state.slipTimer = 0;
      state.hp -= 1;
      pushLog(state, 'You slip on the Teeth — 1 HP!');
      events |= EVENT_HIT;
    }
  }
  return events;
}

function checkNoise(state) {
  if (state.noise < NOISE.summonAt) return EVENT_NONE;
  state.noise = 0;
  // Something heard you: a foe from a nearby region stumbles in.
  const region = currentRegion(state);
  const table = state.pass.foes.filter((f) => f.def.regions.includes(region.id));
  if (table.length === 0) return EVENT_NONE;
  const free = [];
  for (let dy = -2; dy <= 2; dy += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      const nx = state.x + dx;
      const ny = state.y + dy;
      if (isWalkable(state.pass.tiles, nx, ny) && !foeAt(state, nx, ny) && !(nx === state.x && ny === state.y)) {
        free.push({ x: nx, y: ny });
      }
    }
  }
  if (free.length === 0) return EVENT_NONE;
  const spot = free[Math.floor(state.random() * free.length)];
  const def = table[Math.floor(state.random() * table.length)].def;
  state.foes.push({ def, x: spot.x, y: spot.y, hp: def.hp, intent: null, stirred: state.returnPhase });
  pushLog(state, `Your noise drew a ${def.name} close!`);
  return EVENT_NOISE;
}

/** Pick up gear on the player's tile, if any. */
function stepPickup(state) {
  const item = gearAt(state, state.x, state.y);
  if (!item) return EVENT_NONE;
  state.gearOnMap = state.gearOnMap.filter((g) => g !== item);
  state.gear = addGear(state.gear, item.def.id);
  state.gearFound += 1;
  let gained = SCORE.gear;
  if (hasGear(state.gear, 'lockpicks')) gained += 5;
  state.echoes += gained;
  pushLog(state, `Found ${item.def.name}! ${item.def.effect} (+${gained} echoes)`);
  return EVENT_PICKUP;
}

/** Open an encounter with the foe at (x, y): roll its intent and pause turns. */
function openEncounter(state, foe) {
  rollIntent(state.random, foe);
  state.encounter = { foe, choices: buildChoices(state, foe) };
  pushLog(state, `${foe.def.name} blocks the way!`);
  return EVENT_ENCOUNTER;
}

/**
 * Move one tile (dx, dy). Stepping into a foe opens an encounter instead of
 * moving; stepping onto gear picks it up. Returns event flags.
 */
export function move(state, dx, dy) {
  if (state.over || state.encounter) return EVENT_NONE;
  const nx = state.x + dx;
  const ny = state.y + dy;
  if (!isWalkable(state.pass.tiles, nx, ny)) {
    pushLog(state, 'The mountain blocks you.');
    return EVENT_NONE;
  }
  const foe = foeAt(state, nx, ny);
  if (foe) return openEncounter(state, foe);
  state.x = nx;
  state.y = ny;
  state.turns += 1;
  let events = stepHazards(state);
  const region = currentRegion(state);
  if (region && region.id !== state.regionId) {
    state.regionId = region.id;
    if (!state.visited.has(region.id)) {
      state.visited.add(region.id);
      state.echoes += SCORE.regionFirstVisit;
      pushLog(state, `${region.name} — first visit (+${SCORE.regionFirstVisit} echoes). ${region.blurb}`);
    } else {
      pushLog(state, `${region.name}. ${region.blurb}`);
    }
  }
  events |= stepPickup(state);
  events |= checkNoise(state);
  if (state.hp <= 0) return events | die(state, 'The mountain keeps you.');
  if (hasWon(state)) return events | win(state);
  return events;
}

/** Rest a turn: recover stamina, make noise. */
export function rest(state) {
  if (state.over || state.encounter) return EVENT_NONE;
  state.turns += 1;
  state.stamina = Math.min(PLAYER.maxStamina, state.stamina + RESTORE.restStamina);
  state.noise += NOISE.rest;
  pushLog(state, `You catch your breath. +${RESTORE.restStamina} stamina, +${NOISE.rest} noise.`);
  let events = stepHazards(state);
  events |= checkNoise(state);
  if (state.hp <= 0) return events | die(state, 'The mountain keeps you.');
  return events;
}

/** Use a consumable outside an encounter: U poultice, O rations. */
export function useConsumable(state, id) {
  if (state.over || state.encounter) return EVENT_NONE;
  if (!hasGear(state.gear, id)) {
    pushLog(state, `You carry no ${id === 'poultice' ? 'Healing Poultice' : 'Iron Rations'}.`);
    return EVENT_NONE;
  }
  state.gear = spendGear(state.gear, id);
  if (id === 'poultice') {
    state.hp = Math.min(PLAYER.maxHp, state.hp + RESTORE.poulticeHp);
    pushLog(state, `Poultice: +${RESTORE.poulticeHp} HP.`);
  } else {
    state.stamina = Math.min(PLAYER.maxStamina, state.stamina + RESTORE.rationsStamina);
    pushLog(state, `Rations: +${RESTORE.rationsStamina} stamina.`);
  }
  state.turns += 1;
  return EVENT_NONE;
}

/** Try the quest action (E) on the cairn stone. */
export function tryQuest(state) {
  if (state.over || state.encounter) return EVENT_NONE;
  if (state.questDone) {
    pushLog(state, 'The quest is done — head home to Pinegate Trail.');
    return EVENT_NONE;
  }
  const atCairn = state.x === state.pass.questTile.x && state.y === state.pass.questTile.y;
  if (!atCairn) {
    pushLog(state, 'Stand on the cairn stone (◆) and press E.');
    return EVENT_NONE;
  }
  if (!hasGear(state.gear, state.pass.quest.keyGear)) {
    const region = REGIONS[state.pass.keyGearRegion - 1];
    pushLog(state, `You need the ${state.pass.quest.keyName} — the clue says it lies in ${region.name}.`);
    return EVENT_NONE;
  }
  const lines = completeQuest(state);
  for (const line of lines) pushLog(state, line);
  return EVENT_QUEST;
}

/** Answer the open encounter with the choice at `index` (0-based). */
export function answerEncounter(state, index) {
  const encounter = state.encounter;
  if (!encounter) return EVENT_NONE;
  const choice = encounter.choices[index];
  if (!choice || choice.disabled) return EVENT_NONE;
  const foe = encounter.foe;
  const result = resolveChoice(state, foe, choice, state.random);
  for (const line of result.lines) pushLog(state, line);
  state.turns += 1;
  let events = EVENT_NONE;
  if (result.foeDead) {
    state.foesFelled += 1;
    state.echoes += 10;
    state.foes = state.foes.filter((f) => f !== foe);
  } else if (result.foeFled) {
    state.foes = state.foes.filter((f) => f !== foe);
  }
  if (result.over) {
    state.encounter = null;
    // A fresh foe is telegraphed next time it is met; the intent rolls anew.
  } else {
    // The foe telegraphs its next move — unless it was blinded out of a turn.
    if (!foe.blinded) rollIntent(state.random, foe);
    state.encounter = { foe, choices: buildChoices(state, foe) };
  }
  if (state.hp <= 0) return events | die(state, `Slain by the ${foe.def.name}.`);
  if (hasWon(state)) return events | win(state);
  return events;
}

function die(state, outcome) {
  // The encounter is over too: without this the foe's modal stays drawn
  // behind the end screen (a double frame on the death shot).
  state.encounter = null;
  state.over = true;
  state.won = false;
  state.outcome = outcome;
  state.echoes = Math.floor(state.echoes / 2);
  pushLog(state, outcome + ' The run ends.');
  return EVENT_DEAD;
}

function win(state) {
  state.encounter = null;
  state.over = true;
  state.won = true;
  state.outcome = 'The mountain lets you go.';
  state.echoes += state.hp * SCORE.hpBonus + state.stamina * SCORE.staminaBonus;
  pushLog(state, 'You made it home. The mountain lets you go!');
  return EVENT_WIN;
}

/** Final score breakdown for the end screen. */
export function scoreBreakdown(state) {
  return {
    echoes: state.echoes,
    foesFelled: state.foesFelled,
    gearFound: state.gearFound,
    regionsVisited: state.visited.size,
    turns: state.turns,
    hp: state.hp,
    stamina: state.stamina,
  };
}
