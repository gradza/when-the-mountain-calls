// The screenshot director: four staged scenes, each one played forward
// through the real rules (never faked state), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
//   start     — the title screen.
//   encounter — mid-encounter, intent and priced choices on screen.
//   return    — the changed pass on the way back, mid-return.
//   end       — the run's end: death (or victory) with outcome and stats.
import { createWorld, move } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilotStep, findPath, findPathNoFoes, stepTowardFoe, POLICY_BRAVE, POLICY_RECKLESS } from './autopilot.js';
import { hasGear } from './gear.js';

/** Walk the brave pilot until the player is adjacent to a foe, then step in. */
function walkIntoFoe(state, maxSteps) {
  let steps = 0;
  while (!state.encounter && !state.over && steps < maxSteps) {
    // First find the Lantern, so the foe's intent is readable on screen.
    // Walk a foe-free path to it: stepping into a foe first would open an
    // encounter with the intent still hidden.
    if (!hasGear(state.gear, 'lantern')) {
      const lantern = state.gearOnMap.find((g) => g.def.id === 'lantern');
      if (lantern) {
        const path = findPathNoFoes(state, lantern.x, lantern.y) || findPath(state, lantern.x, lantern.y);
        if (path && path.length > 0) {
          const step = path[0];
          move(state, step.x - state.x, step.y - state.y);
          steps += 1;
          continue;
        }
      }
    }
    // Then hunt the nearest foe and step into it: a real encounter.
    if (!stepTowardFoe(state)) break;
    steps += 1;
  }
  return state.encounter !== null;
}

function stageEncounter(state) {
  // Play brave until an encounter opens; the pilot seeks gear and answers
  // intents, so the encounter it finds is a real mid-run one.
  if (!walkIntoFoe(state, 600)) {
    // Fallback: keep hunting foes until any encounter opens.
    let steps = 0;
    while (!state.encounter && !state.over && steps < 1200) {
      if (!stepTowardFoe(state)) break;
      steps += 1;
    }
  }
  return { screen: SCREEN_PLAY, best: state.echoes };
}

function stageReturn(state) {
  // Play brave through the quest, then keep walking home until the player
  // is back in the middle of the pass — the changed pass on screen.
  let steps = 0;
  while (!state.returnPhase && !state.over && steps < 2000) {
    autopilotStep(state, POLICY_BRAVE);
    steps += 1;
  }
  steps = 0;
  while (!state.over && steps < 400 && state.regionId > 5) {
    autopilotStep(state, POLICY_BRAVE);
    steps += 1;
  }
  return { screen: SCREEN_PLAY, best: state.echoes };
}

function stageEnd(state) {
  // A reckless run: always strikes, never rests, never heals. It usually
  // dies — and a death is the run end this shot shows.
  const { state: done } = runToEnd(state);
  return { screen: SCREEN_OVER, best: done.echoes };
}

function runToEnd(state) {
  let steps = 0;
  while (!state.over && steps < 4000) {
    autopilotStep(state, POLICY_RECKLESS);
    steps += 1;
  }
  return { state, steps };
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * Any other name stages the title.
 */
export function stageShot(name, state) {
  if (name === 'encounter') return stageEncounter(state);
  if (name === 'return') return stageReturn(state);
  if (name === 'end') return stageEnd(state);
  return { screen: SCREEN_TITLE, best: 0 };
}

export { createWorld };
