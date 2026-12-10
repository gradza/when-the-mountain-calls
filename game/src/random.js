// A small seeded random number generator (mulberry32) plus the helpers the
// pass generator uses. The same seed gives the same mountain, which is what
// makes the game fair and the screenshot scenes repeatable. No Math.random
// is used for gameplay anywhere: every stream comes from a seed.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Turn a short string into a 32-bit seed, so "7" and "mountain" both work. */
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** An integer in [min, max] from a random stream. */
export function intBetween(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** Pick one element of an array from a random stream. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** Pick one element weighted by each entry's `weight` (default 1). */
export function pickWeighted(random, list) {
  let total = 0;
  for (const entry of list) total += entry.weight ?? 1;
  let roll = random() * total;
  for (const entry of list) {
    roll -= entry.weight ?? 1;
    if (roll <= 0) return entry;
  }
  return list[list.length - 1];
}

/** A fresh Fisher-Yates shuffle that never touches the input array. */
export function shuffled(random, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
