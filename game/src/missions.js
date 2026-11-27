// SKY COURIER — missions: what the courier has to do. Rings hang in the
// sky in order, crates drift down on parachutes, and the runway judges the
// landing. Every mission is a small state machine the main loop ticks.

import { SCORE, WORLD } from './config.js';
import { mulberry32, range } from './random.js';
import { terrainHeight, RUNWAY } from './terrain.js';

export function makeMission(def) {
  const rng = mulberry32(WORLD.seed + def.rings * 131 + def.crates * 17 + def.id.length);
  const mission = {
    def,
    rings: [],
    crates: [],
    nextRing: 0,
    collected: 0,
    combo: 0,
    bestCombo: 0,
    score: 0,
    timeLeft: def.timeLimit,
    done: false,
    result: null, // 'complete' | 'failed' | 'crashed' | 'out-of-fuel'
    message: def.brief,
    messageT: 6,
    gust: 0,
    gustT: 0,
  };
  // Rings arc across the islands at flyable heights, in flying order.
  for (let i = 0; i < def.rings; i += 1) {
    const x = 2600 + (i * 8800) / Math.max(1, def.rings);
    const ground = terrainHeight(x);
    mission.rings.push({
      x,
      y: ground + range(rng, 130, 260),
      r: 42,
      passed: false,
    });
  }
  for (let i = 0; i < def.crates; i += 1) {
    mission.crates.push({
      x: range(rng, 2400, RUNWAY.x - 800),
      y: range(rng, 380, 520),
      vy: range(rng, 6, 10),
      caught: false,
      missed: false,
    });
  }
  return mission;
}

function ringHit(plane, ring) {
  const dx = plane.x - ring.x;
  const dy = plane.y - ring.y;
  return dx * dx + dy * dy < (ring.r + 26) * (ring.r + 26);
}

function crateHit(plane, crate) {
  return Math.abs(plane.x - crate.x) < 46 && Math.abs(plane.y - crate.y) < 46;
}

const PLANE_SINK_GOOD = 6;

export function landingGrade(plane) {
  const centre = Math.abs(plane.x - (RUNWAY.x + RUNWAY.width / 2));
  const smooth = plane.sinkRate <= 3 && plane.speed <= 34;
  if (centre < 150 && smooth) return 'perfect';
  if (centre < 320 && plane.sinkRate <= PLANE_SINK_GOOD) return 'good';
  return 'rough';
}

// One mission tick. planeEvent is what stepPlane reported ('landed',
// 'crash-terrain', ...). Returns nothing; the mission records its result.
export function stepMission(mission, plane, dt) {
  if (mission.done) return;
  mission.timeLeft -= dt;
  mission.messageT = Math.max(0, mission.messageT - dt);

  // Wind gusts build, push, and fade on their own slow rhythm.
  if (mission.def.gust) {
    mission.gustT -= dt;
    if (mission.gustT <= 0) {
      mission.gustT = range(Math.random, 2.5, 5);
      mission.gust = range(Math.random, -14, 14);
    }
  } else {
    mission.gust = 0;
  }

  const ring = mission.rings[mission.nextRing];
  if (ring && !ring.passed && ringHit(plane, ring)) {
    ring.passed = true;
    mission.nextRing += 1;
    mission.collected += 1;
    mission.combo += 1;
    mission.bestCombo = Math.max(mission.bestCombo, mission.combo);
    const bonus = SCORE.ring + (mission.combo - 1) * SCORE.ringComboBonus;
    mission.score += bonus;
    mission.message = `Cincin ${mission.collected} dari ${mission.def.rings} — +${bonus}!`;
    mission.messageT = 3;
    plane.fuel = Math.min(240, plane.fuel + 12);
  }

  for (const crate of mission.crates) {
    if (crate.caught || crate.missed) continue;
    // A crate only starts falling when the courier is close: its parachute
    // holds it in the sky until then, so every crate is catchable.
    if (plane.x > crate.x - 2200) crate.y -= crate.vy * dt;
    if (crateHit(plane, crate)) {
      crate.caught = true;
      mission.collected += 1;
      mission.score += SCORE.crate;
      mission.message = `Peti bantuan ditangkap! ${mission.collected}/${mission.def.crates} — +${SCORE.crate}`;
      mission.messageT = 3;
      plane.fuel = Math.min(240, plane.fuel + 18);
      // A crates-only sortie ends the moment the last crate is caught.
      if (mission.def.rings === 0 && mission.collected >= mission.def.crates) {
        mission.done = true;
        mission.result = 'complete';
        mission.message = `Semua ${mission.def.crates} peti tertangkap! Misi selesai!`;
        mission.messageT = 99;
        return;
      }
    } else if (crate.y <= terrainHeight(crate.x)) {
      crate.missed = true;
      mission.combo = 0;
      mission.message = 'Peti jatuh ke tanah…';
      mission.messageT = 2.5;
    }
  }

  if (plane.crashed) {
    mission.done = true;
    mission.result = 'crashed';
    mission.message = 'Pesawat jatuh! Tekan R untuk mencoba lagi.';
    mission.messageT = 99;
    return;
  }

  if (plane.landed) {
    const grade = landingGrade(plane);
    const points =
      grade === 'perfect' ? SCORE.landingPerfect : grade === 'good' ? SCORE.landingGood : SCORE.landingRough;
    const goalsMet =
      mission.nextRing >= mission.def.rings && mission.collected >= mission.def.crates;
    mission.score += points;
    mission.done = true;
    mission.result = goalsMet ? 'complete' : 'landed-early';
    mission.message =
      grade === 'perfect'
        ? `Pendaratan SEMPURNA! +${points} — ${mission.result === 'complete' ? 'Misi selesai!' : 'Tapi tugas belum tuntas.'}`
        : `Mendarat (${grade}) +${points} — ${mission.result === 'complete' ? 'Misi selesai!' : 'Tugas belum tuntas.'}`;
    mission.messageT = 99;
    return;
  }

  if (mission.timeLeft <= 0) {
    mission.done = true;
    mission.result = 'failed';
    mission.message = 'Waktu habis! Tekan R untuk mencoba lagi.';
    mission.messageT = 99;
    return;
  }

  if (plane.fuel <= 0 && plane.y <= terrainHeight(plane.x) + 2) {
    mission.done = true;
    mission.result = 'out-of-fuel';
    mission.message = 'Bahan bakar habis! Tekan R untuk mencoba lagi.';
    mission.messageT = 99;
  }
}

export function missionProgress(mission) {
  const total = mission.def.rings + mission.def.crates;
  if (total === 0) return mission.def.landingOnly ? (mission.done ? 1 : 0) : 0;
  return mission.collected / total;
}
