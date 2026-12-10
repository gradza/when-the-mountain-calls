// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Movement is
// one tile per press (holding a key repeats at ~5 tiles a second), so a
// turn is always deliberate. The game moves between title, play, help,
// paused and game over.
//
// ?seed=N fixes the mountain. ?shot=start|encounter|return|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, MAP, PALETTE, STEP } from './config.js';
import {
  answerEncounter,
  createWorld,
  EVENT_DEAD,
  EVENT_ENCOUNTER,
  EVENT_PICKUP,
  EVENT_QUEST,
  EVENT_WIN,
  move,
  rest,
  tryQuest,
  useConsumable,
} from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_HELP,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_POULTICE,
  ACTION_QUEST,
  ACTION_RATIONS,
  ACTION_REST,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_HELP, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { drawHelp, drawOver, drawPaused, drawTitle } from './screens.js';
import { createParticles } from './particles.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** Milliseconds between steps while a movement key is held. */
const HELD_REPEAT_MS = 180;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = params.get('seed');
const seed = seedParam !== null && seedParam !== '' ? seedParam : String(Math.floor(Math.random() * 100000));

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(seed);
const renderer = createRenderer(canvas);
const particles = createParticles(Number.parseInt(seed, 10) || 7);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts one visit.
  }
}

function tileCenter(x, y) {
  return { x: MAP.x + x * MAP.cell + MAP.cell / 2, y: MAP.y + y * MAP.cell + MAP.cell / 2 };
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen);
    if (scene.screen === SCREEN_TITLE) {
      const context = canvas.getContext('2d');
      drawTitle(context, state, 0);
    } else if (scene.screen === SCREEN_OVER) {
      const context = canvas.getContext('2d');
      drawOver(context, state, state.echoes, false);
    }
    particles.update(STEP);
    particles.draw(canvas.getContext('2d'));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let isNewBest = false;
  let accumulator = 0;
  let last = performance.now();
  let lastDir = { x: 0, y: 0 };
  let lastStepAt = 0;
  let soundPlayed = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    const fresh = createWorld(seed);
    Object.assign(state, fresh);
    isNewBest = false;
    soundPlayed = false;
    screen = SCREEN_PLAY;
    audio.startMusic();
    announce(`Playing. Seed ${seed}. ${state.pass.quest.text}`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.echoes > best) {
      best = state.echoes;
      isNewBest = true;
      saveBest(best);
    }
    if (!soundPlayed) {
      soundPlayed = true;
      if (state.won) audio.win();
      else audio.death();
    }
    announce(state.won ? `Victory! ${state.echoes} echoes.` : `The run ends. ${state.outcome} ${state.echoes} echoes.`);
  }

  function handleEvents(events) {
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_ENCOUNTER) audio.hit();
    if (events & EVENT_QUEST) audio.quest();
    if (events & EVENT_DEAD || events & EVENT_WIN) endGame();
  }

  function handleActions(now) {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_HELP) {
      screen = screen === SCREEN_HELP ? SCREEN_PLAY : SCREEN_HELP;
      announce(screen === SCREEN_HELP ? 'How to climb.' : 'Playing.');
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_QUEST) handleEvents(tryQuest(state));
    if (actions & ACTION_POULTICE) handleEvents(useConsumable(state, 'poultice'));
    if (actions & ACTION_RATIONS) handleEvents(useConsumable(state, 'rations'));
    if (actions & ACTION_REST) handleEvents(rest(state));
    const choice = input.takeChoice();
    if (state.encounter && choice >= 1 && choice <= state.encounter.choices.length) {
      const foe = state.encounter.foe;
      const before = foe.hp;
      handleEvents(answerEncounter(state, choice - 1));
      const at = tileCenter(foe.x, foe.y);
      if (foe.hp < before) {
        particles.burst(at.x, at.y, PALETTE.red, 12);
        particles.floatText(at.x, at.y - 20, `-${before - foe.hp}`, '#ff6b5e');
        audio.hit();
      }
      if (state.foesFelled > 0 && !state.foes.includes(foe)) {
        particles.burst(at.x, at.y, PALETTE.gold, 18);
        audio.foeDown();
      }
    }
  }

  function stepMovement(now) {
    if (screen !== SCREEN_PLAY || state.encounter) {
      lastDir = { x: 0, y: 0 };
      return;
    }
    const dir = input.direction();
    if (dir.x === 0 && dir.y === 0) {
      lastDir = { x: 0, y: 0 };
      return;
    }
    // Diagonal input: prefer the axis that changed, else horizontal.
    const step = { x: 0, y: 0 };
    if (dir.x !== 0 && dir.y !== 0) {
      if (lastDir.x !== 0 && dir.x === lastDir.x) step.y = dir.y;
      else step.x = dir.x;
    } else {
      step.x = dir.x;
      step.y = dir.y;
    }
    const changed = step.x !== lastDir.x || step.y !== lastDir.y;
    if (changed || now - lastStepAt >= HELD_REPEAT_MS) {
      handleEvents(move(state, step.x, step.y));
      lastDir = step;
      lastStepAt = now;
      audio.step();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions(now);
    while (accumulator >= STEP) {
      if (screen === SCREEN_PLAY) stepMovement(now);
      particles.update(STEP);
      accumulator -= STEP;
    }
    renderer.draw(state, screen);
    const context = canvas.getContext('2d');
    if (screen === SCREEN_TITLE) drawTitle(context, state, best);
    else if (screen === SCREEN_HELP) drawHelp(context);
    else if (screen === SCREEN_PAUSED) drawPaused(context, state);
    else if (screen === SCREEN_OVER) drawOver(context, state, best, isNewBest);
    particles.draw(context);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('When the Mountain Calls. Press Space to climb.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
