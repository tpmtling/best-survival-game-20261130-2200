// The player: movement, the hatchet swing, eating, and building.
// Every action the player takes goes through here so the autopilot and the
// real keyboard drive the exact same rules.
import {
  BERRY_FOOD, BUILD_DEFS, HEAL_NEAR_FIRE, HEAL_NEAR_SHELTER, HUNGER_DRAIN,
  MEAT_FOOD, MEAT_HEAL, NODE_DEFS, PLAYER_MAX_HP, PLAYER_MAX_HUNGER,
  PLAYER_RADIUS, PLAYER_SPEED, STARVE_DPS, SWING_ARC, SWING_COOLDOWN,
  SWING_RANGE, SWING_TIME, TORCH_COST, TORCH_LIGHT,
} from './config.js';
import { angleDiff, clamp, dist } from './random.js';
import { clampToWorld } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, aim: -Math.PI / 2, moving: false,
    hp: PLAYER_MAX_HP, hunger: PLAYER_MAX_HUNGER,
    tool: 'hatchet', torchLit: false,
    swing: 0, swingCd: 0, swingHit: false,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 2, meat: 0 },
    buildMode: null, // 'campfire' | 'shelter' | null
    kills: 0, gathered: 0, eaten: 0,
  };
}

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function payCost(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

function nearestNodeInArc(state, maxRange) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const n of state.world.nodes) {
    const d = dist(p.x, p.y, n.x, n.y);
    if (d > maxRange + 26) continue;
    const ang = Math.atan2(n.y - p.y, n.x - p.x);
    if (Math.abs(angleDiff(p.aim, ang)) > SWING_ARC) continue;
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function nearestWolfInArc(state, maxRange) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const w of state.wolves) {
    if (w.hp <= 0) continue;
    const d = dist(p.x, p.y, w.x, w.y);
    if (d > maxRange + 20) continue;
    const ang = Math.atan2(w.y - p.y, w.x - p.x);
    if (Math.abs(angleDiff(p.aim, ang)) > SWING_ARC) continue;
    if (d < bestD) { best = w; bestD = d; }
  }
  return best;
}

function burst(state, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const s = speed * (0.4 + state.rng() * 0.8);
    state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.5 + state.rng() * 0.4, maxLife: 0.9, color, size: 2 + state.rng() * 3 });
  }
}

export function swingHit(state) {
  const p = state.player;
  const wolf = nearestWolfInArc(state, SWING_RANGE);
  if (wolf) {
    wolf.hp -= 12;
    wolf.flash = 0.15;
    burst(state, wolf.x, wolf.y, '#ff5a4e', 8, 130);
    state.floaters.push({ x: wolf.x, y: wolf.y - 24, text: '-12', life: 0.9, color: '#ff8a7a' });
    state.sfx.push('hit');
    if (wolf.hp <= 0) {
      p.kills += 1;
      p.inv.meat += 1;
      state.floaters.push({ x: wolf.x, y: wolf.y - 44, text: '+1 Meat', life: 1.2, color: '#ffb37a' });
      burst(state, wolf.x, wolf.y, '#9aa3b2', 14, 160);
      state.sfx.push('wolfdown');
    }
    return;
  }
  const node = nearestNodeInArc(state, SWING_RANGE);
  if (!node) {
    state.sfx.push('swish');
    return;
  }
  node.hp -= 1;
  const def = NODE_DEFS[node.kind];
  const colors = { tree: '#7ec850', rock: '#b9c0cc', bush: '#e26d8d', grass: '#cfe08a' };
  burst(state, node.x, node.y, colors[node.kind] || '#fff', node.kind === 'tree' ? 10 : 6, 120);
  state.sfx.push(node.kind === 'rock' ? 'stone' : node.kind === 'tree' ? 'chop' : 'pick');
  if (node.hp > 0) return;
  for (const [k, v] of Object.entries(def.give)) {
    p.inv[k] = (p.inv[k] || 0) + v;
    p.gathered += v;
    state.floaters.push({ x: node.x, y: node.y - 20 - v * 4, text: `+${v} ${k[0].toUpperCase() + k.slice(1)}`, life: 1.1, color: '#ffe9a8' });
  }
  state.world.respawns.push({ kind: node.kind, in: def.respawn });
  state.world.nodes = state.world.nodes.filter((n) => n !== node);
}

export function tryBuild(state) {
  const p = state.player;
  if (!p.buildMode) return false;
  const def = BUILD_DEFS[p.buildMode];
  if (!def || !canAfford(p.inv, def.cost)) {
    state.floaters.push({ x: p.x, y: p.y - 30, text: 'Need more resources', life: 1, color: '#ff9a8a' });
    state.sfx.push('deny');
    return false;
  }
  payCost(p.inv, def.cost);
  const bx = p.x + Math.cos(p.aim) * 56;
  const by = p.y + Math.sin(p.aim) * 56;
  const placed = clampToWorld(bx, by, 30);
  state.builds.push({ kind: p.buildMode, x: placed.x, y: placed.y, lit: p.buildMode === 'campfire', fuel: 999 });
  burst(state, placed.x, placed.y, '#ffb347', 16, 140);
  state.floaters.push({ x: placed.x, y: placed.y - 30, text: `${def.name} built!`, life: 1.3, color: '#ffe9a8' });
  state.sfx.push('build');
  p.buildMode = null;
  return true;
}

