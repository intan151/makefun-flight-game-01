// SKY COURIER — shots: scripted states for the screenshots. Each shot builds
// a fixed, deterministic scene (seed 1) so the screenshots show the game at
// its best: the chase view over the islands, the lit instruments, a ring
// ahead and the runway in sight, with ALT / SPD / HDG on the HUD.

import { MISSIONS } from './config.js';
import { makeMission } from './missions.js';
import { makePlane } from './plane.js';
import { terrainHeight, RUNWAY } from './terrain.js';

function baseWorld(missionIndex, planeX, planeAlt, speed, throttle) {
  const plane = makePlane();
  plane.x = planeX;
  plane.y = planeAlt;
  plane.speed = speed;
  plane.throttle = throttle;
  plane.pitch = 0.06;
  plane.fuel = 240 * 0.72;
  const mission = makeMission(MISSIONS[missionIndex]);
  mission.timeLeft = MISSIONS[missionIndex].timeLimit - 54;
  mission.score = 450;
  return { plane, mission };
}

// The cover: mid-flight over the islands, two rings ahead, the runway far
// ahead on the horizon, HUD lit, fuel at 72%.
function shotCover(world) {
  const { plane, mission } = baseWorld(0, 5200, 195, 62, 0.62);
  mission.collected = 1;
  mission.combo = 2;
  mission.bestCombo = 2;
  mission.rings[0].passed = true;
  mission.nextRing = 1;
  mission.rings[1].x = plane.x + 480;
  mission.rings[1].y = plane.y - 8;
  mission.message = 'Cincin 1 dari 5 — +150! Terus ke cincin berikutnya.';
  mission.messageT = 99;
  world.plane = plane;
  world.mission = mission;
  world.screen = 'playing';
}

// Through the ring: the next ring close ahead, the plane lined up on it.
function shotRing(world) {
  const { plane, mission } = baseWorld(0, 7350, 175, 68, 0.7);
  mission.collected = 2;
  mission.combo = 3;
  mission.bestCombo = 3;
  mission.rings[0].passed = true;
  mission.rings[1].passed = true;
  mission.nextRing = 2;
  mission.rings[2].x = plane.x + 470;
  mission.rings[2].y = plane.y + 6;
  mission.message = 'Cincin 2 dari 5 — +175! Kombo 3x.';
  mission.messageT = 99;
  world.plane = plane;
  world.mission = mission;
  world.screen = 'playing';
}

// Final approach at dusk: low over the sea, flaps down, runway lights ahead.
function shotLanding(world) {
  const plane = makePlane();
  plane.x = RUNWAY.x - 480;
  plane.y = terrainHeight(RUNWAY.x - 480) + 70;
  plane.speed = 38;
  plane.throttle = 0.34;
  plane.pitch = 0.1;
  plane.flaps = true;
  plane.fuel = 240 * 0.3;
  const mission = makeMission(MISSIONS[2]);
  mission.timeLeft = 96;
  mission.score = 900;
  mission.collected = 3;
  mission.rings.forEach((ring) => { ring.passed = true; });
  mission.nextRing = 3;
  mission.message = 'Landasan di depan — turunkan kecepatan, jaga hidung tetap rata.';
  mission.messageT = 99;
  world.plane = plane;
  world.mission = mission;
  world.screen = 'playing';
}

// Title screen over the islands, plane parked on the runway.
function shotTitle(world) {
  const plane = makePlane();
  plane.x = RUNWAY.x + 200;
  plane.y = RUNWAY.height;
  plane.speed = 0;
  plane.throttle = 0;
  plane.onGround = true;
  const mission = makeMission(MISSIONS[0]);
  mission.timeLeft = MISSIONS[0].timeLimit;
  mission.score = 0;
  world.plane = plane;
  world.mission = mission;
  world.screen = 'title';
  world.selected = 0;
}

export const SHOTS = { cover: shotCover, ring: shotRing, landing: shotLanding, title: shotTitle };

export function applyShot(world, name) {
  const fn = SHOTS[name] || SHOTS.cover;
  fn(world);
}
