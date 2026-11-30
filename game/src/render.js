// Emberwood — rendering: the meadow, the night, the HUD.
// Everything is drawn with canvas primitives; there are no image assets,
// so the game renders identically on any machine.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, COLORS, RECIPES } from './config.js';
import { darkness, isNight, skyBody } from './world.js';

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

export function draw(ctx, s) {
  const { world, player, wolves, inv } = s;
  const dark = darkness(world);
  const cam = s.camera;

  // --- Ground: two-tone meadow tiles that shift with the light. ---
  const tile = 130;
  const x0 = Math.max(0, Math.floor(cam.x / tile) * tile);
  const y0 = Math.max(0, Math.floor(cam.y / tile) * tile);
  for (let y = y0; y < Math.min(WORLD_H, cam.y + VIEW_H + tile); y += tile) {
    for (let x = x0; x < Math.min(WORLD_W, cam.x + VIEW_W + tile); x += tile) {
      const odd = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0;
      ctx.fillStyle = odd ? '#63914d' : '#5b8a47';
      ctx.fillRect(x - cam.x, y - cam.y, tile, tile);
    }
  }
  // Dirt patch around the spawn clearing.
  ctx.fillStyle = '#8a6f4b';
  ctx.beginPath(); ctx.arc(WORLD_W / 2 - cam.x, WORLD_H / 2 - cam.y, 175, 0, Math.PI * 2); ctx.fill();

  // Sky body (sun or moon) pinned to the top of the screen.
  const body = skyBody(world);
  const bx = body.x * VIEW_W, by = 60 + body.y * 90;
  if (body.kind === 'sun') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(bx, by, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.5)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(bx, by, 40, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath(); ctx.arc(bx, by, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c4ccd9';
    ctx.beginPath(); ctx.arc(bx - 8, by - 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + 9, by + 7, 4, 0, Math.PI * 2); ctx.fill();
  }

  // Ground tufts.
  ctx.strokeStyle = 'rgba(30,70,25,0.5)'; ctx.lineWidth = 2;
  for (const t of world.tufts) {
    const sx = t.x - cam.x, sy = t.y - cam.y;
    if (sx < -10 || sy < -10 || sx > VIEW_W + 10 || sy > VIEW_H + 10) continue;
    ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.lineTo(sx - 3, sy - t.s);
    ctx.moveTo(sx + 3, sy); ctx.lineTo(sx + 4, sy - t.s);
    ctx.stroke();
  }

  // --- Everything in the world, drawn back-to-front by y. ---
  const drawables = [];
  for (const n of world.nodes) if (n.alive) drawables.push({ y: n.y, draw: () => drawNode(ctx, n, cam, s.time) });
  for (const b of world.built) drawables.push({ y: b.y, draw: () => drawBuilt(ctx, b, cam, s.time) });
  for (const w of wolves.list) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, cam, dark) });
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, cam, s.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Gather progress ring over the node being worked.
  if (player.gatherTarget && player.gatherTarget.alive && player.gatherProgress > 0) {
    const n = player.gatherTarget;
    const sx = n.x - cam.x, sy = n.y - cam.y - 44;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx, sy, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.gatherProgress); ctx.stroke();
  }

  // Floating "+3 Wood" texts.
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const f of world.floatingTexts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;

  // --- Night: darken the world, then punch warm light back in. ---
  if (dark > 0.02) {
    ctx.fillStyle = `rgba(8, 12, 34, ${dark * 0.62})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a) => {
      const g = ctx.createRadialGradient(x, y, 8, x, y, r);
      g.addColorStop(0, `rgba(255, 170, 60, ${a})`);
      g.addColorStop(1, 'rgba(255, 170, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    for (const b of world.built) {
      if (b.kind === 'campfire' && b.lit) glow(b.x - cam.x, b.y - cam.y, 260, 0.55);
    }
    glow(player.x - cam.x, player.y - cam.y, 130, 0.20);
    ctx.globalCompositeOperation = 'source-over';
  }

  drawHUD(ctx, s);
  if (s.mode === 'title') drawTitle(ctx, s);
  if (s.mode === 'paused') drawPaused(ctx);
  if (s.mode === 'over') drawGameOver(ctx, s);
}

function drawNode(ctx, n, cam, time) {
  const sx = n.x - cam.x, sy = n.y - cam.y;
  const sway = Math.sin(time * 0.8 + n.sway) * 2;
  if (n.kind === 'tree') {
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(sx - 6 * n.size, sy - 8, 12 * n.size, 26);
    ctx.fillStyle = COLORS.leaf;
    ctx.beginPath(); ctx.arc(sx + sway, sy - 26 * n.size, 26 * n.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.leafDark;
    ctx.beginPath(); ctx.arc(sx - 12 * n.size + sway, sy - 12 * n.size, 16 * n.size, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 14 * n.size + sway, sy - 14 * n.size, 15 * n.size, 0, Math.PI * 2); ctx.fill();
  } else if (n.kind === 'rock') {
    ctx.fillStyle = COLORS.stone;
    ctx.beginPath();
    ctx.moveTo(sx - 24 * n.size, sy + 8); ctx.lineTo(sx - 14 * n.size, sy - 18 * n.size);
    ctx.lineTo(sx + 8 * n.size, sy - 22 * n.size); ctx.lineTo(sx + 24 * n.size, sy + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a9a9b0';
    ctx.beginPath(); ctx.moveTo(sx - 10 * n.size, sy - 14 * n.size); ctx.lineTo(sx + 4 * n.size, sy - 18 * n.size); ctx.lineTo(sx + 12 * n.size, sy - 4); ctx.lineTo(sx - 6 * n.size, sy - 2); ctx.closePath(); ctx.fill();
  } else if (n.kind === 'bush') {
    ctx.fillStyle = '#2c6b2f';
    ctx.beginPath(); ctx.arc(sx, sy - 8, 20 * n.size, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx - 14 * n.size, sy - 2, 12 * n.size, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 14 * n.size, sy - 2, 12 * n.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.berry;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26;
      ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 12 * n.size, sy - 8 + Math.sin(a) * 8 * n.size, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // fiber grass: pale tufts that rustle.
    ctx.strokeStyle = '#c9d68a'; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(sx + i * 6, sy + 4);
      ctx.lineTo(sx + i * 7 + sway, sy - 12 - Math.abs(i)); ctx.stroke();
    }
  }
  // Remaining hits as small pips under the node.
  if (n.hp < n.maxHp) {
    for (let i = 0; i < n.maxHp; i++) {
      ctx.fillStyle = i < n.hp ? '#ffd23e' : 'rgba(0,0,0,0.4)';
      ctx.fillRect(sx - n.maxHp * 5 + i * 10, sy + 14, 8, 4);
    }
  }
}

function drawBuilt(ctx, b, cam, time) {
  const sx = b.x - cam.x, sy = b.y - cam.y;
  if (b.kind === 'campfire') {
    ctx.fillStyle = '#6b6b72';
    ctx.beginPath(); ctx.arc(sx, sy + 4, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath(); ctx.arc(sx, sy + 2, 16, 0, Math.PI * 2); ctx.fill();
    const fl = 1 + Math.sin(time * 9 + (b.flame || 0)) * 0.18;
    ctx.fillStyle = COLORS.fire;
    ctx.beginPath(); ctx.moveTo(sx - 12, sy + 2); ctx.quadraticCurveTo(sx - 8, sy - 30 * fl, sx, sy - 36 * fl);
    ctx.quadraticCurveTo(sx + 8, sy - 30 * fl, sx + 12, sy + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.fireCore;
    ctx.beginPath(); ctx.moveTo(sx - 6, sy + 2); ctx.quadraticCurveTo(sx - 4, sy - 16 * fl, sx, sy - 20 * fl);
    ctx.quadraticCurveTo(sx + 4, sy - 16 * fl, sx + 6, sy + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(sx - 16, sy + 6, 32, 5);
  } else if (b.kind === 'wall') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(sx - 26, sy - 26, 52, 30);
    ctx.fillStyle = '#96683e';
    ctx.fillRect(sx - 26, sy - 26, 52, 8);
    ctx.strokeStyle = '#5d3d22'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(sx + i * 17, sy - 26); ctx.lineTo(sx + i * 17, sy + 4); ctx.stroke();
    }
  } else {
    // shelter: a little A-frame hut.
    ctx.fillStyle = '#8a6b45';
    ctx.fillRect(sx - 34, sy - 6, 68, 22);
    ctx.fillStyle = '#a87c4f';
    ctx.beginPath(); ctx.moveTo(sx - 40, sy - 4); ctx.lineTo(sx, sy - 44); ctx.lineTo(sx + 40, sy - 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d3d22';
    ctx.beginPath(); ctx.moveTo(sx - 40, sy - 4); ctx.lineTo(sx, sy - 44); ctx.lineTo(sx + 40, sy - 4); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#2c1f12';
    ctx.fillRect(sx - 9, sy - 14, 18, 30);
  }
}

function drawWolf(ctx, w, cam, dark) {
  const sx = w.x - cam.x, sy = w.y - cam.y;
  const bob = Math.sin(w.phase) * 2;
  ctx.fillStyle = w.flash > 0 ? '#c8c8d4' : COLORS.wolf;
  ctx.beginPath(); ctx.ellipse(sx, sy + bob, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
  const dir = w.x < (w.tx ?? w.x) ? 1 : -1;
  const hx = sx + 20;
  ctx.beginPath(); ctx.arc(hx, sy - 6 + bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx - 6, sy - 14 + bob); ctx.lineTo(hx - 9, sy - 24 + bob); ctx.lineTo(hx - 1, sy - 16 + bob); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx + 2, sy - 15 + bob); ctx.lineTo(hx + 6, sy - 25 + bob); ctx.lineTo(hx + 10, sy - 14 + bob); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(sx - 22, sy - 2 + bob); ctx.quadraticCurveTo(sx - 38, sy - 12 + bob, sx - 34, sy + 4 + bob); ctx.lineTo(sx - 22, sy + 4 + bob); ctx.closePath(); ctx.fill();
  // Eyes glow, brighter at night.
  ctx.fillStyle = dark > 0.3 ? '#ff5040' : '#3a1410';
  ctx.beginPath(); ctx.arc(hx + 4, sy - 9 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 9, sy - 8 + bob, 2.2, 0, Math.PI * 2); ctx.fill();
  // Health pips when hurt.
  if (w.hp < 60) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sx - 18, sy - 34, 36, 5);
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(sx - 18, sy - 34, 36 * (w.hp / 60), 5);
  }
}

function drawPlayer(ctx, p, cam, time) {
  if (p.dead) return;
  const sx = p.x - cam.x, sy = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 16, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = '#2e4a2e';
  ctx.fillRect(sx - 9, sy + 4 + bob, 7, 12);
  ctx.fillRect(sx + 2, sy + 4 - bob, 7, 12);
  // Body.
  ctx.fillStyle = COLORS.playerShirt;
  ctx.beginPath(); ctx.arc(sx, sy - 2, 14, 0, Math.PI * 2); ctx.fill();
  // Head + hat.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath(); ctx.arc(sx, sy - 20, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.arc(sx, sy - 24, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(sx - 13, sy - 25, 26, 4);
  // Axe swing arc.
  if (p.swing > 0) {
    const a = (1 - p.swing / 0.28) * Math.PI * 1.4 - 0.4;
    const ax = sx + Math.cos(a) * 30 * p.facing, ay = sy - 8 + Math.sin(a) * 22;
    ctx.strokeStyle = '#d8d8de'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx + 10 * p.facing, sy - 4); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.fillStyle = '#c8c8d4';
    ctx.beginPath(); ctx.arc(ax, ay, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#8a6b45'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx + 10 * p.facing, sy - 4); ctx.lineTo(sx + 18 * p.facing, sy + 6); ctx.stroke();
  }
  // Gather target indicator.
  if (p.gatherTarget && p.gatherTarget.alive) {
    ctx.strokeStyle = 'rgba(255,210,62,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.gatherTarget.x - cam.x, p.gatherTarget.y - cam.y, 30, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawHUD(ctx, s) {
  const { world, player, inv } = s;
  ctx.fillStyle = COLORS.hudBg;
  ctx.fillRect(14, 12, 300, 96);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
  ctx.strokeRect(14.5, 12.5, 300, 96);

  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const clock = isNight(world) ? '🌙 Night' : '☀ Day';
  ctx.fillText(`${clock} ${world.day}  —  ${s.kills} wolves driven off`, 24, 34);
  // Day progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(24, 42, 280, 6);
  ctx.fillStyle = isNight(world) ? '#8fa3d9' : '#ffd94d';
  ctx.fillRect(24, 42, 280 * (world.time / 150), 6);

  bar(ctx, 24, 56, 280, 18, player.health / 100, '#e74c3c', '♥ Health', `${Math.ceil(player.health)}`);
  bar(ctx, 24, 80, 280, 18, player.hunger / 100, '#e8a13c', '🍖 Hunger', `${Math.ceil(player.hunger)}`);

  // Hotbar: gathered goods + build choices, bottom centre.
  const slots = [
    { icon: '🪵', label: 'Wood', n: inv.wood },
    { icon: '🪨', label: 'Stone', n: inv.stone },
    { icon: '🫐', label: 'Berry', n: inv.berry },
    { icon: '🍲', label: 'Meal', n: inv.cooked },
    { icon: '🌾', label: 'Fiber', n: inv.fiber },
  ];
  const bw = 62, bh = 54, gap = 8;
  const totalW = slots.length * (bw + gap) - gap;
  let hx = (VIEW_W - totalW) / 2;
  const hy = VIEW_H - bh - 14;
  ctx.font = '20px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const sl of slots) {
    ctx.fillStyle = COLORS.hudBg; ctx.fillRect(hx, hy, bw, bh);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.strokeRect(hx + 0.5, hy + 0.5, bw, bh);
    ctx.fillText(sl.icon, hx + bw / 2, hy + 26);
    ctx.fillStyle = COLORS.hudText; ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`${sl.n}`, hx + bw / 2, hy + 46);
    ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = '#cbbf9f';
    ctx.fillText(sl.label, hx + bw / 2, hy + 62);
    ctx.font = '20px system-ui, sans-serif';
    hx += bw + gap;
  }

  // Build menu, bottom right.
  const bx = VIEW_W - 268, by = VIEW_H - 170;
  ctx.fillStyle = COLORS.hudBg; ctx.fillRect(bx, by, 254, 156);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.strokeRect(bx + 0.5, by + 0.5, 254, 156);
  ctx.fillStyle = COLORS.hudText; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Build  (B to place)', bx + 12, by + 20);
  let yy = by + 40;
  for (const [kind, r] of Object.entries(RECIPES)) {
    const sel = inv.selected === kind;
    ctx.fillStyle = sel ? 'rgba(255,210,62,0.25)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(bx + 8, yy - 14, 238, 22);
    ctx.fillStyle = sel ? '#ffd23e' : COLORS.hudText;
    ctx.font = (sel ? 'bold ' : '') + '13px system-ui, sans-serif';
    const cost = Object.entries(r).filter(([k]) => ['wood', 'stone'].includes(k)).map(([k, v]) => `${v} ${k}`).join(' + ');
    ctx.fillText(`[${r.key}] ${r.label} — ${cost}`, bx + 14, yy + 2);
    yy += 26;
  }
  ctx.fillStyle = '#cbbf9f'; ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Q eat  ·  C cook at fire', bx + 12, by + 132);
  ctx.fillText('Click / E gather  ·  Space attack', bx + 12, by + 148);

  // Toast message.
  if (s.toast && s.toastT > 0) {
    ctx.globalAlpha = Math.min(1, s.toastT);
    ctx.fillStyle = 'rgba(12,18,12,0.8)';
    const w = ctx.measureText(s.toast).width + 28;
    ctx.fillRect((VIEW_W - w) / 2, 122, w, 30);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(s.toast, VIEW_W / 2, 142);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }

  // Controls hint, top right.
  ctx.fillStyle = 'rgba(12,18,12,0.55)';
  ctx.fillRect(VIEW_W - 268, 12, 254, 30);
  ctx.fillStyle = '#e8e0cc'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('WASD move · Click gather / attack · P pause', VIEW_W - 141, 31);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(8, 14, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('EMBERWOOD', VIEW_W / 2, 210);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Survive the long night. Gather by day, build by dusk,', VIEW_W / 2, 260);
  ctx.fillText('and keep your fire lit — the wolves are watching.', VIEW_W / 2, 292);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cbbf9f';
  ctx.fillText('WASD / arrows — move      Click or E — gather & chop      Space — swing axe', VIEW_W / 2, 350);
  ctx.fillText('1 / 2 / 3 — pick a build      B — place it      Q — eat      C — cook at a campfire', VIEW_W / 2, 378);
  ctx.fillText('Chop wood, mine stone, pick berries. Build a campfire before dark:', VIEW_W / 2, 424);
  ctx.fillText('its light is the only thing the wolves fear.', VIEW_W / 2, 448);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(s.started ? 'Click or press Enter to play again' : 'Click or press Enter to begin', VIEW_W / 2, 520);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 14, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2ead8'; ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P to keep playing', VIEW_W / 2, VIEW_H / 2 + 30);
  ctx.textAlign = 'left';
}

function drawGameOver(ctx, s) {
  ctx.fillStyle = 'rgba(20, 6, 6, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('The night took you.', VIEW_W / 2, 300);
  ctx.fillStyle = '#f2ead8'; ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`You survived ${s.world.day - 1} night${s.world.day - 1 === 1 ? '' : 's'} and drove off ${s.kills} wolves.`, VIEW_W / 2, 350);
  ctx.fillText(`Gathered ${s.gathered} goods · built ${s.world.built.length} structures.`, VIEW_W / 2, 382);
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW_W / 2, 450);
  ctx.textAlign = 'left';
}
