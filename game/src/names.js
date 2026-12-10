// Every named thing in the pass: the nine regions, the twelve foes, the
// eighteen gear pieces and the three quests. Names are data, not spawn
// tables: the map generator places them, the encounter system fights them,
// and the HUD names them, all from these tables.

// Regions in pass order, serpentine: 1-2-3 climb the low trail, 4-5-6 cross
// the middle, 7-8-9 climb to the cairn. x/y/w/h are map tiles.
export const REGIONS = [
  { id: 1, name: 'Pinegate Trail', x: 1, y: 15, w: 12, h: 5, theme: 'pines', hazard: null,
    blurb: 'The trailhead. Pines sigh; the mountain waits.' },
  { id: 2, name: "Crows' Crag", x: 14, y: 15, w: 12, h: 5, theme: 'crows', hazard: null,
    blurb: 'Crows watch from black rock. Something nests here.' },
  { id: 3, name: 'The Weeping Stair', x: 27, y: 15, w: 12, h: 5, theme: 'stairs', hazard: null,
    blurb: 'Wet steps climb past weeping stone faces.' },
  { id: 4, name: 'Frostmelt Ford', x: 27, y: 10, w: 12, h: 4, theme: 'ford', hazard: 'cold',
    blurb: 'Knee-deep meltwater. COLD: no Warm Cloak, -1 stamina/turn.' },
  { id: 5, name: 'Shrine of the Pale Bell', x: 14, y: 10, w: 12, h: 4, theme: 'shrine', hazard: null,
    blurb: 'A cracked bell hangs silent over offerings.' },
  { id: 6, name: 'The Hollow Toll', x: 1, y: 10, w: 12, h: 4, theme: 'toll', hazard: null,
    blurb: 'A toll-keeper’s hut, door open, keeper gone.' },
  { id: 7, name: "Gale's Teeth", x: 1, y: 5, w: 12, h: 4, theme: 'gale', hazard: 'slip',
    blurb: 'Wind-scoured teeth of rock. SLIP: no Crampons, -1 HP / 3 turns.' },
  { id: 8, name: 'The Sunken Chapel', x: 14, y: 5, w: 12, h: 4, theme: 'chapel', hazard: 'dark',
    blurb: 'A drowned chapel. DARK: the dead here fear the Bell Charm.' },
  { id: 9, name: 'The Summit Cairn', x: 27, y: 1, w: 12, h: 8, theme: 'cairn', hazard: null,
    blurb: 'The cairn at the top of the world. The quest waits here.' },
];

// The gates between neighbouring regions: the serpentine path. Each gate is
// one walkable tile in the wall band between two regions.
export const GATES = [
  { a: 1, b: 2, x: 13, y: 17 },
  { a: 2, b: 3, x: 26, y: 17 },
  { a: 3, b: 4, x: 32, y: 14 },
  { a: 4, b: 5, x: 26, y: 11 },
  { a: 5, b: 6, x: 13, y: 11 },
  { a: 6, b: 7, x: 6, y: 9 },
  { a: 7, b: 8, x: 13, y: 6 },
  { a: 8, b: 9, x: 26, y: 6 },
];

// Foe intents. LUNGE/SNAP/THROW/DIVE hit hard or fast; HOWL-family calls
// for help (raises noise); FEINT baits a strike into a counter; RETREAT
// means the foe is leaving and a strike is free.
export const INTENTS = {
  LUNGE: { label: 'LUNGE', text: 'rears back — a heavy blow is coming', damage: 1 },
  SNAP: { label: 'SNAP', text: 'snaps fast — a quick bite', damage: 0 },
  THROW: { label: 'THROW', text: 'winds up to hurl a stone', damage: 0 },
  DIVE: { label: 'DIVE', text: 'circles high — it will dive', damage: 1 },
  HOWL: { label: 'HOWL', text: 'throws its head back to call for help', damage: 0 },
  WAIL: { label: 'WAIL', text: 'wails — the sound pulls things near', damage: 0 },
  RING: { label: 'RING', text: 'raises its hammer to the bell', damage: 0 },
  LATCH: { label: 'LATCH', text: 'reaches to latch on and drain you', damage: 0 },
  DEMAND: { label: 'DEMAND', text: 'holds out a palm — pay the toll or bleed', damage: 0 },
  FEINT: { label: 'FEINT', text: 'twitches left — a baited opening', damage: 0 },
  RETREAT: { label: 'RETREAT', text: 'edges away — it wants out', damage: 0 },
  PECK: { label: 'PECK', text: 'hops close, beak aimed low', damage: 0 },
  CAW: { label: 'CAW', text: 'caws — more crows are listening', damage: 0 },
};

