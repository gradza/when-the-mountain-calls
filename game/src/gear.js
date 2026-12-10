// Gear: what the player carries, what each piece does, and which pieces
// gate which danger. Tools are kept for the run; consumables are spent.
// The world asks this module, never the raw tables, so the rules live here.
import { GEAR_BY_ID } from './names.js';

export function gearDef(id) {
  return GEAR_BY_ID[id];
}

/** The player's starting kit: rations and a torch, so the opening is fair. */
export function startingGear() {
  return [
    { id: 'rations', count: 1 },
    { id: 'torch', count: 1 },
  ];
}

/** Does the player carry this gear (any count)? */
export function hasGear(carried, id) {
  return carried.some((g) => g.id === id && g.count > 0);
}

/** Add one piece (stacking consumables); returns the new list. */
export function addGear(carried, id) {
  const next = carried.map((g) => ({ ...g }));
  const found = next.find((g) => g.id === id);
  if (found) found.count += 1;
  else next.push({ id, count: 1 });
  return next;
}

/** Spend one consumable; returns the new list (or the same list if absent). */
export function spendGear(carried, id) {
  const next = carried.map((g) => ({ ...g }));
  const found = next.find((g) => g.id === id);
  if (!found || found.count <= 0) return carried;
  found.count -= 1;
  return next.filter((g) => g.count > 0);
}

/** Strike damage: base 3, +2 with the Silver Dagger, +1 with the Pick vs beasts. */
export function strikeDamage(carried, foeDef) {
  let damage = 3;
  if (hasGear(carried, 'dagger')) damage += 2;
  if (hasGear(carried, 'pick') && (foeDef.id === 'wyrm' || foeDef.id === 'wolf')) damage += 1;
  return damage;
}

/** Damage taken from a foe's hit, after the Storm Cloak's protection. */
export function damageTaken(carried, foeDef, base) {
  if (hasGear(carried, 'stormcloak') && (foeDef.id === 'harpy' || foeDef.id === 'bat')) {
    return Math.max(0, base - 1);
  }
  return base;
}

/** The gear that gates each region hazard, or null when the region is safe. */
export function hazardGate(region) {
  if (!region || !region.hazard) return null;
  if (region.hazard === 'cold') return { gear: 'cloak', name: 'Warm Cloak', harm: 'cold' };
  if (region.hazard === 'slip') return { gear: 'crampons', name: 'Crampons', harm: 'slipping' };
  if (region.hazard === 'dark') return { gear: 'bell', name: 'Bell Charm', harm: 'the dark dead' };
  return null;
}

/** Can the player's strike hurt this foe at all? Every foe can be hurt — a
 * wraith without the Bell Charm is only resistant (see resistDamage), never
 * immune, so no foe is ever a wall the run cannot pass. */
export function canHurt(carried, foeDef) {
  return true;
}

/** Strike damage against a resistant foe without its breaking gear: 1. */
export function resistDamage(carried, foeDef) {
  if (foeDef.resistantWithout && !hasGear(carried, foeDef.resistantWithout)) return 1;
  return null;
}

/** The Bell Charm's bonus: wights and wraiths take +4 and cannot act. */
export function bellBonus(carried, foeDef) {
  if (!hasGear(carried, 'bell')) return 0;
  if (foeDef.id === 'wight' || foeDef.id === 'wraith' || foeDef.id === 'ringer' || foeDef.id === 'toll') return 4;
  return 0;
}
