// SKY COURIER — plane: the courier aircraft and its flight model. Speed,
// pitch and altitude are real numbers; the renderer and the missions only
// read them, they never push the plane around themselves.

import { PLANE, WORLD } from './config.js';
import { terrainHeight, isRunway } from './terrain.js';

export function makePlane() {
  return {
    x: 600,
    y: 320, // altitude in metres above sea level
    speed: PLANE.cruiseSpeed,
    pitch: 0, // radians, positive = nose up
    heading: 90, // degrees, 90 = east along the islands
    throttle: 0.55,
    fuel: PLANE.fuelMax,
    damage: 0, // 0..100; 100 ends the flight
    onGround: false,
    landed: false,
    crashed: false,
    sinkRate: 0,
    flaps: false,
  };
}

export function resetPlane(plane, startX, startAlt) {
  const fresh = makePlane();
  fresh.x = startX;
  fresh.y = startAlt;
  fresh.fuel = PLANE.fuelMax;
  Object.assign(plane, fresh);
}

// One physics step. input: { pitchUp, pitchDown, throttleUp, throttleDown,
// flaps, dt }. Returns an event string ('stall' | 'crash-terrain' |
// 'crash-sea' | 'landed' | null) when something worth announcing happens.
export function stepPlane(plane, input, dt, gust) {
  if (plane.crashed || plane.landed) return null;

  if (input.throttleUp) plane.throttle = Math.min(1, plane.throttle + dt * 0.7);
  if (input.throttleDown) plane.throttle = Math.max(0, plane.throttle - dt * 0.7);
  if (input.flapsPressed) plane.flaps = !plane.flaps;

  const pitchInput = (input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0);
  // The nose answers less when slow: a heavy, honest feel.
  const authority = 0.45 + 0.55 * Math.min(1, plane.speed / PLANE.cruiseSpeed);
  plane.pitch += pitchInput * PLANE.pitchRate * authority * dt;
  plane.pitch = Math.max(-PLANE.maxPitch, Math.min(PLANE.maxPitch, plane.pitch));
  // The nose eases back toward level when the pilot lets go.
  if (pitchInput === 0) plane.pitch *= Math.max(0, 1 - dt * 0.6);

  const lift = Math.sin(plane.pitch);
  const thrust = plane.throttle * PLANE.throttleAccel;
  const drag =
    PLANE.dragQuad * plane.speed * plane.speed + PLANE.dragLin * plane.speed + (plane.flaps ? 9 : 0);
  plane.speed += (thrust - drag) * dt;
  // Energy exchange: climbing costs speed, diving gains it back, so
  // throttle and pitch discipline decide how far a sortie goes.
  if (lift > 0) plane.speed -= lift * PLANE.climbCost * dt;
  else plane.speed -= lift * PLANE.diveGain * dt;
  plane.speed = Math.max(0, Math.min(PLANE.maxSpeed, plane.speed));

  // Climbing trades speed for altitude; diving trades it back.
  const verticalSpeed = plane.speed * lift - PLANE.gravityPull * (1 - lift * lift) * 0.12;
  plane.sinkRate = -verticalSpeed;
  plane.y += verticalSpeed * dt;
  plane.x += (plane.speed * Math.cos(plane.pitch) + gust) * dt;
  plane.heading = 90 - (plane.pitch * 180) / Math.PI;

  // Fuel burns with throttle; an empty tank means gliding, not falling.
  plane.fuel -= plane.throttle * PLANE.fuelBurn * dt;
  if (plane.fuel <= 0) {
    plane.fuel = 0;
    plane.throttle = 0;
  }

  const ground = terrainHeight(plane.x);
  if (plane.y <= ground) {
    plane.y = ground;
    // The strip, plus its flat overshoot apron, counts as runway.
    const onStrip =
      isRunway(plane.x) ||
      (plane.x >= RUNWAY.x - 300 && plane.x <= RUNWAY.x + RUNWAY.width && ground <= RUNWAY.height + 5);
    if (onStrip) {
      // Touchdown on the strip: judge it by speed and sink rate.
      if (plane.speed <= PLANE.safeLandingSpeed && plane.sinkRate <= PLANE.safeLandingSink) {
        plane.onGround = true;
        plane.landed = true;
        plane.speed *= Math.max(0, 1 - dt * 1.4);
        return 'landed';
      }
      if (plane.sinkRate > PLANE.crashSink || plane.speed > PLANE.safeLandingSpeed + 30) {
        plane.crashed = true;
        return 'crash-runway';
      }
      // A rough but survivable bounce: scrape the strip and keep rolling.
      plane.damage += 18;
      plane.speed *= 0.6;
      plane.y = ground + 6;
      plane.pitch = 0.08;
      return 'bounce';
    }
    if (ground <= 2) {
      plane.crashed = true;
      return 'crash-sea';
    }
    plane.crashed = true;
    return 'crash-terrain';
  }

  // Below flying speed with the nose high, the wing gives up.
  if (plane.speed < PLANE.minSpeed && plane.y > ground + 30) {
    plane.y -= (PLANE.minSpeed - plane.speed) * 0.9 * dt;
    if (input.throttleUp) return 'stall';
  }

  if (plane.x >= WORLD.length) {
    // The end of the charted islands: turn the courier around.
    plane.x = WORLD.length - 200;
    plane.pitch = 0;
    return 'turnaround';
  }
  return null;
}
