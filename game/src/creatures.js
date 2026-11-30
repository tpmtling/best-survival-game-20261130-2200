// The threat: wolves that come out of the treeline at night, circle the
// firelight, and close in on anyone caught away from it.
import { BUILD_DEFS, WOLF_BITE, WOLF_BITE_COOLDOWN, WOLF_FEAR_RADIUS, WOLF_HP, WOLF_SPEED } from './config.js';
import { dist } from './random.js';
import { clampToWorld } from './world.js';

export function wolvesForNight(day) {
  return Math.min(1 + day, 5);
}

export function spawnNightWolves(state) {
  const count = wolvesForNight(state.day);
  const p = state.player;
  for (let i = 0; i < count; i += 1) {
    // Wolves slip out of the treeline just beyond sight, so they arrive
    // while the night is still young instead of hiking across the map.
    const a = state.rng() * Math.PI * 2;
    const r = 520 + state.rng() * 120;
    const x = p.x + Math.cos(a) * r;
    const y = p.y + Math.sin(a) * r;
    const pos = { x: Math.max(60, Math.min(2140, x)), y: Math.max(60, Math.min(1340, y)) };
    state.wolves.push({ x: pos.x, y: pos.y, hp: WOLF_HP, biteCd: 0, flash: 0, mode: 'hunt', howl: 0.5 + state.rng() * 1.5, seed: state.rng() * 10 });
  }
  state.floaters.push({ x: p.x, y: p.y - 60, text: `Night ${state.day} — ${count} ${count === 1 ? 'wolf' : 'wolves'} approach!`, life: 2.2, color: '#c9d4ff' });
  state.sfx.push('howl');
}

function nearestFire(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of state.builds) {
    if (b.kind !== 'campfire' || !b.lit) continue;
    const d = dist(x, y, b.x, b.y);
    if (d < bestD) { best = b; bestD = d; }
  }
  return { fire: best, d: bestD };
}

export function updateWolves(state, dt) {
  const p = state.player;
  for (const w of state.wolves) {
    if (w.hp <= 0) continue;
    w.flash = Math.max(0, (w.flash || 0) - dt);
    w.biteCd = Math.max(0, w.biteCd - dt);
    w.howl = Math.max(0, (w.howl || 0) - dt);
    const { fire, d: fireD } = nearestFire(state, w.x, w.y);
    const dp = dist(w.x, w.y, p.x, p.y);
    const torchD = p.torchLit ? dist(w.x, w.y, p.x, p.y) : Infinity;
    // A wolf keeps its distance from firelight and from a lit torch.
    const feared = (fire && fireD < WOLF_FEAR_RADIUS) || torchD < 130;
    let tx;
    let ty;
    if (feared) {
      // Circle the fire at the edge of the light, waiting.
      const cx = fire ? fire.x : p.x;
      const cy = fire ? fire.y : p.y;
      const a = Math.atan2(w.y - cy, w.x - cx) + dt * 0.5;
      tx = cx + Math.cos(a) * (WOLF_FEAR_RADIUS + 10);
      ty = cy + Math.sin(a) * (WOLF_FEAR_RADIUS + 10);
      w.mode = 'circle';
    } else {
      tx = p.x;
      ty = p.y;
      w.mode = 'hunt';
    }
    const d = dist(w.x, w.y, tx, ty);
    if (d > 4) {
      const step = Math.min(d, WOLF_SPEED * dt);
      w.x += ((tx - w.x) / d) * step;
      w.y += ((ty - w.y) / d) * step;
      const pos = clampToWorld(w.x, w.y, 16);
      w.x = pos.x;
      w.y = pos.y;
    }
    w.facing = Math.atan2(p.y - w.y, p.x - w.x);
    if (dp < 42 && w.biteCd <= 0 && state.screen === 'play') {
      p.hp -= WOLF_BITE;
      w.biteCd = WOLF_BITE_COOLDOWN;
      state.particles.push({ x: p.x, y: p.y - 10, vx: 0, vy: -40, life: 0.5, maxLife: 0.5, color: '#ff5a4e', size: 4 });
      state.floaters.push({ x: p.x, y: p.y - 34, text: `-${WOLF_BITE}`, life: 0.9, color: '#ff8a7a' });
      state.sfx.push('bite');
      if (p.hp <= 0) {
        p.hp = 0;
        state.screen = 'over';
        state.sfx.push('gameover');
      }
    }
  }
  state.wolves = state.wolves.filter((w) => w.hp > 0);
}
