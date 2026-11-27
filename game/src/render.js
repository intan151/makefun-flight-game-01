// SKY COURIER — render: everything the pilot sees of the world. Sky, sun,
// clouds, sea, islands, runway, rings, crates and the courier aircraft
// itself, all drawn on one canvas from the world state.

import { VIEW, WORLD } from './config.js';
import { terrainHeight, isRunway, RUNWAY, LANDMARKS, CLOUDS } from './terrain.js';

const SX = 1.4; // px per metre, horizontal
const SY = 0.9; // px per metre, vertical

export function makeCamera() {
  return { x: 0, y: 300 };
}

export function updateCamera(camera, plane, dt) {
  const targetX = plane.x;
  const targetY = plane.y;
  const k = Math.min(1, dt * 3);
  camera.x += (targetX - camera.x) * k;
  camera.y += (targetY - camera.y) * k;
}

export function worldToScreen(camera, x, y) {
  return {
    x: (x - camera.x) * SX + 400,
    y: 430 - (y - camera.y) * SY,
  };
}

function drawSky(ctx, camera, time, dusk) {
  const top = dusk ? '#2b3a6e' : '#3f8fd2';
  const mid = dusk ? '#e8845a' : '#8ec8ee';
  const low = dusk ? '#f7b267' : '#d9f0ff';
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun, low in the west, warm at dusk.
  const sunX = 1010;
  const sunY = dusk ? 300 : 110;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 196, 110, 0.55)');
  glow.addColorStop(1, 'rgba(255, 196, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = dusk ? '#ffdf8a' : '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, camera, time) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (const cloud of CLOUDS) {
    const cx = ((cloud.x + time * cloud.speed - camera.x * 0.45) % (WORLD.length + 800)) * 0.55;
    const sx = ((cx % (VIEW.width + 400)) + VIEW.width + 400) % (VIEW.width + 400) - 200;
    const sy = 470 - cloud.y * 0.45;
    ctx.beginPath();
    ctx.ellipse(sx, sy, cloud.w * 0.42, cloud.w * 0.13, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + cloud.w * 0.24, sy + 7, cloud.w * 0.27, cloud.w * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(sx - cloud.w * 0.25, sy + 8, cloud.w * 0.25, cloud.w * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, camera) {
  const seaY = worldToScreen(camera, 0, 0).y;
  if (seaY >= VIEW.height) return;
  const g = ctx.createLinearGradient(0, seaY, 0, VIEW.height);
  g.addColorStop(0, '#2f9fd8');
  g.addColorStop(1, '#0d4d80');
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.max(0, seaY), VIEW.width, VIEW.height - Math.max(0, seaY));
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i += 1) {
    const wx = ((i * 173 + camera.x * 2.2) % (VIEW.width + 120)) - 60;
    const wy = seaY + 14 + ((i * 47) % Math.max(20, VIEW.height - seaY - 30));
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 14, wy - 4, wx + 30, wy);
    ctx.stroke();
  }
}

