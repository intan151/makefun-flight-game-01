// SKY COURIER — terrain: the archipelago the courier flies over. One seeded
// height field gives hills, beaches and sea; the runway and the palm groves
// are placed on flat ground the field itself guarantees.

import { WORLD } from './config.js';
import { makeNoise1D, mulberry32, range } from './random.js';

const noise = makeNoise1D(WORLD.seed, 900, 3);

function baseHeight(x) {
  // Rolling hills that never rise above hillMax and sink into the sea
  // between islands, so the map reads as separate islands.
  const n = noise(x);
  const swell = Math.sin(x / 5200) * 0.5 + 0.5;
  const h = (n * 0.6 + 0.4) * swell * WORLD.hillMax;
  return Math.max(0, h - 60);
}

export const RUNWAY = {
  x: 16800,
  width: 900,
  // The runway sits on flattened ground at 40 m.
  height: 40,
};

export function terrainHeight(x) {
  if (x < 0) return baseHeight(0);
  if (x > WORLD.length) return baseHeight(WORLD.length);
  // Flatten a wide approach corridor under the runway so the final
  // approach is fair: flat ground from 800 m before the strip, easing
  // back to the hills over the next 800 m.
  const d = Math.abs(x - (RUNWAY.x + RUNWAY.width / 2));
  if (d < RUNWAY.width / 2 + 1600) {
    const edge = baseHeight(x);
    const t = Math.min(1, Math.max(0, (d - (RUNWAY.width / 2 + 800)) / 800));
    const smooth = t * t * (3 - 2 * t);
    return RUNWAY.height + (edge - RUNWAY.height) * smooth;
  }
  return baseHeight(x);
}

export function isRunway(x) {
  return x >= RUNWAY.x && x <= RUNWAY.x + RUNWAY.width;
}

export function isSea(x) {
  return terrainHeight(x) <= 2;
}

// Palm trees, huts and beacons, placed once from the seed so every flight
// sees the same islands.
function buildLandmarks() {
  const rng = mulberry32(WORLD.seed + 77);
  const palms = [];
  const huts = [];
  const beacons = [];
  for (let x = 400; x < WORLD.length - 400; x += 180) {
    if (isRunway(x)) continue;
    const h = terrainHeight(x);
    if (h > 8 && rng() < 0.55) {
      palms.push({ x: x + range(rng, -60, 60), y: h, lean: range(rng, -0.25, 0.25), s: range(rng, 0.8, 1.3) });
    }
    if (h > 20 && rng() < 0.08) {
      huts.push({ x: x + range(rng, -40, 40), y: h, w: range(rng, 26, 40) });
    }
  }
  for (let x = 2600; x < WORLD.length; x += 4200) {
    beacons.push({ x, y: terrainHeight(x) });
  }
  return { palms, huts, beacons };
}

export const LANDMARKS = buildLandmarks();

// Clouds drift slowly and wrap around the camera; their positions come
// from the seed too.
export function buildClouds() {
  const rng = mulberry32(WORLD.seed + 31);
  const clouds = [];
  for (let i = 0; i < 16; i += 1) {
    clouds.push({
      x: rng() * WORLD.length,
      y: range(rng, 320, 620),
      w: range(rng, 120, 320),
      speed: range(rng, 2, 7),
    });
  }
  return clouds;
}

export const CLOUDS = buildClouds();
