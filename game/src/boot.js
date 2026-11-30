// Browser bootstrap: the game loop, the real input, and the ?shot= scenes
// the screenshots are taken from.
import { VIEW_H, VIEW_W } from './config.js';
import { createGame, startGame, stepGame } from './main.js';
import { render } from './render.js';
import { bindInput, consumeOneShots, createInput } from './input.js';
import { createAudio, playSfx, updateAmbience } from './audio.js';
import { playScene, SCENE_SEEDS } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7');

if (shot) {
  // Screenshot mode: one deterministic scene, one frame, then signal ready.
  playScene(ctx, shot, SCENE_SEEDS[shot] ?? seed);
  window.__shotReady = true;
} else {
  let game = createGame(20261201);
  const input = createInput();
  const audio = createAudio();
  const hooks = {
    selectTool: (tool) => { game.player.tool = tool; game.player.buildMode = null; },
    selectBuild: (kind) => {
      game.player.buildMode = game.player.buildMode === kind ? null : kind;
      if (game.player.buildMode) game.player.tool = 'hatchet';
    },
    toggleMute: () => { audio.muted = !audio.muted; },
    confirm: () => {
      if (game.screen !== 'play') game = startGame(game);
    },
  };
  bindInput(input, canvas, hooks);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const oneShots = consumeOneShots(input);
    stepGame(game, { ...input, ...oneShots }, dt);
    while (game.sfx.length > 0) playSfx(audio, game.sfx.shift());
    updateAmbience(audio, game, dt);
    render(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
