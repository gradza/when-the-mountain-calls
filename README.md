[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/gradza/when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/gradza/when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls — 9 Regions, 12 Foes, 18 Gear, 3 Quests

An original desktop-browser ASCII roguelike, built for the
[make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
"When the Mountain Calls: The ASCII Roguelike". No network, no files but
its own: static HTML + ES modules, seeded and deterministic.

## The game

Climb a seeded mountain pass of **nine connected regions** as `@`, the
adventurer. Each seed sets exactly **one quest** — recover the Sunstone,
break the Pale Bell curse, or drive out the Summit Wyrm — and a **true
clue** names the quest, the Summit Cairn, the key gear and the region
that gear lies in. Gear found in the pass gates danger: Crampons for
Gale's Teeth, a Warm Cloak for Frostmelt Ford, a Bell Charm for the dead
of the Sunken Chapel, a Lantern to read a foe's intent at all. Do the
quest at the cairn and **the pass changes on the way back**: the Weeping
Stair seals under rockfall, a goat trail opens, the foes stir. Death
ends the run; the run reports its outcome.

## The tactical heart

Every **ordinary encounter** is a real choice. The foe telegraphs one
intent — LUNGE, SNAP, THROW, DIVE, HOWL, WAIL, FEINT, RETREAT and more
— and you answer with a priced move: STRIKE (2 stamina), DODGE
(1 stamina, +1 noise), a gear answer (Smoke Bomb, Wolfbane, Torch,
Mirror Shard, Bell Charm, Antidote), a poultice or rations (the foe
still acts), or RETREAT (a parting swipe, free with Rope). Stamina,
noise and visibility trade against each other; noise draws foes;
echoes score foes, gear, first visits and the quest, with your
remaining health and stamina as the final bonus.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Move with arrows, WASD or HJKL. `1-4` answer a foe. `E` does the quest
on the cairn stone (◆). `.` rests. `U` heals, `O` eats, `P` pauses,
`?` shows the how-to, `M` mutes. `?seed=N` fixes the mountain;
`?shot=start|encounter|return|end&seed=N` stages a screenshot scene.

## Structure

`game/src/` holds one job per file: `config`, `random`, `names`,
`mapgen`, `gear`, `foes`, `encounter`, `quest`, `world`, `autopilot`,
`audio`, `input`, `particles`, `render`, `screens`, `shots`, `main`.
`main.ts` (Node 22) hands the game in: it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json`.

ASCII only — no external art. Original work by Brio (gradz).
