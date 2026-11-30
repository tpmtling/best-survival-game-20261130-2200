// Tiny synthesised sound effects, all WebAudio, no audio files.
// Nothing here is needed for the game to play: every call is guarded.
export function createAudio() {
  return { ctx: null, muted: false, crackleTimer: 0 };
}

function ensure(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(ctx, freq, dur, type, vol, slideTo) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noise(ctx, dur, vol, filterFreq) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export function playSfx(audio, name) {
  const ctx = ensure(audio);
  if (!ctx) return;
  try {
    switch (name) {
      case 'chop': tone(ctx, 180, 0.08, 'square', 0.12, 90); noise(ctx, 0.06, 0.1, 900); break;
      case 'stone': tone(ctx, 320, 0.06, 'square', 0.1, 200); noise(ctx, 0.05, 0.08, 2400); break;
      case 'pick': tone(ctx, 520, 0.09, 'sine', 0.12, 760); break;
      case 'swish': noise(ctx, 0.12, 0.05, 1600); break;
      case 'hit': tone(ctx, 140, 0.1, 'sawtooth', 0.14, 70); noise(ctx, 0.08, 0.1, 1200); break;
      case 'bite': tone(ctx, 90, 0.18, 'sawtooth', 0.16, 55); break;
      case 'eat': tone(ctx, 440, 0.08, 'sine', 0.1, 660); tone(ctx, 660, 0.1, 'sine', 0.08, 880); break;
      case 'build': tone(ctx, 220, 0.12, 'triangle', 0.14, 330); noise(ctx, 0.1, 0.06, 800); break;
      case 'ignite': noise(ctx, 0.25, 0.08, 3000); tone(ctx, 300, 0.2, 'sine', 0.06, 500); break;
      case 'deny': tone(ctx, 160, 0.12, 'square', 0.08, 110); break;
      case 'howl': tone(ctx, 420, 0.9, 'sine', 0.07, 620); tone(ctx, 630, 0.7, 'sine', 0.04, 840); break;
      case 'wolfdown': tone(ctx, 200, 0.2, 'sawtooth', 0.1, 60); break;
      case 'dawn': tone(ctx, 523, 0.15, 'sine', 0.08); tone(ctx, 784, 0.25, 'sine', 0.08); break;
      case 'gameover': tone(ctx, 220, 0.5, 'sawtooth', 0.1, 110); tone(ctx, 165, 0.7, 'sawtooth', 0.08, 82); break;
      default: break;
    }
  } catch {
    // Sound never blocks play.
  }
}

// A soft crackle while the player stands near a lit campfire.
export function updateAmbience(audio, state, dt) {
  if (!audio.ctx || audio.muted) return;
  audio.crackleTimer -= dt;
  const nearFire = state.builds.some((b) => b.kind === 'campfire' && b.lit
    && Math.hypot(state.player.x - b.x, state.player.y - b.y) < 320);
  if (nearFire && audio.crackleTimer <= 0) {
    audio.crackleTimer = 0.12 + Math.random() * 0.25;
    try { noise(audio.ctx, 0.05, 0.03, 2200); } catch { /* ignore */ }
  }
}
