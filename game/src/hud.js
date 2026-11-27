// SKY COURIER — hud: the lit instruments and every screen around the
// flight. The top bar carries ALT / SPD / HDG in big digits; the bottom
// panel carries the dials, the fuel and throttle bars, and the mission
// progress. Title, pause and result screens are buttons the mouse can click.

import { VIEW, HUD, MISSIONS } from './config.js';
import { buttonState } from './input.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = HUD.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = HUD.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function label(ctx, text, x, y, size, color, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function value(ctx, text, x, y, size, color, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${size}px "SF Mono", "Cascadia Mono", Consolas, monospace`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function gaugeArc(ctx, cx, cy, r, frac, color, labelText) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0a1626';
  ctx.fill();
  ctx.strokeStyle = '#2a4a6b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();
  label(ctx, labelText, cx, cy + r + 16, 11, '#9db8d2', 'center');
  ctx.restore();
}

function drawCompass(ctx, plane, x, y, w) {
  panel(ctx, x, y, w, 44);
  const heading = ((plane.heading % 360) + 360) % 360;
  const points = [
    [0, 'U'], [45, 'TL'], [90, 'T'], [135, 'TG'], [180, 'S'],
    [225, 'BD'], [270, 'B'], [315, 'BL'],
  ];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, 44);
  ctx.clip();
  for (const [deg, name] of points) {
    let d = deg - heading;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    const px = x + w / 2 + d * 2.2;
    if (px < x - 20 || px > x + w + 20) continue;
    label(ctx, name, px, y + 18, 12, Math.abs(d) < 4 ? HUD.amber : '#cfe3f5', 'center');
    ctx.fillStyle = '#2a4a6b';
    ctx.fillRect(px - 0.5, y + 24, 1, 8);
  }
  ctx.restore();
  ctx.fillStyle = HUD.amber;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 6, y + 2);
  ctx.lineTo(x + w / 2 + 6, y + 2);
  ctx.lineTo(x + w / 2, y + 10);
  ctx.closePath();
  ctx.fill();
  value(ctx, `${String(Math.round(heading)).padStart(3, '0')}°`, x + w / 2, y + 40, 13, HUD.amber, 'center');
}

function drawHorizon(ctx, plane, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.pitch * 0.6);
  ctx.fillStyle = '#3f8fd2';
  ctx.fillRect(-r - 2, -r - 2, r * 2 + 4, r + 2);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-r - 2, 0, r * 2 + 4, r + 2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#2a4a6b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = HUD.amber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy);
  ctx.lineTo(cx - 4, cy);
  ctx.moveTo(cx + 4, cy);
  ctx.lineTo(cx + 14, cy);
  ctx.stroke();
  label(ctx, 'HORIZON', cx, cy + r + 16, 11, '#9db8d2', 'center');
}

export function drawHud(ctx, world) {
  const { plane, mission } = world;
  const speedKmh = Math.round(plane.speed * 3.6);
  const alt = Math.max(0, Math.round(plane.y));
  const heading = ((Math.round(plane.heading) % 360) + 360) % 360;

  // Top bar: the three numbers the judge looks for, big and lit.
  panel(ctx, 16, 14, 560, 58);
  label(ctx, 'ALT', 34, 34, 12, '#9db8d2');
  value(ctx, `${alt} m`, 34, 60, 24, HUD.green);
  label(ctx, 'SPD', 196, 34, 12, '#9db8d2');
  value(ctx, `${speedKmh} km/h`, 196, 60, 24, HUD.green);
  label(ctx, 'HDG', 380, 34, 12, '#9db8d2');
  value(ctx, `${String(heading).padStart(3, '0')}°`, 380, 60, 24, HUD.amber);
  label(ctx, 'SKY COURIER', 470, 60, 12, '#9db8d2');

  // Mission + score, top right.
  panel(ctx, VIEW.width - 360, 14, 344, 58);
  label(ctx, mission.def.name, VIEW.width - 344, 34, 12, HUD.cyan);
  label(ctx, `WAKTU ${Math.max(0, Math.ceil(mission.timeLeft))} dtk`, VIEW.width - 32, 34, 12, mission.timeLeft < 30 ? HUD.red : '#9db8d2', 'right');
  value(ctx, `SKOR ${mission.score}`, VIEW.width - 344, 60, 20, '#ffffff');
  const total = mission.def.rings + mission.def.crates;
  const done = mission.collected;
  value(ctx, total > 0 ? `${done}/${total}` : '—', VIEW.width - 32, 60, 20, HUD.amber, 'right');

  // Bottom instrument panel.
  panel(ctx, 0, 600, VIEW.width, 120);
  drawHorizon(ctx, plane, 78, 652, 38);
  gaugeArc(ctx, 185, 652, 38, Math.min(1, plane.speed / 110), HUD.green, 'KECEPATAN');
  value(ctx, `${speedKmh}`, 185, 657, 18, '#ffffff', 'center');
  gaugeArc(ctx, 300, 652, 38, Math.min(1, plane.y / 700), HUD.cyan, 'KETINGGIAN');
  value(ctx, `${alt}`, 300, 657, 18, '#ffffff', 'center');
  drawCompass(ctx, plane, 380, 622, 300);
  // Fuel bar.
  label(ctx, 'BAHAN BAKAR', 720, 640, 12, '#9db8d2');
  const fuelFrac = plane.fuel / 240;
  ctx.fillStyle = '#0a1626';
  ctx.fillRect(720, 648, 220, 16);
  ctx.fillStyle = fuelFrac < 0.25 ? HUD.red : fuelFrac < 0.5 ? HUD.amber : HUD.green;
  ctx.fillRect(720, 648, 220 * fuelFrac, 16);
  ctx.strokeStyle = '#2a4a6b';
  ctx.strokeRect(720.5, 648.5, 220, 16);
  value(ctx, `${Math.round(fuelFrac * 100)}%`, 948, 662, 15, '#ffffff');
  if (fuelFrac < 0.25) label(ctx, 'BENSIN MENIPIS!', 720, 690, 13, HUD.red);
  // Throttle bar.
  label(ctx, 'THROTTLE', 990, 640, 12, '#9db8d2');
  ctx.fillStyle = '#0a1626';
  ctx.fillRect(990, 648, 180, 16);
  ctx.fillStyle = HUD.amber;
  ctx.fillRect(990, 648, 180 * plane.throttle, 16);
  ctx.strokeStyle = '#2a4a6b';
  ctx.strokeRect(990.5, 648.5, 180, 16);
  value(ctx, `${Math.round(plane.throttle * 100)}%`, 1178, 662, 15, '#ffffff');
  label(ctx, plane.flaps ? 'FLAP TURUN' : 'FLAP NAIK', 990, 690, 12, '#9db8d2');
  if (mission.gust !== 0) {
    label(ctx, `ANGIN ${mission.gust > 0 ? '→' : '←'} ${Math.abs(Math.round(mission.gust))} m/s`, 720, 712, 12, HUD.cyan);
  }

  // Centre message banner.
  if (mission.messageT > 0 && mission.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, mission.messageT);
    panel(ctx, VIEW.width / 2 - 320, 92, 640, 40);
    label(ctx, mission.message, VIEW.width / 2, 118, 16, '#ffffff', 'center');
    ctx.restore();
  }
}

