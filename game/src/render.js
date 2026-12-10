// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. The map
// is ASCII at 24px cells with an oversized @; the right panel names the
// seed, region, quest, clue and gear in large type; the log narrates the
// run. Nothing here changes the rules.
import { FIELD, FONT, FONT_UI, LOG, MAP, PALETTE, PANEL } from './config.js';
import { REGIONS } from './names.js';
import { currentRegion } from './world.js';
import { hasGear } from './gear.js';
import { questClue } from './quest.js';
import { intentLine } from './foes.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_HELP = 'help';

function tileGlyph(tile) {
  if (tile === '#') return '#';
  if (tile === 'T') return 'T';
  if (tile === 'o') return 'o';
  if (tile === '~') return '~';
  if (tile === '*') return '*';
  if (tile === 'X') return 'X';
  if (tile === '=') return '=';
  if (tile === 'Q') return '◆';
  return '.';
}

function tileColor(tile, state) {
  if (tile === '#') return PALETTE.wall;
  if (tile === 'T') return PALETTE.tree;
  if (tile === 'o') return '#8b93a3';
  if (tile === '~') return PALETTE.water;
  if (tile === '*') return PALETTE.snow;
  if (tile === 'X') return PALETTE.rockfall;
  if (tile === '=') return PALETTE.trail;
  if (tile === 'Q') return PALETTE.quest;
  return state.returnPhase ? '#2b3040' : PALETTE.floor;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size, mono = true) {
    const key = `${size}:${mono ? 'm' : 'u'}`;
    if (!fonts.has(key)) fonts.set(key, `bold ${size}px ${mono ? FONT : FONT_UI}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align = 'left', mono = true) {
    context.font = font(size, mono);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function bar(x, y, width, height, fraction, fill, label) {
    context.fillStyle = '#10131c';
    context.fillRect(x, y, width, height);
    context.fillStyle = fill;
    context.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width, height);
    // The label sits on a dark scrim in white bold, so it reads the same
    // over the coloured fill and over the empty track: a black centred
    // label went invisible wherever the fill did not cover it.
    context.font = font(15);
    const tw = context.measureText(label).width;
    const tx = x + width / 2;
    context.fillStyle = 'rgba(13, 15, 20, 0.8)';
    context.fillRect(tx - tw / 2 - 6, y + 3, tw + 12, height - 6);
    text(label, tx, y + height - 5, 15, '#eef1f5', 'center');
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

  function drawMap(state) {
    const tiles = state.pass.tiles;
    context.fillStyle = PALETTE.mapBg;
    context.fillRect(MAP.x - 4, MAP.y - 4, MAP.cols * MAP.cell + 8, MAP.rows * MAP.cell + 8);
    // Region tints: the region the player stands in is lit, the rest dimmer.
    const here = currentRegion(state);
    for (let y = 0; y < MAP.rows; y += 1) {
      for (let x = 0; x < MAP.cols; x += 1) {
        const tile = tiles[y][x];
        const px = MAP.x + x * MAP.cell;
        const py = MAP.y + y * MAP.cell;
        context.fillStyle = tileColor(tile, state);
        context.font = font(20);
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(tileGlyph(tile), px + MAP.cell / 2, py + MAP.cell / 2 + 1);
      }
    }
    // Region names on the map (only with the Map of the Pass, or always for
    // the region the player stands in).
    const showNames = hasGear(state.gear, 'map');
    for (const region of REGIONS) {
      if (!showNames && region.id !== here.id) continue;
      const cx = MAP.x + (region.x + region.w / 2) * MAP.cell;
      const cy = MAP.y + (region.y + region.h - 0.6) * MAP.cell;
      // A dark backing plate under the label: the bare label struck
      // through the foe glyphs beneath it.
      const label = `${region.id} ${region.name.toUpperCase()}`;
      context.font = font(13, false);
      const lw = context.measureText(label).width;
      context.fillStyle = 'rgba(13, 15, 20, 0.85)';
      context.fillRect(cx - lw / 2 - 6, cy - 13, lw + 12, 17);
      context.fillStyle = region.id === here.id ? PALETTE.gold : '#6b7488';
      context.textAlign = 'center';
      context.textBaseline = 'alphabetic';
      context.fillText(label, cx, cy);
    }
    // Gear on the map: bright '+' markers.
    for (const item of state.gearOnMap) {
      const px = MAP.x + item.x * MAP.cell + MAP.cell / 2;
      const py = MAP.y + item.y * MAP.cell + MAP.cell / 2;
      context.fillStyle = PALETTE.gear;
      context.font = font(22);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('+', px, py);
    }
    // Foes: oversized glyphs, stirred ones red and pulsing.
    for (const foe of state.foes) {
      const px = MAP.x + foe.x * MAP.cell + MAP.cell / 2;
      const py = MAP.y + foe.y * MAP.cell + MAP.cell / 2;
      context.fillStyle = foe.stirred ? PALETTE.foeStirred : PALETTE.foe;
      context.font = font(26);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(foe.def.glyph, px, py + 1);
    }
    // The player: a big bright @ with a dark outline, always on top.
    const px = MAP.x + state.x * MAP.cell + MAP.cell / 2;
    const py = MAP.y + state.y * MAP.cell + MAP.cell / 2;
    context.font = font(30);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineWidth = 4;
    context.strokeStyle = '#0d0f14';
    context.strokeText('@', px, py + 1);
    context.fillStyle = PALETTE.player;
    context.fillText('@', px, py + 1);
  }

  function drawTopBar(state) {
    text('WHEN THE MOUNTAIN CALLS', 16, 34, 30, PALETTE.text, 'left', false);
    text('9 Regions · 12 Foes · 18 Gear · 3 Quests', 16, 62, 17, PALETTE.muted, 'left', false);
    const region = currentRegion(state);
    text(`REGION ${region.id}/9 — ${region.name.toUpperCase()}`, 1272, 34, 22, PALETTE.gold, 'right', false);
    text(`TURN ${state.turns}   ECHOES ${state.echoes}`, 1272, 62, 17, PALETTE.text, 'right', false);
    if (state.returnPhase) {
      text('▲ THE PASS HAS CHANGED — HEAD HOME ▲', 640, 88, 20, PALETTE.red, 'center', false);
    }
  }

  function drawPanel(state) {
    const x = PANEL.x;
    const w = PANEL.width;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, PANEL.y, w, PANEL.height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, PANEL.y + 1, w - 2, PANEL.height - 2);
    let y = PANEL.y + 30;
    text(`SEED ${state.seedText}`, x + 14, y, 20, PALETTE.text, 'left', false);
    y += 30;
    const region = currentRegion(state);
    text(`REGION ${region.id}/9`, x + 14, y, 20, PALETTE.gold, 'left', false);
    y += 26;
    text(region.name, x + 14, y, 18, PALETTE.text, 'left', false);
    y += 30;
    text('QUEST', x + 14, y, 16, PALETTE.muted, 'left', false);
    y += 22;
    for (const line of wrapLines(state.pass.quest.text, 26)) {
      text(line, x + 14, y, 18, PALETTE.quest, 'left', false);
      y += 21;
    }
    y += 4;
    text('TRUE CLUE', x + 14, y, 16, PALETTE.muted, 'left', false);
    y += 22;
    for (const line of wrapLines(questClue(state.pass), 26)) {
      text(line, x + 14, y, 18, PALETTE.green, 'left', false);
      y += 21;
    }
    y += 4;
    const gearNames = state.gear.map((g) => {
      return g.count > 1 ? `${nameOf(g.id)} ×${g.count}` : nameOf(g.id);
    });
    // At most three lines: the list must never run into the bars at the
    // panel's foot. Any overflow is counted on the header line instead of
    // a fourth line, so the bars are always clear.
    const gearLines = wrapLines(gearNames.join(' · ') || '— none yet —', 26);
    const overflow = gearLines.length > 3 ? ` — +${gearLines.length - 3} more` : '';
    text(`GEAR ${state.gear.length} / 18${overflow}`, x + 14, y, 16, PALETTE.muted, 'left', false);
    y += 22;
    for (const line of gearLines.slice(0, 3)) {
      text(line, x + 14, y, 16, PALETTE.text, 'left', false);
      y += 20;
    }
    // Bars sit at the panel's foot, always in the same place.
    const by = PANEL.y + PANEL.height - 108;
    bar(x + 14, by, w - 28, 22, state.hp / 12, '#e5534b', `HP ${state.hp}/12`);
    bar(x + 14, by + 30, w - 28, 22, state.stamina / 10, '#f2c94c', `STAMINA ${state.stamina}/10`);
    bar(x + 14, by + 60, w - 28, 22, state.noise / 10, '#6cb6ff', `NOISE ${state.noise}/10`);
  }

  function nameOf(id) {
    const map = {
      lantern: 'Lantern', crampons: 'Crampons', cloak: 'Warm Cloak', pick: 'Climbing Pick',
      bell: 'Bell Charm', dagger: 'Silver Dagger', map: 'Map', lockpicks: 'Lockpicks',
      stormcloak: 'Storm Cloak', rope: 'Rope', drum: 'Thunder Drum', mirror: 'Mirror Shard',
      smoke: 'Smoke Bomb', wolfbane: 'Wolfbane', torch: 'Torch', poultice: 'Poultice',
      rations: 'Rations', antidote: 'Antidote',
    };
    return map[id] || id;
  }

  function drawLog(state) {
    context.fillStyle = '#10131c';
    context.fillRect(LOG.x, LOG.y, LOG.width, LOG.height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(LOG.x + 0.5, LOG.y + 0.5, LOG.width, LOG.height);
    const lines = state.log.slice(-4);
    lines.forEach((line, i) => {
      text(line, LOG.x + 12, LOG.y + 28 + i * 26, 18, i === lines.length - 1 ? PALETTE.text : PALETTE.muted, 'left', false);
    });
    text('Move: arrows/WASD · E quest · . rest · U poultice · O rations · P pause · ? help', LOG.x + 12, LOG.y + LOG.height - 8, 14, PALETTE.muted, 'left', false);
  }

  function drawEncounter(state) {
    const encounter = state.encounter;
    if (!encounter) return;
    const foe = encounter.foe;
    const canSee = hasGear(state.gear, 'lantern');
    // The modal sits over the map strip only, so the side panel (seed,
    // region, quest, clue, gear) stays fully visible beside it.
    const pw = 880;
    const ph = 250 + encounter.choices.length * 62;
    const px = MAP.x + 40;
    const cx = px + pw / 2;
    const py = (FIELD.height - ph) / 2 - 10;
    context.fillStyle = 'rgba(8, 9, 13, 0.82)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // The side panel (seed, region, quest, clue, gear) is redrawn above
    // the dim layer, so it stays legible beside the modal instead of
    // grey-on-dark behind it. The modal never overlaps the panel.
    drawPanel(state);
    context.fillStyle = '#241a1e';
    context.fillRect(px, py, pw, ph);
    context.strokeStyle = PALETTE.red;
    context.lineWidth = 3;
    context.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
    let y = py + 52;
    text(`ENCOUNTER — ${foe.def.name.toUpperCase()}`, cx, y, 34, PALETTE.red, 'center', false);
    y += 44;
    // Foe HP as big pips.
    let pips = '';
    for (let i = 0; i < foe.def.hp; i += 1) pips += i < foe.hp ? '●' : '○';
    text(`${foe.def.glyph}  HP ${pips}  (${foe.hp}/${foe.def.hp})`, cx, y, 24, PALETTE.text, 'center', false);
    y += 40;
    text(`IT TELEGRAPHS: ${canSee ? foe.intent : '???'}`, cx, y, 26, PALETTE.gold, 'center', false);
    y += 32;
    text(intentLine(foe, canSee), cx, y, 20, PALETTE.text, 'center', false);
    y += 48;
    text('CHOOSE — every answer has a price:', cx, y, 20, PALETTE.muted, 'center', false);
    y += 36;
    for (const choice of encounter.choices) {
      const label = `[${choice.key}] ${choice.label} — ${choice.cost}`;
      const detail = `    ${choice.detail}`;
      text(label, cx, y, 24, choice.disabled ? '#5a6274' : PALETTE.text, 'center', false);
      y += 28;
      text(detail, cx, y, 18, choice.disabled ? '#5a6274' : PALETTE.muted, 'center', false);
      y += 34;
    }
  }

  /** Paint one frame: top bar, map, side panel, log, then any overlay. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) return;
    drawTopBar(state);
    drawMap(state);
    drawPanel(state);
    drawLog(state);
    if (state.encounter) drawEncounter(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, drawMap, drawPanel, drawLog, drawTopBar };
}
