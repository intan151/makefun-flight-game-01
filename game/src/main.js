// SKY COURIER — main: the game loop and the screen state machine. Title,
// flying, paused and result screens; keyboard and mouse both work; a
// ?shot= URL parameter freezes one scripted scene for screenshots.

import { VIEW, MISSIONS } from './config.js';
import { makePlane, resetPlane, stepPlane } from './plane.js';
import { makeMission, stepMission } from './missions.js';
import { makeInput, attachInput, readFlightInput, consumeEdges } from './input.js';
import { makeAudio, unlockAudio, setEngineSound, playRing, playCrate, playLand, playCrash, toggleMute } from './audio.js';
import { makeCamera, updateCamera, renderScene } from './render.js';
import { drawHud, drawTitle, drawPaused, drawResult } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = makeInput();
attachInput(input, canvas);
const audio = makeAudio();
const camera = makeCamera();

const world = {
  screen: 'title', // title | playing | paused | over
  plane: makePlane(),
  mission: makeMission(MISSIONS[0]),
  camera,
  input,
  selected: 0,
  pickMission: -1,
  resume: false,
  retry: false,
  toTitle: false,
  time: 0,
  lastEvent: null,
};

function startMission(index) {
  world.mission = makeMission(MISSIONS[index]);
  resetPlane(world.plane, MISSIONS[index].startX, 320);
  world.plane.fuel = 240 * MISSIONS[index].fuelStart;
  world.screen = 'playing';
  world.time = 0;
  world.lastEvent = null;
  updateCamera(camera, world.plane, 1);
  unlockAudio(audio);
}

function toTitle() {
  world.screen = 'title';
  world.selected = 0;
  resetPlane(world.plane, 600, 320);
  world.mission = makeMission(MISSIONS[0]);
  updateCamera(camera, world.plane, 1);
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  world.time += dt;
  const edges = consumeEdges(input);

  if (edges.mute) toggleMute(audio);

  if (world.screen === 'title') {
    if (edges.action) {
      startMission(world.selected);
    } else if (world.pickMission >= 0) {
      const pick = world.pickMission;
      world.pickMission = -1;
      startMission(pick);
    }
    // Arrow keys move the mission highlight on the title screen.
    if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) {
      world.selected = Math.min(MISSIONS.length - 1, world.selected + 1);
      input.keys.delete('ArrowDown');
      input.keys.delete('KeyS');
    }
    if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) {
      world.selected = Math.max(0, world.selected - 1);
      input.keys.delete('ArrowUp');
      input.keys.delete('KeyW');
    }
    updateCamera(camera, world.plane, dt);
    renderScene(ctx, world, world.time);
    drawTitle(ctx, world);
  } else if (world.screen === 'playing') {
    if (edges.pause) {
      world.screen = 'paused';
    } else {
      const flight = readFlightInput(input);
      const collectedBefore = world.mission.collected;
      const event = stepPlane(world.plane, flight, dt, world.mission.gust);
      stepMission(world.mission, world.plane, dt);
      if (event === 'landed') {
        const grade = world.mission.done ? 'perfect' : 'good';
        playLand(audio, grade);
      } else if (event && event.startsWith('crash')) {
        playCrash(audio);
      }
      if (world.mission.collected > collectedBefore) {
        // Collected a ring or a crate this frame: chime for it.
        if (world.mission.def.rings > 0) playRing(audio);
        else playCrate(audio);
      }
      if (edges.restart || world.retry) {
        world.retry = false;
        startMission(MISSIONS.indexOf(world.mission.def));
      }
      if (world.mission.done) world.screen = 'over';
      updateCamera(camera, world.plane, dt);
      setEngineSound(audio, world.plane.throttle, world.plane.speed, !world.plane.onGround);
    }
    renderScene(ctx, world, world.time);
    drawHud(ctx, world);
    if (world.screen === 'paused') drawPaused(ctx, world);
  } else if (world.screen === 'paused') {
    if (edges.pause || world.resume) {
      world.resume = false;
      world.screen = 'playing';
    }
    if (edges.restart) startMission(MISSIONS.indexOf(world.mission.def));
    renderScene(ctx, world, world.time);
    drawHud(ctx, world);
    drawPaused(ctx, world);
  } else if (world.screen === 'over') {
    if (edges.restart || world.retry) {
      world.retry = false;
      startMission(MISSIONS.indexOf(world.mission.def));
    } else if (world.toTitle) {
      world.toTitle = false;
      toTitle();
    }
    renderScene(ctx, world, world.time);
    drawHud(ctx, world);
    drawResult(ctx, world);
  }

  requestAnimationFrame(frame);
}

// A ?shot= parameter renders one scripted scene, once, for screenshots:
// no loop, no drift, the same pixels every time.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(world, shot);
  updateCamera(camera, world.plane, 1);
  renderScene(ctx, world, 1.2);
  if (world.screen === 'title') drawTitle(ctx, world);
  else drawHud(ctx, world);
  document.title = `SKY COURIER — shot ${shot}`;
} else {
  updateCamera(camera, world.plane, 1);
  requestAnimationFrame(frame);
}
