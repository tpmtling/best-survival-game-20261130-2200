// The world: where the trees, rocks, bushes and grass grow, the pond that
// waters nothing but the view, and the clock that turns day into night.
import { DAWN_END, DAY_END, DAY_LENGTH, DUSK_END, NODE_COUNTS, WORLD_H, WORLD_W } from './config.js';
import { clamp, mulberry32, range } from './random.js';

let nodeId = 1;

export function phaseAt(dayTime) {
  if (dayTime < DAWN_END) return 'dawn';
  if (dayTime < DAY_END) return 'day';
  if (dayTime < DUSK_END) return 'dusk';
  return 'night';
}

// 1.0 at noon, about 0.22 in the dead of night. Dawn and dusk ramp between.
export function lightAt(dayTime) {
  if (dayTime < DAWN_END) return 0.45 + 0.55 * (dayTime / DAWN_END);
  if (dayTime < DAY_END) return 1;
  if (dayTime < DUSK_END) return 1 - 0.75 * ((dayTime - DAY_END) / (DUSK_END - DAY_END));
  return 0.25;
}

function scatter(rng, kind, count, avoid) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard += 1;
    const x = range(rng, 90, WORLD_W - 90);
    const y = range(rng, 90, WORLD_H - 90);
    if (avoid.some((a) => Math.hypot(x - a.x, y - a.y) < a.r)) continue;
    if (out.some((n) => Math.hypot(x - n.x, y - n.y) < 70)) continue;
    out.push({ id: nodeId++, kind, x, y, hp: kind === 'tree' || kind === 'rock' ? 3 : 1, sway: rng() * Math.PI * 2, size: range(rng, 0.85, 1.2) });
  }
  return out;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  nodeId = 1;
  const centre = { x: WORLD_W / 2, y: WORLD_H / 2, r: 220 };
  const pond = { x: range(rng, 350, WORLD_W - 350), y: range(rng, 300, WORLD_H - 300), rx: range(rng, 130, 180), ry: range(rng, 80, 120) };
  const avoid = [centre, { x: pond.x, y: pond.y, r: Math.max(pond.rx, pond.ry) + 60 }];
  const nodes = [
    ...scatter(rng, 'tree', NODE_COUNTS.tree, avoid),
    ...scatter(rng, 'rock', NODE_COUNTS.rock, avoid),
    ...scatter(rng, 'bush', NODE_COUNTS.bush, avoid),
    ...scatter(rng, 'grass', NODE_COUNTS.grass, avoid),
  ];
  // A few decorative flowers and pebbles, kept with the world so the
  // screenshots always show the same meadow.
  const decor = [];
  for (let i = 0; i < 90; i += 1) {
    decor.push({ x: range(rng, 40, WORLD_W - 40), y: range(rng, 40, WORLD_H - 40), kind: rng() < 0.6 ? 'flower' : 'pebble', hue: Math.floor(range(rng, 0, 360)) });
  }
  return { seed, nodes, pond, decor, centre, respawns: [] };
}

// A harvested node grows back elsewhere after its timer, so the world
// never runs dry while the player keeps gathering.
export function updateWorld(world, dt) {
  for (let i = world.respawns.length - 1; i >= 0; i -= 1) {
    const r = world.respawns[i];
    r.in -= dt;
    if (r.in > 0) continue;
    world.respawns.splice(i, 1);
    const rng = mulberry32((world.seed ^ 0x9e3779b9) + r.kind.length * 7919 + Math.floor(r.in * -1000) + world.nodes.length);
    const placed = scatter(rng, r.kind, 1, [{ x: world.centre.x, y: world.centre.y, r: 200 }, { x: world.pond.x, y: world.pond.y, r: 200 }]);
    if (placed.length > 0) world.nodes.push(placed[0]);
  }
}

export function dayTimeOf(state) {
  return state.time % DAY_LENGTH;
}

export function describeDay(state) {
  const t = dayTimeOf(state);
  const phase = phaseAt(t);
  const mins = Math.floor((t / DAY_LENGTH) * 24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return { phase, light: lightAt(t), clock: `${hh}:${mm}` };
}

export function clampToWorld(x, y, radius) {
  return {
    x: clamp(x, radius + 20, WORLD_W - radius - 20),
    y: clamp(y, radius + 20, WORLD_H - radius - 20),
  };
}
