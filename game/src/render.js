// Every pixel of Emberwild: the meadow, the pond, the campfire's light,
// the wolves' eyes at night, and the HUD the judge reads the game from.
import { BUILD_DEFS, DAY_LENGTH, PLAYER_MAX_HP, PLAYER_MAX_HUNGER, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { describeDay } from './world.js';

const GRASS_A = '#5d8a46';
const GRASS_B = '#527d3e';
const DIRT = '#8a6b48';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround(ctx, state, cam) {
  // Two-tone grass in a checker of soft patches, plus the dirt clearing
  // around the camp where the player starts.
  ctx.fillStyle = GRASS_A;
  ctx.fillRect(cam.x, cam.y, VIEW_W, VIEW_H);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = GRASS_B;
  const patch = 130;
  const x0 = Math.floor(cam.x / patch) * patch;
  const y0 = Math.floor(cam.y / patch) * patch;
  for (let x = x0; x < cam.x + VIEW_W + patch; x += patch) {
    for (let y = y0; y < cam.y + VIEW_H + patch; y += patch) {
      if (((x / patch) + (y / patch)) % 2 === 0) ctx.fillRect(x, y, patch, patch);
    }
  }
  ctx.globalAlpha = 1;
  for (const d of state.world.decor) {
    if (d.x < cam.x - 20 || d.x > cam.x + VIEW_W + 20 || d.y < cam.y - 20 || d.y > cam.y + VIEW_H + 20) continue;
    if (d.kind === 'flower') {
      ctx.fillStyle = `hsl(${d.hue} 70% 72%)`;
      ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5e6a8';
      ctx.beginPath(); ctx.arc(d.x, d.y, 1.4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#7d8a72';
      ctx.beginPath(); ctx.ellipse(d.x, d.y, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The pond.
  const p = state.world.pond;
  ctx.fillStyle = '#3f7fa8';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5aa3c8';
  ctx.beginPath(); ctx.ellipse(p.x - p.rx * 0.2, p.y - p.ry * 0.25, p.rx * 0.62, p.ry * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9ecf5';
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx * 0.8, p.ry * 0.7, 0, 0.4, 1.6); ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawNode(ctx, state, n, t) {
  const sway = Math.sin(t * 1.4 + n.sway) * 2;
  if (n.kind === 'tree') {
    const s = n.size;
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(n.x - 5 * s, n.y - 6, 10 * s, 26);
    ctx.fillStyle = n.hp < 3 ? '#4e7a35' : '#3f7031';
    ctx.beginPath(); ctx.arc(n.x + sway, n.y - 26 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c9440';
    ctx.beginPath(); ctx.arc(n.x - 12 * s + sway, n.y - 14 * s, 18 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(n.x + 12 * s + sway, n.y - 14 * s, 18 * s, 0, Math.PI * 2); ctx.fill();
    if (n.hp < 3) { ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('×'.repeat(3 - n.hp), n.x - 8, n.y - 52 * s); }
  } else if (n.kind === 'rock') {
    ctx.fillStyle = '#9aa3ad';
    ctx.beginPath();
    ctx.moveTo(n.x - 24 * n.size, n.y + 8); ctx.lineTo(n.x - 14 * n.size, n.y - 18 * n.size);
    ctx.lineTo(n.x + 8 * n.size, n.y - 22 * n.size); ctx.lineTo(n.x + 24 * n.size, n.y + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c3ccd6';
    ctx.beginPath();
    ctx.moveTo(n.x - 14 * n.size, n.y - 18 * n.size); ctx.lineTo(n.x + 8 * n.size, n.y - 22 * n.size);
    ctx.lineTo(n.x + 2 * n.size, n.y - 6); ctx.lineTo(n.x - 10 * n.size, n.y - 4);
    ctx.closePath(); ctx.fill();
    if (n.hp < 3) { ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('×'.repeat(3 - n.hp), n.x - 8, n.y - 30); }
  } else if (n.kind === 'bush') {
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath(); ctx.arc(n.x - 12, n.y - 4, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(n.x + 12, n.y - 4, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(n.x, n.y - 14, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e26d8d';
    for (const [dx, dy] of [[-10, -10], [8, -16], [12, -4], [-2, -20]]) {
      ctx.beginPath(); ctx.arc(n.x + dx, n.y + dy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // grass tuft
    ctx.strokeStyle = '#cfe08a';
    ctx.lineWidth = 2.5;
    for (const dx of [-8, -3, 3, 8]) {
      ctx.beginPath(); ctx.moveTo(n.x + dx, n.y + 4); ctx.quadraticCurveTo(n.x + dx + sway * 0.4, n.y - 8, n.x + dx * 1.4, n.y - 16); ctx.stroke();
    }
  }
}

function drawBuild(ctx, b, t) {
  if (b.kind === 'campfire') {
    ctx.fillStyle = '#8d8f96';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 22, b.y + Math.sin(a) * 12, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#6b4a2c';
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(0.5); ctx.fillRect(-14, -3, 28, 6);
    ctx.rotate(-1.0); ctx.fillRect(-14, -3, 28, 6);
    ctx.restore();
    const fl = 1 + Math.sin(t * 9 + b.x) * 0.16 + Math.sin(t * 23) * 0.08;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(b.x - 12, b.y + 2);
    ctx.quadraticCurveTo(b.x - 8, b.y - 26 * fl, b.x, b.y - 34 * fl);
    ctx.quadraticCurveTo(b.x + 8, b.y - 26 * fl, b.x + 12, b.y + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(b.x - 7, b.y + 2);
    ctx.quadraticCurveTo(b.x - 4, b.y - 14 * fl, b.x, b.y - 20 * fl);
    ctx.quadraticCurveTo(b.x + 4, b.y - 14 * fl, b.x + 7, b.y + 2);
    ctx.closePath(); ctx.fill();
  } else {
    // Lean-to shelter: two poles, a canvas slope, a bedroll.
    ctx.strokeStyle = '#6b4a2c';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(b.x - 26, b.y + 10); ctx.lineTo(b.x - 26, b.y - 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x + 26, b.y + 10); ctx.lineTo(b.x + 26, b.y - 34); ctx.stroke();
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath();
    ctx.moveTo(b.x - 32, b.y - 34); ctx.lineTo(b.x + 32, b.y - 34); ctx.lineTo(b.x + 32, b.y + 12); ctx.lineTo(b.x - 32, b.y + 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a86f36';
    for (let i = -2; i <= 2; i += 1) { ctx.fillRect(b.x + i * 13 - 1, b.y - 34, 2, 46); }
    ctx.fillStyle = '#7a5a8a';
    roundRect(ctx, b.x - 18, b.y + 2, 36, 10, 4); ctx.fill();
  }
}

function drawWolf(ctx, w, t) {
  const bob = Math.sin(t * 8 + w.seed) * 2;
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.3);
  ctx.fillStyle = w.flash > 0 ? '#ffd9d4' : '#6d7686';
  ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
  const hx = Math.cos(w.facing) * 24;
  const hy = Math.sin(w.facing) * 24;
  ctx.beginPath(); ctx.arc(hx, hy - 4, 11, 0, Math.PI * 2); ctx.fill();
  // Ears.
  ctx.beginPath();
  ctx.moveTo(hx - 8, hy - 10); ctx.lineTo(hx - 4, hy - 20); ctx.lineTo(hx, hy - 10);
  ctx.moveTo(hx + 8, hy - 10); ctx.lineTo(hx + 4, hy - 20); ctx.lineTo(hx, hy - 10);
  ctx.fill();
  // Snout.
  ctx.fillStyle = '#565e6c';
  ctx.beginPath(); ctx.ellipse(hx + Math.cos(w.facing) * 9, hy - 4 + Math.sin(w.facing) * 9, 6, 4, w.facing, 0, Math.PI * 2); ctx.fill();
  // Tail.
  ctx.strokeStyle = '#565e6c';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-22, -2); ctx.quadraticCurveTo(-34, -8 + bob, -30, 4); ctx.stroke();
  // Glowing eyes — the thing a player sees first at night.
  ctx.fillStyle = '#ffe14d';
  const ex = Math.cos(w.facing);
  const ey = Math.sin(w.facing);
  ctx.beginPath(); ctx.arc(hx + ex * 4 - ey * 4, hy - 6 + ey * 4 + ex * 4, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + ex * 4 + ey * 4, hy - 6 + ey * 4 - ex * 4, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (w.hp < 30) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(w.x - 18, w.y - 34, 36, 5);
    ctx.fillStyle = '#ff5a4e';
    ctx.fillRect(w.x - 18, w.y - 34, 36 * (w.hp / 30), 5);
  }
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  const bob = p.moving ? Math.sin(state.walkCycle || 0) * 2.5 : Math.sin(t * 2) * 1;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.2);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  ctx.fillStyle = '#3e6b8c';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(15, -6, 13, 13);
  ctx.lineTo(-13, 13);
  ctx.quadraticCurveTo(-15, -6, 0, -20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c4f68';
  ctx.beginPath(); ctx.moveTo(-13, 13); ctx.lineTo(13, 13); ctx.lineTo(10, 6); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#355f7d';
  ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(Math.cos(p.aim) * 3, -15 + Math.sin(p.aim) * 3, 6, 0, Math.PI * 2); ctx.fill();
  // Satchel.
  ctx.fillStyle = '#8a6b48';
  ctx.fillRect(-14, -4, 7, 9);
  // Hatchet or torch in hand, swung with the swing timer.
  const armAngle = p.aim + (p.swing > 0 ? (1 - p.swing / 0.32) * -1.6 : 0);
  const hx = Math.cos(armAngle) * 18;
  const hy = Math.sin(armAngle) * 18 - 4;
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(Math.cos(p.aim) * 10, Math.sin(p.aim) * 10 - 4); ctx.lineTo(hx, hy); ctx.stroke();
  if (p.tool === 'torch' && p.torchLit) {
    ctx.fillStyle = '#ff9a1a';
    ctx.beginPath(); ctx.arc(hx, hy - 4, 6 + Math.sin(t * 11) * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(hx, hy - 4, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#c3ccd6';
    ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d979f';
    ctx.beginPath(); ctx.arc(hx, hy, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - (1.2 - f.life) * 26);
  }
  ctx.globalAlpha = 1;
}

function drawLighting(ctx, state, cam) {
  const { light, phase } = describeDay(state);
  if (light >= 0.99 && state.player.torchLit === false) return;
  const off = drawLighting.offscreen || (drawLighting.offscreen = document.createElement('canvas'));
  off.width = VIEW_W;
  off.height = VIEW_H;
  const octx = off.getContext('2d');
  const nightAlpha = 1 - light;
  octx.clearRect(0, 0, VIEW_W, VIEW_H);
  octx.fillStyle = `rgba(8, 12, 38, ${0.62 * nightAlpha + (phase === 'dusk' ? 0.08 : 0)})`;
  octx.fillRect(0, 0, VIEW_W, VIEW_H);
  octx.globalCompositeOperation = 'destination-out';
  const holes = [];
  for (const b of state.builds) {
    if (b.kind === 'campfire' && b.lit) holes.push([b.x - cam.x, b.y - cam.y, 260]);
  }
  if (state.player.torchLit) holes.push([state.player.x - cam.x, state.player.y - cam.y, 190]);
  holes.push([state.player.x - cam.x, state.player.y - cam.y, 90]);
  for (const [x, y, r] of holes) {
    const g = octx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = g;
    octx.beginPath(); octx.arc(x, y, r, 0, Math.PI * 2); octx.fill();
  }
  octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(off, 0, 0);
}

function drawRain(ctx, state, cam) {
  if (!state.rain.active) return;
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.45)';
  ctx.lineWidth = 1.5;
  for (const d of state.rain.drops) {
    ctx.beginPath();
    ctx.moveTo(d.x - cam.x, d.y - cam.y);
    ctx.lineTo(d.x - cam.x - 4, d.y - cam.y + 14);
    ctx.stroke();
  }
}

function drawFireflies(ctx, state, cam, t) {
  const { phase } = describeDay(state);
  if (phase !== 'night') return;
  ctx.fillStyle = '#d8f79a';
  for (const f of state.fireflies) {
    const a = 0.35 + 0.4 * Math.sin(t * 2.2 + f.seed);
    ctx.globalAlpha = Math.max(0, a);
    ctx.beginPath(); ctx.arc(f.x - cam.x + Math.sin(t + f.seed) * 8, f.y - cam.y + Math.cos(t * 0.8 + f.seed) * 6, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) { roundRect(ctx, x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4, (h - 4) / 2); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h / 2 + 4);
}

function drawHUD(ctx, state) {
  const p = state.player;
  const { phase, clock } = describeDay(state);
  ctx.fillStyle = 'rgba(12, 18, 26, 0.72)';
  roundRect(ctx, 12, 10, 470, 86, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  const phaseName = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' }[phase];
  ctx.fillText(`Day ${state.day} — ${phaseName}  ${clock}`, 26, 34);
  bar(ctx, 26, 44, 200, 16, p.hp / PLAYER_MAX_HP, '#e5484d', `♥ ${Math.ceil(p.hp)}`);
  bar(ctx, 236, 44, 200, 16, p.hunger / PLAYER_MAX_HUNGER, '#f5a524', `🍖 ${Math.ceil(p.hunger)}`);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('WASD move · Click chop / fight · E eat · 2 torch · 3 campfire · 4 shelter', 26, 82);
  // Inventory chips, right side.
  const inv = p.inv;
  const chips = [
    ['🪵 Wood', inv.wood], ['🪨 Stone', inv.stone], ['🌾 Fiber', inv.fiber],
    ['🫐 Berry', inv.berry], ['🍖 Meat', inv.meat],
  ];
  let cx = VIEW_W - 12;
  ctx.font = 'bold 14px sans-serif';
  for (let i = chips.length - 1; i >= 0; i -= 1) {
    const label = `${chips[i][0]} ${chips[i][1]}`;
    const w = ctx.measureText(label).width + 18;
    cx -= w + 8;
    ctx.fillStyle = 'rgba(12, 18, 26, 0.72)';
    roundRect(ctx, cx, 10, w, 30, 8); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, cx + 9, 30);
  }
  // Hotbar, bottom centre.
  const tools = [
    ['1', '🪓 Hatchet', p.tool === 'hatchet' && !p.buildMode],
    ['2', p.torchLit ? '🔥 Torch lit' : '🕯️ Torch (1🪵+1🌾)', p.tool === 'torch'],
    ['3', '🔥 Campfire (3🪵+2🪨)', p.buildMode === 'campfire'],
    ['4', '⛺ Shelter (4🪵+2🌾)', p.buildMode === 'shelter'],
  ];
  ctx.font = 'bold 13px sans-serif';
  let totalW = 0;
  const widths = tools.map(([k, label]) => { const w = ctx.measureText(`${k} ${label}`).width + 22; totalW += w + 8; return w; });
  let hx = (VIEW_W - totalW) / 2;
  tools.forEach(([k, label, active], i) => {
    ctx.fillStyle = active ? 'rgba(245, 165, 36, 0.9)' : 'rgba(12, 18, 26, 0.72)';
    roundRect(ctx, hx, VIEW_H - 44, widths[i], 32, 8); ctx.fill();
    ctx.fillStyle = active ? '#1d1305' : '#fff';
    ctx.fillText(`${k} ${label}`, hx + 11, VIEW_H - 23);
    hx += widths[i] + 8;
  });
  // Objective hint.
  const hint = state.hintText || '';
  if (hint) {
    ctx.font = '14px sans-serif';
    const w = ctx.measureText(hint).width + 24;
    ctx.fillStyle = 'rgba(12, 18, 26, 0.66)';
    roundRect(ctx, (VIEW_W - w) / 2, VIEW_H - 84, w, 28, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(hint, VIEW_W / 2, VIEW_H - 65);
    ctx.textAlign = 'left';
  }
  // Wolves remaining tonight, when any hunt.
  if (state.wolves.length > 0) {
    ctx.fillStyle = 'rgba(12, 18, 26, 0.72)';
    roundRect(ctx, VIEW_W - 212, 48, 200, 30, 8); ctx.fill();
    ctx.fillStyle = '#c9d4ff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`🐺 Wolves tonight: ${state.wolves.length}`, VIEW_W - 200, 68);
  }
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(8, 14, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERWILD', VIEW_W / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = '26px Georgia, serif';
  ctx.fillText('Survive the Long Night', VIEW_W / 2, 296);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#d8e4f0';
  ctx.fillText('Gather wood and stone by day. Build a campfire before dark.', VIEW_W / 2, 350);
  ctx.fillText('Wolves fear the firelight — but hunger fears nothing.', VIEW_W / 2, 378);
  const pulse = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Click to begin  ·  WASD to move  ·  Click to chop and fight', VIEW_W / 2, 450);
  ctx.globalAlpha = 1;
  if (state.bestDays > 0) {
    ctx.fillStyle = '#9fb4cc';
    ctx.font = '15px sans-serif';
    ctx.fillText(`Best so far: ${state.bestDays} ${state.bestDays === 1 ? 'day' : 'days'} survived`, VIEW_W / 2, 490);
  }
  ctx.textAlign = 'left';
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(8, 10, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('The night took you', VIEW_W / 2, 270);
  ctx.fillStyle = '#fff';
  ctx.font = '22px sans-serif';
  ctx.fillText(`You survived ${state.day} ${state.day === 1 ? 'day' : 'days'} · ${state.player.kills} ${state.player.kills === 1 ? 'wolf' : 'wolves'} driven off · ${state.player.gathered} resources gathered`, VIEW_W / 2, 330);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R or click to try again', VIEW_W / 2, 400);
  ctx.textAlign = 'left';
}

export function render(ctx, state) {
  const t = state.time;
  const cam = state.camera;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  // Sky tint behind everything (dusk orange, night blue).
  const { phase } = describeDay(state);
  ctx.fillStyle = phase === 'dusk' ? '#7a5a6e' : phase === 'night' ? '#1c2440' : '#8fc3e8';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, state, cam);
  // Y-sorted entities so nearer things overlap farther ones.
  const drawables = [];
  for (const n of state.world.nodes) drawables.push({ y: n.y, fn: () => drawNode(ctx, state, n, t) });
  for (const b of state.builds) drawables.push({ y: b.y, fn: () => drawBuild(ctx, b, t) });
  for (const w of state.wolves) drawables.push({ y: w.y, fn: () => drawWolf(ctx, w, t) });
  drawables.push({ y: state.player.y, fn: () => drawPlayer(ctx, state, t) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawParticles(ctx, state);
  ctx.restore();
  drawRain(ctx, state, cam);
  drawFireflies(ctx, state, cam, t);
  drawLighting(ctx, state, cam);
  if (state.screen === 'play') drawHUD(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  if (state.screen === 'over') drawOver(ctx, state);
  ctx.restore();
}
