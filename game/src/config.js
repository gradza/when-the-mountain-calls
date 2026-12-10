// WHEN THE MOUNTAIN CALLS — tuning, palette and layout in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The map is 40 columns by 20 rows of 24px cells: big enough that the @ and
// the foes stay visible when a screenshot is shrunk to 400px.
export const MAP = { cols: 40, rows: 20, cell: 24, x: 8, y: 96 };
export const PANEL = { x: 976, y: 96, width: 296, height: 480 };
export const LOG = { x: 8, y: 584, width: 1264, height: 128 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const PLAYER = { maxHp: 12, maxStamina: 10, startHp: 12, startStamina: 10 };

export const COST = { strike: 2, dodge: 1, rest: 0, retreat: 0 };
export const RESTORE = { restStamina: 3, restNoise: 1, poulticeHp: 4, rationsStamina: 6 };

export const SCORE = {
  foe: 10,
  gear: 5,
  regionFirstVisit: 2,
  quest: 50,
  hpBonus: 2,
  staminaBonus: 1,
};

export const NOISE = { dodge: 1, rest: 1, howl: 3, summonAt: 10 };

export const PALETTE = {
  backdrop: '#0d0f14',
  mapBg: '#141824',
  wall: '#3a4152',
  floor: '#232838',
  floorAlt: '#1e2331',
  regionLine: '#4a5468',
  player: '#ffd94d',
  foe: '#ff6b5e',
  foeStirred: '#ff2e1f',
  gear: '#7ee787',
  quest: '#ff9ff3',
  gate: '#8b93a3',
  rockfall: '#6b5d4f',
  trail: '#c9a86a',
  water: '#3d7ea6',
  tree: '#4d7c4d',
  snow: '#cdd6e4',
  panel: '#1a1e2a',
  panelEdge: '#4a5468',
  text: '#eef1f5',
  muted: '#9aa3b5',
  gold: '#f2c94c',
  red: '#ff6b5e',
  green: '#7ee787',
  blue: '#6cb6ff',
  purple: '#d2a8ff',
};

export const FONT = '"Courier New", ui-monospace, Menlo, monospace';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Title catalogs the counts: 9 regions, 12 foes, 18 gear, 3 quests. */
export const TITLE = 'WHEN THE MOUNTAIN CALLS';
export const TITLE_SUB = '9 Regions  ·  12 Foes  ·  18 Gear  ·  3 Quests';
export const BEST_KEY = 'mountain-calls.best';
