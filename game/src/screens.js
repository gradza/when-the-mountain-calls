// The full screens: title (the cover), how-to, pause and the rich end
// screen. They draw on the same canvas as the game, in the same palette,
// so every shot is one coherent game.
import { FIELD, FONT, FONT_UI, PALETTE, TITLE, TITLE_SUB } from './config.js';
import { questClue } from './quest.js';

function panel(context, x, y, w, h, edge) {
  context.fillStyle = PALETTE.panel;
  context.fillRect(x, y, w, h);
  context.strokeStyle = edge || PALETTE.panelEdge;
  context.lineWidth = 2;
  context.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function text(context, value, x, y, size, color, align = 'center', mono = true) {
  context.font = `bold ${size}px ${mono ? FONT : FONT_UI}`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillText(value, x, y);
}

function wrapLines(value, maxChars) {
  const words = String(value).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > maxChars && line.length > 0) {
      lines.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The title screen: the cover shot. Title, counts, quest, clue, how-to. */
export function drawTitle(context, state, best) {
  const cx = FIELD.width / 2;
  // Layered ASCII ridges along the foot of the screen: three rows in
  // progressively brighter greys and gold, full width, so the bottom
  // third of the cover is mountain, not empty dark space.
  context.fillStyle = '#161a26';
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  context.font = 'bold 15px "Courier New", monospace';
  context.textAlign = 'center';
  context.fillStyle = '#3a4152';
  context.fillText('/\\      /\\  /\\        /\\      /\\    /\\      /\\  /\\        /\\      /\\    /\\      /\\  /\\', cx, 610);
  context.fillStyle = '#6b7488';
  context.fillText('/  \\  /  \\/  \\    /\\/  \\  /  \\/  \\  /  \\/  \\    /\\/  \\  /  \\/  \\  /  \\/  \\    /\\/  \\', cx, 638);
  context.fillStyle = '#8a6d3b';
  context.fillText('^^  ^^^^  ^^  ^^^^^  ^^  ^^^^  ^^  ^^^^^  ^^  ^^^^  ^^  ^^^^^  ^^  ^^^^  ^^  ^^^^^  ^^  ^^^^', cx, 666);
  text(context, TITLE, cx, 150, 64, PALETTE.text, 'center', false);
  text(context, TITLE_SUB, cx, 195, 28, PALETTE.gold, 'center', false);
  text(context, 'An ASCII roguelike in nine regions. One quest. One true clue.', cx, 235, 20, PALETTE.muted, 'center', false);

  panel(context, cx - 430, 270, 860, 240, PALETTE.panelEdge);
  let y = 310;
  text(context, `SEED ${state.seedText}  ·  QUEST: ${state.pass.quest.text}`, cx, y, 21, PALETTE.quest, 'center', false);
  y += 36;
  for (const line of wrapLines(`TRUE CLUE: ${questClue(state.pass)}`, 62)) {
    text(context, line, cx, y, 20, PALETTE.green, 'center', false);
    y += 28;
  }
  y += 12;
  text(context, 'Arrows / WASD move · 1-4 answer a foe · E quest · . rest · U heal · O eat', cx, y, 19, PALETTE.text, 'center', false);
  y += 30;
  text(context, 'Foes telegraph their intent — answer with the right gear, or pay in stamina.', cx, y, 19, PALETTE.muted, 'center', false);
  y += 30;
  text(context, 'Death ends the run. The pass changes on the way back.', cx, y, 19, PALETTE.muted, 'center', false);

  text(context, 'PRESS SPACE TO CLIMB', cx, 560, 30, PALETTE.gold, 'center', false);
  if (best > 0) text(context, `BEST ${best} ECHOES`, cx, 600, 20, PALETTE.muted, 'center', false);
  text(context, 'ASCII only — no external art. Original work by Brio (gradz).', cx, 690, 16, PALETTE.muted, 'center', false);
}

/** The how-to screen, reached with ? from play or pause. */
export function drawHelp(context) {
  // Centred on the map strip (cx 490), so the side panel stays visible.
  const cx = 490;
  panel(context, cx - 440, 90, 880, 540, PALETTE.panelEdge);
  let y = 150;
  text(context, 'HOW TO CLIMB', cx, y, 40, PALETTE.text, 'center', false);
  y += 56;
  const lines = [
    'MOVE — arrows, WASD or HJKL. One tile, one turn.',
    'ENCOUNTERS — stepping into a foe opens a choice. Read its',
    '  telegraphed intent, then pick a priced answer with keys 1-4:',
    '  STRIKE costs stamina · DODGE costs stamina + noise ·',
    '  GEAR spends an item · RETREAT costs 1 HP (free with Rope).',
    'GEAR GATES DANGER — Crampons for the Teeth, Warm Cloak for',
    '  the Ford, Bell Charm for the dead of the Chapel, Lantern to',
    '  read a foe’s intent at all.',
    'QUEST — one per seed. Follow the TRUE CLUE to the Summit Cairn,',
    '  stand on the ◆ stone, press E. Then the pass CHANGES —',
    '  find the goat trail and come home to Pinegate Trail.',
    'REST — press . to catch your breath (+3 stamina, +1 noise).',
    '  Noise 10/10 draws a foe. U heals, O eats, P pauses, M mutes.',
  ];
  for (const line of lines) {
    text(context, line, cx, y, 20, PALETTE.text, 'center', false);
    y += 30;
  }
  text(context, 'PRESS ? OR P TO RETURN', cx, 600, 22, PALETTE.gold, 'center', false);
}

/** The pause screen, with live run statistics. */
export function drawPaused(context, state) {
  // Centred on the map strip (cx 490), so the side panel stays visible.
  const cx = 490;
  panel(context, cx - 360, 170, 720, 360, PALETTE.panelEdge);
  let y = 240;
  text(context, 'PAUSED', cx, y, 44, PALETTE.text, 'center', false);
  y += 54;
  text(context, `Region ${state.regionId}/9 — ${state.pass.quest.text}`, cx, y, 20, PALETTE.quest, 'center', false);
  y += 34;
  text(context, `Echoes ${state.echoes} · Foes felled ${state.foesFelled} · Gear ${state.gearFound} · Turns ${state.turns}`, cx, y, 20, PALETTE.text, 'center', false);
  y += 34;
  text(context, `HP ${state.hp}/12 · Stamina ${state.stamina}/10 · Noise ${state.noise}/10`, cx, y, 20, PALETTE.text, 'center', false);
  y += 60;
  text(context, 'PRESS P TO RESUME', cx, y, 22, PALETTE.gold, 'center', false);
}

/** The end screen: outcome, stats, score breakdown, best badge. */
export function drawOver(context, state, best, isNewBest) {
  // Centred on the map strip (cx 490), so the side panel stays visible.
  // The panel ends at y 576, above the log box (top 584), so no log line
  // is ever hidden behind it; the credit line sits 16 px above the
  // panel's bottom edge, clear of both the border and PRESS SPACE.
  const cx = 490;
  panel(context, cx - 410, 80, 820, 496, state.won ? PALETTE.green : PALETTE.red);
  let y = 138;
  text(context, state.won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU', cx, y, 40, state.won ? PALETTE.green : PALETTE.red, 'center', false);
  y += 42;
  text(context, state.outcome, cx, y, 22, PALETTE.text, 'center', false);
  y += 38;
  text(context, `QUEST: ${state.pass.quest.text} — ${state.questDone ? 'DONE' : 'NOT DONE'}`, cx, y, 20, PALETTE.quest, 'center', false);
  y += 34;
  const rows = [
    ['ECHOES', String(state.echoes)],
    ['FOES FELLED', String(state.foesFelled)],
    ['GEAR FOUND', String(state.gearFound)],
    ['REGIONS VISITED', `${state.visited.size} / 9`],
    ['TURNS', String(state.turns)],
    ['HP LEFT', `${state.hp} / 12`],
    ['STAMINA LEFT', `${state.stamina} / 10`],
  ];
  for (const [label, value] of rows) {
    text(context, label, cx - 220, y, 22, PALETTE.muted, 'left', false);
    text(context, value, cx + 220, y, 22, PALETTE.text, 'right', false);
    y += 27;
  }
  y += 10;
  text(context, `SCORE ${state.echoes} ECHOES`, cx, y, 30, PALETTE.gold, 'center', false);
  y += 34;
  if (isNewBest) text(context, '★ NEW BEST! ★', cx, y, 26, PALETTE.gold, 'center', false);
  else text(context, `BEST ${best} ECHOES`, cx, y, 20, PALETTE.muted, 'center', false);
  y += 44;
  text(context, 'PRESS SPACE TO CLIMB AGAIN', cx, y, 22, PALETTE.gold, 'center', false);
  text(context, 'ASCII only — no external art. Original work by Brio (gradz).', cx, 560, 16, PALETTE.muted, 'center', false);
}