// gearAnswer: the gear id whose use ends or cripples this foe; null means
// only the universal answers (Smoke Bomb) apply.
export const FOES = [
  { id: 'crow', name: 'Ash Crow', glyph: 'c', hp: 3, dmg: 1, regions: [2],
    intents: [{ kind: 'PECK', weight: 4 }, { kind: 'CAW', weight: 3 }, { kind: 'RETREAT', weight: 2 }],
    gearAnswer: 'mirror', answerText: 'The Mirror Shard flashes — the crow flees its own glare!' },
  { id: 'wolf', name: 'Crag Wolf', glyph: 'w', hp: 5, dmg: 2, regions: [2, 6],
    intents: [{ kind: 'LUNGE', weight: 4 }, { kind: 'SNAP', weight: 3 }, { kind: 'HOWL', weight: 2 }],
    gearAnswer: 'wolfbane', answerText: 'The Wolfbane reeks — the wolf whines and runs!' },
  { id: 'imp', name: 'Pebble Imp', glyph: 'i', hp: 4, dmg: 1, regions: [3],
    intents: [{ kind: 'THROW', weight: 4 }, { kind: 'FEINT', weight: 3 }, { kind: 'RETREAT', weight: 2 }],
    gearAnswer: 'smoke', answerText: 'Smoke swallows the stair — the imp scrabbles away blind!' },
  { id: 'wight', name: 'Weeping Wight', glyph: 'W', hp: 6, dmg: 2, regions: [3, 5],
    intents: [{ kind: 'LUNGE', weight: 3 }, { kind: 'WAIL', weight: 3 }, { kind: 'RETREAT', weight: 1 }],
    gearAnswer: 'bell', answerText: 'The Bell Charm rings true — the wight crumbles to salt!' },
  { id: 'mite', name: 'Frost Mite', glyph: 'm', hp: 3, dmg: 1, regions: [4],
    intents: [{ kind: 'SNAP', weight: 5 }, { kind: 'RETREAT', weight: 2 }],
    gearAnswer: 'torch', answerText: 'Torchlight! The mite shrivels from the flame!' },
  { id: 'leech', name: 'Ford Leech', glyph: 'l', hp: 4, dmg: 2, regions: [4],
    intents: [{ kind: 'LATCH', weight: 4 }, { kind: 'SNAP', weight: 3 }],
    gearAnswer: 'antidote', answerText: 'Antidote on the wound — the leech lets go and dies!' },
  { id: 'ringer', name: 'Bell Ringer', glyph: 'B', hp: 6, dmg: 2, regions: [5],
    intents: [{ kind: 'RING', weight: 3 }, { kind: 'LUNGE', weight: 4 }],
    gearAnswer: 'bell', answerText: 'The Bell Charm answers the bell — the ringer bows and fades!' },
  { id: 'toll', name: 'Toll Wight', glyph: 'T', hp: 7, dmg: 2, regions: [6],
    intents: [{ kind: 'LUNGE', weight: 3 }, { kind: 'SNAP', weight: 3 }, { kind: 'DEMAND', weight: 2 }],
    gearAnswer: 'bell', answerText: 'The Bell Charm pays the old toll — the wight steps aside!' },
  { id: 'harpy', name: 'Gale Harpy', glyph: 'H', hp: 5, dmg: 2, regions: [7],
    intents: [{ kind: 'DIVE', weight: 4 }, { kind: 'SHRIEK', weight: 2 }, { kind: 'FEINT', weight: 3 }],
    gearAnswer: 'mirror', answerText: 'The Mirror Shard catches the sun — the harpy screams away!' },
  { id: 'bat', name: 'Shrieking Bat', glyph: 'b', hp: 3, dmg: 1, regions: [7, 8],
    intents: [{ kind: 'SNAP', weight: 4 }, { kind: 'RETREAT', weight: 3 }],
    gearAnswer: 'torch', answerText: 'Torchlight floods the dark — the bat shrieks off!' },
  { id: 'wraith', name: 'Chapel Wraith', glyph: 'G', hp: 8, dmg: 3, regions: [8],
    intents: [{ kind: 'LUNGE', weight: 3 }, { kind: 'WAIL', weight: 3 }, { kind: 'FEINT', weight: 2 }],
    gearAnswer: 'bell', answerText: 'The Bell Charm burns the wraith to cold ash!',
    resistantWithout: 'bell' },
  { id: 'wyrm', name: 'Summit Wyrm', glyph: 'Y', hp: 12, dmg: 3, regions: [9],
    intents: [{ kind: 'LUNGE', weight: 4 }, { kind: 'THROW', weight: 2 }, { kind: 'HOWL', weight: 2 }],
    gearAnswer: 'drum', answerText: 'The Thunder Drum rolls — the wyrm flees the mountain!' },
];

