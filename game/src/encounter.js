// Ordinary encounters: the tactical heart of the game. A foe telegraphs
// one intent; the player picks a priced answer, and the outcome is shown
// on screen. Every choice costs something — stamina, an item, echoes or
// health — and the right answer depends on the intent and the gear carried.
import { COST, NOISE } from './config.js';
import { GEAR_BY_ID } from './names.js';
import { bellBonus, canHurt, damageTaken, hasGear, resistDamage, spendGear, strikeDamage } from './gear.js';
import { foeDamage, intentBonus, intentCallsHelp, intentHits } from './foes.js';

export const CHOICE_STRIKE = 'strike';
export const CHOICE_DODGE = 'dodge';
export const CHOICE_GEAR = 'gear';
export const CHOICE_RETREAT = 'retreat';
export const CHOICE_CONSUMABLE = 'consumable';

/**
 * The choices on offer against this foe, in key order. Each one names its
 * price and what it does, so the panel can show cost and outcome together.
 * Gear answers appear only for gear the player actually carries.
 */
export function buildChoices(state, foe) {
  const carried = state.gear;
  const choices = [];
  const hurt = canHurt(carried, foe.def);
  const resisted = resistDamage(carried, foe.def);
  choices.push({
    id: CHOICE_STRIKE, key: '1', label: 'STRIKE',
    cost: `${COST.strike} stamina`,
    detail: resisted !== null
      ? `RESISTANT — only ${resisted} damage without the Bell Charm`
      : `Deal ${strikeDamage(carried, foe.def) + bellBonus(carried, foe.def)} damage`,
    disabled: !hurt,
  });
  choices.push({
    id: CHOICE_DODGE, key: '2', label: 'DODGE',
    cost: `${COST.dodge} stamina, +${NOISE.dodge} noise`,
    detail: 'Avoid the foe’s blow this turn',
  });
  // Gear answers: the foe's own answer first, then the universal Smoke Bomb.
  const answers = [];
  if (foe.def.gearAnswer && hasGear(carried, foe.def.gearAnswer) && foe.def.gearAnswer !== 'smoke') {
    answers.push(foe.def.gearAnswer);
  }
  if (hasGear(carried, 'smoke')) answers.push('smoke');
  let key = 3;
  for (const gearId of answers) {
    const def = GEAR_BY_ID[gearId];
    choices.push({
      id: CHOICE_GEAR, key: String(key), label: `USE ${def.name.toUpperCase()}`,
      cost: def.kind === 'consumable' ? '1 × ' + def.name : def.name + ' (kept)',
      detail: def.id === 'smoke' ? 'The foe flees the smoke' : foe.def.answerText,
      gearId: def.id,
    });
    key += 1;
  }
  // Healing and eating inside a fight: the turn passes and the foe acts,
  // so it is a real trade — health or stamina now, a blow in return.
  if (hasGear(carried, 'poultice')) {
    choices.push({
      id: CHOICE_CONSUMABLE, key: String(key), label: 'USE POULTICE',
      cost: '1 × Poultice, the foe acts',
      detail: 'Heal 4 HP now',
      itemId: 'poultice',
    });
    key += 1;
  }
  if (hasGear(carried, 'rations')) {
    choices.push({
      id: CHOICE_CONSUMABLE, key: String(key), label: 'EAT RATIONS',
      cost: '1 × Rations, the foe acts',
      detail: 'Restore 6 stamina now',
      itemId: 'rations',
    });
    key += 1;
  }
  choices.push({
    id: CHOICE_RETREAT, key: String(key), label: 'RETREAT',
    cost: hasGear(carried, 'rope') ? 'Free (Rope)' : 'A parting swipe: 1 HP',
    detail: 'Step back; the encounter ends',
  });
  return choices;
}

/**
 * Resolve one choice. Mutates the world state and the foe, and returns the
 * outcome lines to show on screen, plus whether the encounter is over and
 * whether the foe died or fled. `random` is the seeded stream.
 */
