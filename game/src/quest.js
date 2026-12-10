// The quest: one per seed, its true clue, its completion at the Summit
// Cairn, and the pass changing on the way back. The clue never lies: the
// quest, the cairn, the key gear and the gear's region are all named.
import { REGIONS } from './names.js';
import { applyReturnChange, clueText } from './mapgen.js';
import { hasGear } from './gear.js';
import { stirFoes } from './foes.js';

/** The clue line shown in the HUD from the first turn. */
export function questClue(pass) {
  return clueText(pass.quest, pass.keyGearRegion);
}

/** Can the quest be completed right now (standing on the cairn with the key gear)? */
export function canCompleteQuest(state) {
  const atCairn = state.x === state.pass.questTile.x && state.y === state.pass.questTile.y;
  return atCairn && !state.questDone && hasGear(state.gear, state.pass.quest.keyGear);
}

/** Why the quest cannot be completed (shown when the player tries). */
export function questBlockReason(state) {
  if (state.questDone) return 'The quest is already done — head home to Pinegate Trail.';
  if (!hasGear(state.gear, state.pass.quest.keyGear)) {
    const region = REGIONS[state.pass.keyGearRegion - 1];
    return `You need the ${state.pass.quest.keyName} — the clue says it lies in ${region.name}.`;
  }
  return 'Stand on the cairn stone (◆) and press E.';
}

/**
 * Complete the quest: the pass changes, the foes stir, the weather turns.
 * Returns the banner lines to show.
 */
export function completeQuest(state) {
  state.questDone = true;
  state.returnPhase = true;
  state.echoes += 50;
  applyReturnChange(state.pass.tiles);
  stirFoes(state.foes);
  return [
    state.pass.quest.doneText,
    'THE PASS HAS CHANGED — the Weeping Stair is sealed by rockfall!',
    'A goat trail has opened from the Ford to Crows’ Crag.',
    'The foes are stirred — they hit harder now. Head home!',
  ];
}

/** Victory: quest done and back at the Pinegate Trail spawn. */
export function hasWon(state) {
  return state.questDone && state.x === state.pass.spawn.x && state.y === state.pass.spawn.y;
}
