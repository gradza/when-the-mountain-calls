// Keyboard input, forgiving by design: arrows, WASD and vi keys all move;
// one-shot presses (confirm, pause, quest, consumables, rest) are queued
// as flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_QUEST = 4;
export const ACTION_POULTICE = 8;
export const ACTION_RATIONS = 16;
export const ACTION_REST = 32;
export const ACTION_MUTE = 64;
export const ACTION_HELP = 128;

const UP = new Set(['ArrowUp', 'KeyW', 'KeyK']);
const DOWN = new Set(['ArrowDown', 'KeyS', 'KeyJ']);
const LEFT = new Set(['ArrowLeft', 'KeyA', 'KeyH']);
const RIGHT = new Set(['ArrowRight', 'KeyD', 'KeyL']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const QUEST = new Set(['KeyE']);
const POULTICE = new Set(['KeyU']);
const RATIONS = new Set(['KeyO']);
const REST = new Set(['Period']);
const MUTE = new Set(['KeyM']);
const HELP = new Set(['Slash']);
const CHOICE_KEYS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let choice = 0;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (UP.has(event.code) || DOWN.has(event.code) || LEFT.has(event.code) || RIGHT.has(event.code)) {
        event.preventDefault();
      }
      return;
    }
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (QUEST.has(event.code)) actions |= ACTION_QUEST;
    else if (POULTICE.has(event.code)) actions |= ACTION_POULTICE;
    else if (RATIONS.has(event.code)) actions |= ACTION_RATIONS;
    else if (REST.has(event.code)) actions |= ACTION_REST;
    else if (MUTE.has(event.code)) actions |= ACTION_MUTE;
    else if (HELP.has(event.code)) actions |= ACTION_HELP;
    else if (CHOICE_KEYS.has(event.code)) choice = Number(event.code.slice(5));
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of
  // everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The held movement direction, -1/0/1 on each axis (one step a turn). */
    direction() {
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      return { x, y };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The encounter choice key pressed since the last call (1-9, else 0). */
    takeChoice() {
      const taken = choice;
      choice = 0;
      return taken;
    },
  };
}