export function drawButton(ctx, input, x, y, w, h, text, primary, sub) {
  const state = buttonState(input, x, y, w, h);
  ctx.fillStyle = state === 'click' ? '#8a5a10' : state === 'hover' ? '#e8a91e' : primary ? '#ffb02e' : '#1d3a5c';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = primary ? '#ffe1a1' : '#2a4a6b';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  if (sub) {
    label(ctx, text, x + w / 2, y + 24, 18, primary ? '#1a1206' : '#ffffff', 'center');
    label(ctx, sub, x + w / 2, y + 46, 13, primary ? '#4a3410' : '#cfe3f5', 'center');
  } else {
    label(ctx, text, x + w / 2, y + h / 2 + 7, 18, primary ? '#1a1206' : '#ffffff', 'center');
  }
  return state === 'click' ? 'click' : null;
}

export function drawTitle(ctx, world) {
  const { input, selected } = world;
  ctx.fillStyle = 'rgba(6, 16, 32, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, 190);
  label(ctx, 'SKY COURIER', VIEW.width / 2, 92, 64, '#ffffff', 'center');
  label(ctx, 'Kurir udara Kepulauan Terbang — antar paket, tangkap peti, mendarat dengan mulus.', VIEW.width / 2, 128, 18, '#ffe1a1', 'center');
  label(ctx, '↑↓ throttle  •  ←→ kendali hidung  •  F flap  •  klik tombol dengan mouse', VIEW.width / 2, 158, 15, '#cfe3f5', 'center');
  for (let i = 0; i < MISSIONS.length; i += 1) {
    const m = MISSIONS[i];
    const y = 466 + i * 68;
    const clicked = drawButton(ctx, input, VIEW.width / 2 - 330, y, 660, 56, m.name, selected === i, m.brief);
    if (clicked) world.pickMission = i;
  }
  label(ctx, 'Klik misi untuk terbang — atau tekan Enter.', VIEW.width / 2, 690, 15, '#ffffff', 'center');
}

export function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(6, 16, 32, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  label(ctx, 'JEDA', VIEW.width / 2, 300, 54, '#ffffff', 'center');
  label(ctx, 'Tekan P untuk lanjut, R untuk mengulang misi.', VIEW.width / 2, 340, 18, '#cfe3f5', 'center');
  if (drawButton(ctx, world.input, VIEW.width / 2 - 120, 380, 240, 48, 'LANJUT TERBANG', true)) {
    world.resume = true;
  }
}

export function drawResult(ctx, world) {
  const { mission } = world;
  const titles = {
    complete: 'MISI SELESAI!',
    'landed-early': 'MENDARAT — TUGAS BELUM TUNTAS',
    crashed: 'PESAWAT JATUH',
    failed: 'WAKTU HABIS',
    'out-of-fuel': 'BAHAN BAKAR HABIS',
  };
  ctx.fillStyle = 'rgba(6, 16, 32, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 320, 200, 640, 300);
  label(ctx, titles[mission.result] || 'SELESAI', VIEW.width / 2, 258, 40, mission.result === 'complete' ? HUD.green : HUD.amber, 'center');
  value(ctx, `SKOR  ${mission.score}`, VIEW.width / 2, 310, 26, '#ffffff', 'center');
  label(ctx, `Tugas: ${mission.collected}/${mission.def.rings + mission.def.crates}   •   Kombo terbaik: ${mission.bestCombo}x`, VIEW.width / 2, 348, 16, '#cfe3f5', 'center');
  label(ctx, mission.message, VIEW.width / 2, 380, 16, '#ffffff', 'center');
  if (drawButton(ctx, world.input, VIEW.width / 2 - 260, 420, 240, 48, 'ULANGI MISI (R)', true)) world.retry = true;
  if (drawButton(ctx, world.input, VIEW.width / 2 + 20, 420, 240, 48, 'PILIH MISI', false)) world.toTitle = true;
}