function drawTerrain(ctx, camera) {
  const left = camera.x - 400 / SX - 40;
  const right = camera.x + (VIEW.width - 400) / SX + 40;
  ctx.beginPath();
  ctx.moveTo(-20, VIEW.height + 20);
  let first = true;
  for (let x = left; x <= right; x += 10) {
    const h = terrainHeight(x);
    const p = worldToScreen(camera, x, h);
    if (first) {
      ctx.lineTo(p.x, p.y);
      first = false;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.lineTo(VIEW.width + 20, VIEW.height + 20);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 200, 0, VIEW.height);
  g.addColorStop(0, '#5da24a');
  g.addColorStop(0.5, '#3d7a33');
  g.addColorStop(1, '#23501f');
  ctx.fillStyle = g;
  ctx.fill();
  // Beach: a sand rim where the land meets the sea.
  ctx.strokeStyle = '#e8d29a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = left; x <= right; x += 10) {
    const h = terrainHeight(x);
    if (h > 8) continue;
    const p = worldToScreen(camera, x, Math.max(0, h));
    if (x === left) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

function drawLandmarks(ctx, camera) {
  for (const palm of LANDMARKS.palms) {
    const p = worldToScreen(camera, palm.x, palm.y);
    if (p.x < -40 || p.x > VIEW.width + 40 || p.y > VIEW.height) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(palm.lean);
    ctx.scale(palm.s, palm.s);
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -18, 4, -34);
    ctx.stroke();
    ctx.strokeStyle = '#2f7a33';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      ctx.beginPath();
      ctx.moveTo(4, -34);
      ctx.quadraticCurveTo(4 + Math.cos(a) * 20, -34 + Math.sin(a) * 14, 4 + Math.cos(a) * 30, -34 + Math.sin(a) * 22 + 8);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const hut of LANDMARKS.huts) {
    const p = worldToScreen(camera, hut.x, hut.y);
    if (p.x < -60 || p.x > VIEW.width + 60) continue;
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(p.x - hut.w / 2, p.y - 16, hut.w, 16);
    ctx.fillStyle = '#b3543a';
    ctx.beginPath();
    ctx.moveTo(p.x - hut.w / 2 - 4, p.y - 16);
    ctx.lineTo(p.x, p.y - 32);
    ctx.lineTo(p.x + hut.w / 2 + 4, p.y - 16);
    ctx.closePath();
    ctx.fill();
  }
  for (const beacon of LANDMARKS.beacons) {
    const p = worldToScreen(camera, beacon.x, beacon.y);
    if (p.x < -20 || p.x > VIEW.width + 20) continue;
    ctx.strokeStyle = '#d8d8d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - 34);
    ctx.stroke();
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 38, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRunway(ctx, camera, time) {
  const a = worldToScreen(camera, RUNWAY.x, RUNWAY.height);
  const b = worldToScreen(camera, RUNWAY.x + RUNWAY.width, RUNWAY.height);
  if (b.x < -20 || a.x > VIEW.width + 20) return;
  ctx.fillStyle = '#3a3f46';
  ctx.fillRect(a.x, a.y - 6, b.x - a.x, 12);
  ctx.fillStyle = '#f5f5f5';
  const dashW = 26;
  for (let x = a.x + 14; x < b.x - 14; x += dashW * 2) {
    ctx.fillRect(x, a.y - 1.5, dashW, 3);
  }
  // Threshold bars and a windsock at the near end.
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(a.x, a.y - 6, 6, 12);
  ctx.fillRect(b.x - 6, a.y - 6, 6, 12);
  const sock = worldToScreen(camera, RUNWAY.x - 60, RUNWAY.height);
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sock.x, sock.y);
  ctx.lineTo(sock.x, sock.y - 30);
  ctx.stroke();
  ctx.fillStyle = '#ff7a3c';
  ctx.save();
  ctx.translate(sock.x, sock.y - 30);
  ctx.rotate(Math.sin(time * 1.4) * 0.15 - 0.35);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(26, -5);
  ctx.lineTo(26, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const labelX = Math.max(90, Math.min(VIEW.width - 90, (a.x + b.x) / 2));
  ctx.fillText('PULAU KENCANA', labelX, a.y - 16);
}

function drawRings(ctx, camera, mission, time) {
  for (let i = 0; i < mission.rings.length; i += 1) {
    const ring = mission.rings[i];
    const p = worldToScreen(camera, ring.x, ring.y);
    const isNext = i === mission.nextRing;
    // The next ring, off-screen ahead: a gold arrow at the screen edge with
    // its distance, so the pilot always knows where to fly.
    if (isNext && !ring.passed && p.x > VIEW.width + 40) {
      const dist = Math.round(ring.x - camera.x);
      ctx.save();
      ctx.fillStyle = '#ffd23e';
      ctx.strokeStyle = '#8a5a10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(VIEW.width - 28, 400);
      ctx.lineTo(VIEW.width - 58, 384);
      ctx.lineTo(VIEW.width - 58, 416);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`CINCIN ${i + 1} • ${dist} m`, VIEW.width - 66, 405);
      ctx.restore();
      continue;
    }
    if (p.x < -120 || p.x > VIEW.width + 120) continue;
    const pulse = isNext ? 1 + Math.sin(time * 4) * 0.08 : 1;
    const r = ring.r * pulse;
    ctx.save();
    ctx.globalAlpha = ring.passed ? 0.25 : 1;
    ctx.lineWidth = 10;
    ctx.strokeStyle = isNext ? '#ffd23e' : '#c98f1b';
    ctx.shadowColor = isNext ? '#ffdf6b' : 'transparent';
    ctx.shadowBlur = isNext ? 22 : 0;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r - 7, 0, Math.PI * 2);
    ctx.stroke();
    if (isNext) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CINCIN ${i + 1}`, p.x, p.y - r - 12);
    }
    ctx.restore();
  }
}

function drawCrates(ctx, camera, mission, time) {
  for (const crate of mission.crates) {
    if (crate.caught || crate.missed) continue;
    const p = worldToScreen(camera, crate.x, crate.y);
    if (p.x < -60 || p.x > VIEW.width + 60) continue;
    const sway = Math.sin(time * 2 + crate.x * 0.01) * 6;
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - 16 + sway, p.y - 26);
    ctx.lineTo(p.x - 12, p.y - 8);
    ctx.moveTo(p.x + 16 + sway, p.y - 26);
    ctx.lineTo(p.x + 12, p.y - 8);
    ctx.stroke();
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.arc(p.x + sway, p.y - 26, 18, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8763e';
    ctx.fillRect(p.x - 13, p.y - 8, 26, 22);
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - 13, p.y - 8, 26, 22);
    ctx.beginPath();
    ctx.moveTo(p.x - 13, p.y + 3);
    ctx.lineTo(p.x + 13, p.y + 3);
    ctx.moveTo(p.x, p.y - 8);
    ctx.lineTo(p.x, p.y + 14);
    ctx.stroke();
  }
}

export function drawPlane(ctx, plane, time) {
  const px = 400;
  const py = 430;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-plane.pitch);
  ctx.scale(1.25, 1.25);
  // Propeller: two thin blades, blurred by speed, with a small hub.
  const propAngle = time * (6 + plane.throttle * 30);
  ctx.save();
  ctx.translate(46, 0);
  ctx.rotate(propAngle);
  ctx.strokeStyle = 'rgba(40, 40, 40, 0.4)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, 20);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(46, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Tail fin with the courier stripe.
  ctx.fillStyle = '#c23b2e';
  ctx.beginPath();
  ctx.moveTo(-34, -4);
  ctx.lineTo(-48, -26);
  ctx.lineTo(-38, -26);
  ctx.lineTo(-26, -6);
  ctx.closePath();
  ctx.fill();
  // Fuselage: a built-looking courier plane, cream with a red cheatline.
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath();
  ctx.moveTo(-46, -2);
  ctx.quadraticCurveTo(-40, -14, -8, -15);
  ctx.quadraticCurveTo(28, -15, 44, -4);
  ctx.quadraticCurveTo(48, 0, 44, 4);
  ctx.quadraticCurveTo(20, 12, -12, 11);
  ctx.quadraticCurveTo(-40, 10, -46, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c23b2e';
  ctx.fillRect(-30, 2, 66, 4);
  // Cabin windows, lit.
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.ellipse(18, -9, 10, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(2, -10, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(20, -10, 4, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing and landing gear.
  ctx.fillStyle = '#e8d9b8';
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.lineTo(14, 8);
  ctx.lineTo(4, 26);
  ctx.lineTo(-14, 26);
  ctx.closePath();
  ctx.fill();
  if (plane.y - terrainHeight(plane.x) < 60) {
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, 10);
    ctx.lineTo(-24, 20);
    ctx.moveTo(24, 10);
    ctx.lineTo(24, 20);
    ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(-24, 22, 4, 0, Math.PI * 2);
    ctx.arc(24, 22, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Navigation lights, blinking.
  const blink = Math.sin(time * 6) > 0;
  ctx.fillStyle = blink ? '#ff3b30' : '#7a1f1a';
  ctx.beginPath();
  ctx.arc(-46, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? '#37e05a' : '#1d6b2f';
  ctx.beginPath();
  ctx.arc(44, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The whole world scene for one frame. dusk is true on mission 3.
export function renderScene(ctx, world, time) {
  const { camera, plane, mission } = world;
  const dusk = mission && mission.def.id === 'pendaratan-senja';
  drawSky(ctx, camera, time, dusk);
  drawClouds(ctx, camera, time);
  drawSea(ctx, camera);
  drawTerrain(ctx, camera);
  drawLandmarks(ctx, camera);
  drawRunway(ctx, camera, time);
  if (mission) {
    drawRings(ctx, camera, mission, time);
    drawCrates(ctx, camera, mission, time);
  }
  drawPlane(ctx, plane, time);
}
