// Foes: live instances on the map, their telegraphed intents, and the
// stirring that happens when the pass changes. Intents are drawn from the
// seeded stream, so the same seed always telegraphs the same way.
import { INTENTS } from './names.js';
import { pickWeighted } from './random.js';

/** Roll a fresh intent for a foe from its own table. */
export function rollIntent(random, foe) {
  const entry = pickWeighted(random, foe.def.intents);
  foe.intent = entry.kind;
  return foe.intent;
}

/** The intent's display text, or a hidden line when the player has no Lantern. */
export function intentLine(foe, canSee) {
  if (!canSee) return 'The foe shifts in the dark — you cannot read its intent. (Lantern?)';
  const intent = INTENTS[foe.intent];
  if (!intent) return 'The foe waits.';
  return `${foe.def.name} ${intent.text}.`;
}

/** Does this intent call for help (HOWL / WAIL / RING / CAW / SHRIEK)? */
export function intentCallsHelp(kind) {
  return kind === 'HOWL' || kind === 'WAIL' || kind === 'RING' || kind === 'CAW' || kind === 'SHRIEK';
}

/** Does this intent hit the player if it is not dodged or stopped? */
export function intentHits(kind) {
  return kind === 'LUNGE' || kind === 'SNAP' || kind === 'THROW' || kind === 'DIVE' || kind === 'PECK' || kind === 'LATCH' || kind === 'DEMAND';
}

/** The extra damage an intent carries (LUNGE and DIVE hit one harder). */
export function intentBonus(kind) {
  const intent = INTENTS[kind];
  return intent ? intent.damage : 0;
}

/** When the pass changes, every living foe is stirred: +1 damage, shown red. */
export function stirFoes(foes) {
  for (const foe of foes) foe.stirred = true;
}

/** A stirred foe hits one harder. */
export function foeDamage(foe) {
  return foe.def.dmg + (foe.stirred ? 1 : 0);
}