export function resolveChoice(state, foe, choice, random) {
  const lines = [];
  const carried = state.gear;
  let over = false;
  let foeDead = false;
  let foeFled = false;
  // A foe blinded last turn loses this turn: capture and clear the flag up
  // front, so a Torch used this turn blinds the NEXT turn, not this one.
  const wasBlinded = foe.blinded === true;
  foe.blinded = false;
  // The strike's damage: a resistant foe without its breaking gear takes 1.
  const resisted = resistDamage(carried, foe.def);
  const strikeDmg = resisted !== null ? resisted : strikeDamage(carried, foe.def) + bellBonus(carried, foe.def);

  if (choice.id === CHOICE_STRIKE) {
    if (state.stamina < COST.strike) {
      // Strained strike: half damage, and the effort costs health.
      const damage = Math.max(1, Math.floor(strikeDmg / 2));
      foe.hp -= damage;
      state.hp -= 1;
      lines.push(`Strained strike! You hit for ${damage} — the effort costs you 1 HP.`);
    } else {
      state.stamina -= COST.strike;
      const damage = strikeDmg;
      if (foe.intent === 'FEINT') {
        lines.push(`FEINT! Your strike cuts air — the ${foe.def.name} counters!`);
      } else {
        foe.hp -= damage;
        lines.push(
          resisted !== null
            ? `You strike the ${foe.def.name} for ${damage} — it barely feels it! (Bell Charm?)`
            : `You strike the ${foe.def.name} for ${damage}!`,
        );
      }
    }
    if (foe.hp <= 0) {
      foeDead = true;
      over = true;
      lines.push(`The ${foe.def.name} falls! +${10} echoes.`);
    } else if (foe.intent === 'RETREAT') {
      foeFled = true;
      over = true;
      lines.push(`It was already leaving — the ${foe.def.name} flees!`);
    } else if (foe.intent === 'FEINT' || foe.intent === 'LUNGE' || foe.intent === 'DIVE') {
      // The foe's blow lands: a trade, or a counter after a feint — unless
      // it is still blinking from the Torch, or stilled by the Bell Charm.
      if (wasBlinded) {
        lines.push(`The ${foe.def.name} blinks, blinded — its blow goes wide!`);
      } else if (bellBonus(carried, foe.def) > 0) {
        lines.push(`The Bell Charm stills the ${foe.def.name} — it cannot strike back!`);
      } else {
        const taken = damageTaken(carried, foe.def, foeDamage(foe) + intentBonus(foe.intent));
        state.hp -= taken;
        lines.push(`The ${foe.def.name} ${foe.intent === 'FEINT' ? 'counters' : 'hits back'} — you take ${taken}!`);
      }
    } else if (intentHits(foe.intent)) {
      if (wasBlinded) {
        lines.push(`The ${foe.def.name} blinks, blinded — its blow goes wide!`);
      } else if (bellBonus(carried, foe.def) > 0) {
        lines.push(`The Bell Charm stills the ${foe.def.name} — it cannot strike back!`);
      } else {
        const taken = damageTaken(carried, foe.def, foeDamage(foe) + intentBonus(foe.intent));
        state.hp -= taken;
        lines.push(`The ${foe.def.name} hits you — you take ${taken}!`);
      }
    }
  } else if (choice.id === CHOICE_DODGE) {
    if (state.stamina < COST.dodge) {
      state.stamina = 0;
      lines.push('Too winded to dodge — you stumble in place.');
      if (intentHits(foe.intent)) {
        const taken = damageTaken(carried, foe.def, foeDamage(foe) + intentBonus(foe.intent));
        state.hp -= taken;
        lines.push(`The ${foe.def.name} hits you — you take ${taken}!`);
      }
    } else {
      state.stamina -= COST.dodge;
      state.noise += NOISE.dodge;
      lines.push(`You dodge clear of the ${foe.def.name}'s ${foe.intent}!`);
      if (intentCallsHelp(foe.intent)) {
        state.noise += NOISE.howl;
        lines.push(`Its call still rings out — noise +${NOISE.howl}!`);
      }
    }
  } else if (choice.id === CHOICE_GEAR) {
    const gearId = choice.gearId;
    const def = GEAR_BY_ID[gearId];
    // Tools are kept; only consumables are spent. A quest key must never
    // be eaten by the fight that was meant to need it.
    if (def.kind === 'consumable') state.gear = spendGear(carried, gearId);
    if (gearId === 'smoke') {
      foeFled = true;
      over = true;
      lines.push('Smoke billows — the foe cannot see you. It flees!');
    } else if (gearId === 'torch' && (foe.def.id === 'bat' || foe.def.id === 'mite' || foe.def.id === 'leech')) {
      foe.blinded = true;
      lines.push(`Torchlight! The ${foe.def.name} is blinded — it cannot strike next turn.`);
    } else if (gearId === 'antidote' && foe.def.id === 'leech') {
      foe.hp -= 2;
      lines.push(`Antidote on the wound — the leech lets go, hurt for 2!`);
      if (foe.hp <= 0) {
        foeDead = true;
        over = true;
        lines.push(`The ${foe.def.name} dies! +${10} echoes.`);
      }
    } else {
      // The foe's own gear answer: it flees, or the Bell Charm destroys it.
      foeFled = true;
      over = true;
      lines.push(foe.def.answerText);
      if (gearId === 'bell' && (foe.def.id === 'wight' || foe.def.id === 'wraith')) {
        foeDead = true;
        lines.push(`The ${foe.def.name} is destroyed! +${10} echoes.`);
      }
    }
    if (!over && intentCallsHelp(foe.intent)) {
      state.noise += NOISE.howl;
      lines.push(`Its call still rings out — noise +${NOISE.howl}!`);
    }
  } else if (choice.id === CHOICE_CONSUMABLE) {
    const itemId = choice.itemId;
    state.gear = spendGear(carried, itemId);
    if (itemId === 'poultice') {
      state.hp = Math.min(12, state.hp + 4);
      lines.push('You press the poultice to the wound: +4 HP.');
    } else {
      state.stamina = Math.min(10, state.stamina + 6);
      lines.push('You eat the rations: +6 stamina.');
    }
    // The turn passes: the foe's telegraphed move still lands.
    if (!wasBlinded && intentHits(foe.intent)) {
      const taken = damageTaken(carried, foe.def, foeDamage(foe) + intentBonus(foe.intent));
      state.hp -= taken;
      lines.push(`While you eat, the ${foe.def.name} hits you — you take ${taken}!`);
    } else if (wasBlinded) {
      lines.push(`The ${foe.def.name} blinks, blinded — it loses its turn.`);
    }
    if (!wasBlinded && intentCallsHelp(foe.intent)) {
      state.noise += NOISE.howl;
      lines.push(`Its call rings out — noise +${NOISE.howl}!`);
    }
  } else if (choice.id === CHOICE_RETREAT) {
    over = true;
    foeFled = true;
    if (foe.intent === 'RETREAT') {
      lines.push('You both back away. The encounter ends.');
    } else if (hasGear(carried, 'rope')) {
      lines.push('You slip away on the rope — no parting swipe.');
    } else {
      state.hp -= 1;
      lines.push('You retreat — the foe lands a parting swipe: 1 HP.');
    }
  }

  // A foe blinded last turn loses this turn (and cannot call for help);
  // otherwise a howl-family intent still raises the noise even when the
  // foe was hurt. (The STRIKE branch already printed the blinded line.)
  if (!over && wasBlinded && choice.id !== CHOICE_STRIKE) {
    lines.push(`The ${foe.def.name} blinks, blinded — it loses its turn.`);
  } else if (!over && !wasBlinded && intentCallsHelp(foe.intent) && choice.id !== CHOICE_DODGE && choice.id !== CHOICE_GEAR && choice.id !== CHOICE_CONSUMABLE) {
    state.noise += NOISE.howl;
    lines.push(`Its call rings out — noise +${NOISE.howl}!`);
  }

  return { lines, over, foeDead, foeFled };
}
