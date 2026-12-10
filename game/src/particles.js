// Hit feedback: ASCII burst particles and floating damage numbers. The
// particles are glyphs ('*', '+', 'x', '#') thrown from the hit point with
// a short life, so a strike reads as an impact even at 400px.
import { createRandom } from './random.js';

const GLYPHS = ['*', '+', 'x', '#', "'"];
const MAX_PARTICLES = 120;

export function createParticles(seed) {
  const random = createRandom(seed ^ 0x9e3779b9);
  const particles = [];
  const floats = [];

  function burst(x, y, color, count = 14) {
    for (let i = 0; i < count; i += 1) {
      if (particles.length >= MAX_PARTICLES) return;
      const angle = random() * Math.PI * 2;
      const speed = 40 + random() * 140;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.45 + random() * 0.35,
        age: 0,
        glyph: GLYPHS[Math.floor(random() * GLYPHS.length)],
        color,
        size: 14 + Math.floor(random() * 10),
      });
    }
  }

  function floatText(x, y, text, color) {
    floats.push({ x, y, text, color, age: 0, life: 1.1 });
    if (floats.length > 12) floats.shift();
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i];
      f.age += dt;
      f.y -= 34 * dt;
      if (f.age >= f.life) floats.splice(i, 1);
    }
  }

  function draw(context) {
    for (const p of particles) {
      context.globalAlpha = Math.max(0, 1 - p.age / p.life);
      context.fillStyle = p.color;
      context.font = `bold ${p.size}px "Courier New", monospace`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(p.glyph, p.x, p.y);
    }
    for (const f of floats) {
      context.globalAlpha = Math.max(0, 1 - f.age / f.life);
      context.fillStyle = f.color;
      context.font = 'bold 24px "Courier New", monospace';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(f.text, f.x, f.y);
    }
    context.globalAlpha = 1;
  }

  return { burst, floatText, update, draw };
}
