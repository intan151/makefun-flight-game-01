// SKY COURIER — audio: every sound is synthesised with WebAudio, so the
// game ships no sound files and needs no network. Engine hum, ring chime,
// crate thump, landing thud and crash noise.

export function makeAudio() {
  return {
    ctx: null,
    engineOsc: null,
    engineGain: null,
    windGain: null,
    muted: false,
    started: false,
  };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audio.ctx = new Ctor();
  // Engine: two detuned saws through a low-pass filter, pitch follows throttle.
  audio.engineOsc = audio.ctx.createOscillator();
  audio.engineOsc.type = 'sawtooth';
  audio.engineOsc.frequency.value = 62;
  const engineOsc2 = audio.ctx.createOscillator();
  engineOsc2.type = 'sawtooth';
  engineOsc2.frequency.value = 93;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  audio.engineGain = audio.ctx.createGain();
  audio.engineGain.gain.value = 0;
  audio.engineOsc.connect(filter);
  engineOsc2.connect(filter);
  filter.connect(audio.engineGain);
  audio.engineGain.connect(audio.ctx.destination);
  audio.engineOsc.start();
  engineOsc2.start();
  audio.engineOsc2 = engineOsc2;
  // Wind: filtered noise whose level follows speed.
  const noiseLen = audio.ctx.sampleRate;
  const buffer = audio.ctx.createBuffer(1, noiseLen, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < noiseLen; i += 1) data[i] = Math.random() * 2 - 1;
  const noise = audio.ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const windFilter = audio.ctx.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 500;
  audio.windGain = audio.ctx.createGain();
  audio.windGain.gain.value = 0;
  noise.connect(windFilter);
  windFilter.connect(audio.windGain);
  audio.windGain.connect(audio.ctx.destination);
  noise.start();
  audio.started = true;
  return audio.ctx;
}

export function unlockAudio(audio) {
  const ctx = ensureContext(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function setEngineSound(audio, throttle, speed, flying) {
  if (!audio.ctx || audio.muted) return;
  const target = flying ? 0.02 + throttle * 0.05 : 0;
  audio.engineGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.1);
  audio.engineOsc.frequency.setTargetAtTime(52 + throttle * 70, audio.ctx.currentTime, 0.1);
  audio.engineOsc2.frequency.setTargetAtTime(78 + throttle * 105, audio.ctx.currentTime, 0.1);
  audio.windGain.gain.setTargetAtTime(Math.min(0.05, speed * 0.00045), audio.ctx.currentTime, 0.2);
}

function blip(audio, freq, dur, type, vol, when = 0) {
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime + when;
  const osc = audio.ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(audio.ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playRing(audio) {
  unlockAudio(audio);
  blip(audio, 880, 0.25, 'sine', 0.16);
  blip(audio, 1318, 0.35, 'sine', 0.14, 0.08);
}

export function playCrate(audio) {
  unlockAudio(audio);
  blip(audio, 392, 0.2, 'triangle', 0.18);
  blip(audio, 523, 0.3, 'triangle', 0.16, 0.07);
}

export function playLand(audio, grade) {
  unlockAudio(audio);
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(120, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.25);
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(0.3, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  osc.connect(gain);
  gain.connect(audio.ctx.destination);
  osc.start(t);
  osc.stop(t + 0.32);
  if (grade === 'perfect') {
    blip(audio, 1046, 0.3, 'sine', 0.12, 0.15);
    blip(audio, 1568, 0.4, 'sine', 0.1, 0.28);
  }
}

export function playCrash(audio) {
  unlockAudio(audio);
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const len = audio.ctx.sampleRate * 0.5;
  const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const noise = audio.ctx.createBufferSource();
  noise.buffer = buffer;
  const gain = audio.ctx.createGain();
  gain.gain.value = 0.4;
  noise.connect(gain);
  gain.connect(audio.ctx.destination);
  noise.start(t);
  blip(audio, 70, 0.5, 'sine', 0.25);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.ctx) {
    audio.engineGain.gain.value = 0;
    audio.windGain.gain.value = 0;
  }
  return audio.muted;
}