// The harpy's SHRIEK intent behaves like a howl; it is defined here so the
// intent table above can name it without a duplicate INTENTS entry.
INTENTS.SHRIEK = { label: 'SHRIEK', text: 'inhales — a shriek that calls the wind', damage: 0 };

// Eighteen gear pieces. Tools are kept; consumables are spent. `effect` is
// read by the world and the encounter system; `key` marks a quest key.
export const GEAR = [
  { id: 'lantern', name: 'Lantern', kind: 'tool', effect: 'Reveal foe intents; see in the dark.' },
  { id: 'crampons', name: 'Crampons', kind: 'tool', effect: "Ignore Gale's Teeth slipping." },
  { id: 'cloak', name: 'Warm Cloak', kind: 'tool', effect: 'Ignore Frostmelt Ford cold.' },
  { id: 'pick', name: 'Climbing Pick', kind: 'tool', effect: 'Quest key: RELIC. +1 strike vs beasts.', key: 'relic' },
  { id: 'bell', name: 'Bell Charm', kind: 'tool', effect: 'Quest key: CURSE. Wights & wraiths take +4 and cannot act.', key: 'curse' },
  { id: 'dagger', name: 'Silver Dagger', kind: 'tool', effect: '+2 strike damage.' },
  { id: 'map', name: 'Map of the Pass', kind: 'tool', effect: 'Region names on the map; quest region marked.' },
  { id: 'lockpicks', name: 'Lockpicks', kind: 'tool', effect: '+5 echoes whenever gear is found.' },
  { id: 'stormcloak', name: 'Storm Cloak', kind: 'tool', effect: '-1 damage from harpies and bats.' },
  { id: 'rope', name: 'Rope', kind: 'tool', effect: 'Retreat has no parting swipe.' },
  { id: 'drum', name: 'Thunder Drum', kind: 'tool', effect: 'Quest key: BEAST. Drives out the Summit Wyrm.', key: 'beast' },
  { id: 'mirror', name: 'Mirror Shard', kind: 'consumable', effect: 'Crows & harpies flee its glare.' },
  { id: 'smoke', name: 'Smoke Bomb', kind: 'consumable', effect: 'Any foe flees the smoke.' },
  { id: 'wolfbane', name: 'Wolfbane', kind: 'consumable', effect: 'Wolves flee its reek.' },
  { id: 'torch', name: 'Torch', kind: 'consumable', effect: 'Bats, mites & leeches are blinded.' },
  { id: 'poultice', name: 'Healing Poultice', kind: 'consumable', effect: 'Press U: heal 4 HP.' },
  { id: 'rations', name: 'Iron Rations', kind: 'consumable', effect: 'Press O: restore 6 stamina.' },
  { id: 'antidote', name: 'Antidote', kind: 'consumable', effect: 'Leeches let go and die.' },
];

export const GEAR_BY_ID = Object.fromEntries(GEAR.map((g) => [g.id, g]));
export const FOE_BY_ID = Object.fromEntries(FOES.map((f) => [f.id, f]));

// The three quests. Each seed sets exactly one; the clue names the quest,
// the Summit Cairn, the key gear and the region that gear lies in.
export const QUESTS = [
  { id: 'relic', verb: 'Recover the Sunstone', short: 'RELIC',
    text: 'Recover the Sunstone from the Summit Cairn.',
    keyGear: 'pick', keyName: 'Climbing Pick',
    doneText: 'You pry the Sunstone free — it burns warm as a coal!' },
  { id: 'curse', verb: 'Break the Pale Bell curse', short: 'CURSE',
    text: 'Break the Pale Bell curse at the Summit Cairn.',
    keyGear: 'bell', keyName: 'Bell Charm',
    doneText: 'The Bell Charm rings — the curse shatters like ice!' },
  { id: 'beast', verb: 'Drive out the Summit Wyrm', short: 'BEAST',
    text: 'Drive the Summit Wyrm from the Summit Cairn.',
    keyGear: 'drum', keyName: 'Thunder Drum',
    doneText: 'The Thunder Drum rolls — the wyrm flees the mountain!' },
];

export function regionAt(x, y) {
  for (const r of REGIONS) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r;
  }
  return null;
}
