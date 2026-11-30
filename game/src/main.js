// Emberwild's state and step: one function advances the whole simulation a
// fixed tick, driven either by the real keyboard or by the screenshot
// autopilot, so a screenshot is a frame of a real game.
import { DAY_LENGTH, HINTS, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { mulberry32, clamp, range } from './random.js';
import { createWorld, describeDay, phaseAt, updateWorld } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { spawnNightWolves, updateWolves } from './creatures.js';

export function createGame(seed) {
  const rng = mulberry32(seed);
  const world = createWorld(seed);
  const player = createPlayer(world.centre.x, world.centre.y + 40);
  const game = {
    seed, rng, world, player,
    time: 0, day: 1,
    screen: 'title',
    camera: { x: 0, y: 0 },
    builds: [], wolves: [], particles: [], floaters: [],
    sfx: [], walkCycle: 0, nearWarmth: false,
    rain: { active: false, drops: [], until: 0 },
    fireflies: [],
    hintText: '',
    bestDays: 0,
    lastPhase: 'dawn',
    wolvesSpawnedForDay: 0,
  };
  for (let i = 0; i < 26; i += 1) {
    game.fireflies.push({ x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H), seed: rng() * 10 });
  }
  return game;
}

function updateCamera(game) {
  const p = game.player;
  game.camera.x = clamp(p.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  game.camera.y = clamp(p.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
}

function updateHint(game) {
  const found = HINTS.find((h) => h.until(game));
  game.hintText = found ? found.text : '';
}

function updateRain(game, dt) {
  const { phase } = describeDay(game);
  if (!game.rain.active && game.rng() < dt * 0.02 && (phase === 'day' || phase === 'dusk')) {
    game.rain.active = true;
    game.rain.until = 14 + game.rng() * 14;
    game.rain.drops = [];
    for (let i = 0; i < 90; i += 1) {
      game.rain.drops.push({ x: game.rng() * WORLD_W, y: game.rng() * WORLD_H });
    }
  }
  if (game.rain.active) {
    game.rain.until -= dt;
    for (const d of game.rain.drops) {
      d.y += 620 * dt;
      d.x -= 60 * dt;
      if (d.y > WORLD_H) { d.y = -20; d.x = game.rng() * WORLD_W; }
    }
    if (game.rain.until <= 0) game.rain.active = false;
  }
}

export function stepGame(game, input, dt) {
  if (game.screen === 'play') {
    game.time += dt;
    const dayTime = game.time % DAY_LENGTH;
    // A new dawn: the day counter moves and the night's wolves are gone.
    const day = Math.floor(game.time / DAY_LENGTH) + 1;
    if (day !== game.day) {
      game.day = day;
      game.wolvesSpawnedForDay = 0;
      if (game.screen === 'play') game.sfx.push('dawn');
    }
    const phase = phaseAt(dayTime);
    if (phase === 'night' && game.wolvesSpawnedForDay !== game.day) {
      game.wolvesSpawnedForDay = game.day;
      spawnNightWolves(game);
    }
    if (phase === 'dawn' && game.lastPhase === 'night' && game.wolves.length > 0) {
      // The surviving wolves melt back into the treeline at first light.
      game.wolves = [];
      game.floaters.push({ x: game.player.x, y: game.player.y - 60, text: `Day ${game.day} — the wolves are gone`, life: 2, color: '#ffe9a8' });
    }
    if (phase !== game.lastPhase) game.lastPhase = phase;
    updateWorld(game.world, dt);
    updatePlayer(game, input, dt);
    updateWolves(game, dt);
    updateRain(game, dt);
    updateHint(game);
    // Particles and floaters age out.
    for (let i = game.particles.length - 1; i >= 0; i -= 1) {
      const pt = game.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 160 * dt;
      if (pt.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.floaters.length - 1; i >= 0; i -= 1) {
      const f = game.floaters[i];
      f.life -= dt;
      if (f.life <= 0) game.floaters.splice(i, 1);
    }
    if (game.day > game.bestDays) game.bestDays = game.day;
  }
  updateCamera(game);
}

export function startGame(game) {
  if (game.screen === 'title' || game.screen === 'over') {
    const fresh = createGame(game.seed + 1);
    fresh.bestDays = game.bestDays;
    fresh.screen = 'play';
    return fresh;
  }
  return game;
}