export function eatFood(state) {
  const p = state.player;
  if (p.hunger >= PLAYER_MAX_HUNGER && p.hp >= PLAYER_MAX_HP) return false;
  if ((p.inv.berry || 0) > 0) {
    p.inv.berry -= 1;
    p.hunger = clamp(p.hunger + BERRY_FOOD, 0, PLAYER_MAX_HUNGER);
    p.eaten += 1;
    state.floaters.push({ x: p.x, y: p.y - 30, text: '+30 food', life: 1, color: '#ff9db1' });
    state.sfx.push('eat');
    return true;
  }
  if ((p.inv.meat || 0) > 0) {
    p.inv.meat -= 1;
    p.hunger = clamp(p.hunger + MEAT_FOOD, 0, PLAYER_MAX_HUNGER);
    p.hp = clamp(p.hp + MEAT_HEAL, 0, PLAYER_MAX_HP);
    p.eaten += 1;
    state.floaters.push({ x: p.x, y: p.y - 30, text: '+45 food', life: 1, color: '#ffb37a' });
    state.sfx.push('eat');
    return true;
  }
  state.floaters.push({ x: p.x, y: p.y - 30, text: 'Nothing to eat', life: 1, color: '#ff9a8a' });
  return false;
}

export function toggleTorch(state) {
  const p = state.player;
  if (!p.torchLit) {
    if (!canAfford(p.inv, TORCH_COST)) {
      state.floaters.push({ x: p.x, y: p.y - 30, text: 'Torch needs 1 wood + 1 fiber', life: 1.2, color: '#ff9a8a' });
      state.sfx.push('deny');
      return;
    }
    payCost(p.inv, TORCH_COST);
    p.torchLit = true;
    p.tool = 'torch';
    state.sfx.push('ignite');
  } else {
    p.torchLit = false;
    p.tool = 'hatchet';
  }
}

export function updatePlayer(state, input, dt) {
  const p = state.player;
  if (state.screen !== 'play') return;
  // Movement.
  let mx = 0;
  let my = 0;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * PLAYER_SPEED * dt;
    p.y += (my / len) * PLAYER_SPEED * dt;
    const pos = clampToWorld(p.x, p.y, PLAYER_RADIUS);
    p.x = pos.x;
    p.y = pos.y;
    if (input.mouseActive) p.aim = Math.atan2(input.mouseY - p.y + state.camera.y, input.mouseX - p.x + state.camera.x);
    else if (mx !== 0 || my !== 0) p.aim = Math.atan2(my, mx);
    state.walkCycle = (state.walkCycle || 0) + dt * 9;
  } else if (input.mouseActive) {
    p.aim = Math.atan2(input.mouseY - p.y + state.camera.y, input.mouseX - p.x + state.camera.x);
  }
  // Swing.
  p.swingCd = Math.max(0, p.swingCd - dt);
  if (p.swing > 0) {
    p.swing -= dt;
    if (!p.swingHit && p.swing < SWING_TIME * 0.55) {
      p.swingHit = true;
      swingHit(state);
    }
  }
  if (input.swing && p.swingCd <= 0 && p.swing <= 0) {
    p.swing = SWING_TIME;
    p.swingCd = SWING_COOLDOWN;
    p.swingHit = false;
  }
  if (input.build && p.buildMode) tryBuild(state);
  if (input.eat) eatFood(state);
  if (input.torch) toggleTorch(state);
  // Hunger and health.
  p.hunger = clamp(p.hunger - HUNGER_DRAIN * dt, 0, PLAYER_MAX_HUNGER);
  if (p.hunger <= 0) p.hp -= STARVE_DPS * dt;
  let warm = false;
  for (const b of state.builds) {
    const d = dist(p.x, p.y, b.x, b.y);
    if (b.kind === 'campfire' && b.lit && d < BUILD_DEFS.campfire.warm) { p.hp = clamp(p.hp + HEAL_NEAR_FIRE * dt, 0, PLAYER_MAX_HP); warm = true; }
    if (b.kind === 'shelter' && d < BUILD_DEFS.shelter.warm) { p.hp = clamp(p.hp + HEAL_NEAR_SHELTER * dt, 0, PLAYER_MAX_HP); warm = true; }
  }
  state.nearWarmth = warm;
  if (p.hp <= 0) {
    p.hp = 0;
    state.screen = 'over';
    state.sfx.push('gameover');
  }
}

export function torchLightRadius(state) {
  return state.player.torchLit ? TORCH_LIGHT : 0;
}
