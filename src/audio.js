/* A small pentatonic score for plucked strings and a soft sustained bass.
   All voices route through independent music/effects envelopes. */
let context, musicBus, effectsBus, noise;
let scheduler = null, wind = null;
let active = true;
const ambience = [];
let mix = [{on:true, volume:.58}, {on:true, volume:.5}, {on:false, volume:.4}, {on:false, volume:.42}];
let nextWater = 0, nextFire = 0;
let musicOn = true,
  effectsOn = true,
  beat = 0,
  nextNote = 0;
const melody = [
  2,
  null,
  4,
  3,
  2,
  null,
  1,
  null,
  0,
  null,
  1,
  2,
  4,
  null,
  null,
  null,
  3,
  null,
  2,
  1,
  0,
  null,
  -1,
  null,
  0,
  1,
  2,
  null,
  1,
  null,
  null,
  null,
];
const scale = [261.626, 293.665, 329.628, 392, 440];

function tone(bus, hz, at, length, amplitude, type = 'sine', attack = 0.012, finishHz = hz) {
  const osc = context.createOscillator(),
    env = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, at);
  if (finishHz !== hz) osc.frequency.exponentialRampToValueAtTime(finishHz, at + length);
  env.gain.setValueAtTime(0.00001, at);
  env.gain.exponentialRampToValueAtTime(amplitude, at + attack);
  env.gain.exponentialRampToValueAtTime(0.00001, at + length);
  osc.connect(env);
  env.connect(bus);
  osc.start(at);
  osc.stop(at + length + 0.02);
  osc.onended = () => {
    osc.disconnect();
    env.disconnect();
  };
}
function rustle(at, len, hz, volume, type, bus = effectsBus) {
  const src = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    env = context.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = type;
  filter.frequency.value = hz;
  filter.Q.value = 0.68;
  env.gain.setValueAtTime(0.00001, at);
  env.gain.exponentialRampToValueAtTime(volume, at + Math.min(len * 0.2, 0.035));
  env.gain.exponentialRampToValueAtTime(0.00001, at + len);
  src.connect(filter);
  filter.connect(env);
  env.connect(bus);
  src.start(at);
  src.stop(at + len + 0.015);
  src.onended = () => {
    src.disconnect();
    filter.disconnect();
    env.disconnect();
  };
}
function tickMusic() {
  if (!musicOn || !mix[0].volume || document.hidden || context.state !== 'running') return;
  if (nextNote < context.currentTime) nextNote = context.currentTime + 0.08;
  while (nextNote < context.currentTime + 0.25) {
    const degree = melody[beat % melody.length];
    if (degree !== null) {
      const hz = degree === -1 ? 220 : scale[degree];
      tone(musicBus, hz, nextNote, 2.4, 0.13, 'sine', 0.05);
      tone(musicBus, hz * 2, nextNote, 1.04, 0.024, 'triangle', 0.032);
    }
    if (beat % 8 === 0) {
      const bass = [130.81, 110, 98, 146.83][Math.floor(beat / 8) % 4];
      tone(musicBus, bass, nextNote, 4.7, 0.07, 'sine', 0.54);
      tone(musicBus, bass * 1.5, nextNote + 0.37, 3.5, 0.036, 'sine', 0.64);
    }
    nextNote += 0.64;
    beat++;
  }
}
function adjust(bus, level) {
  if (!bus) return;
  bus.gain.cancelScheduledValues(context.currentTime);
  bus.gain.setTargetAtTime(level, context.currentTime, 0.05);
}
function environment() {
  if (document.hidden || context.state !== 'running') return;
  tickMusic();
  const t = context.currentTime + 0.02;
  if (mix[1].on && mix[1].volume > 0 && t >= nextWater) {
    const hz = 620 + Math.random() * 400;
    tone(ambience[0], hz, t, 0.23, 0.12, 'sine', 0.009, hz * 1.48);
    if (Math.random() < 0.43) tone(ambience[0], hz * .8, t + .15, .32, .065);
    nextWater = t + 0.8 + Math.random() * 2.1;
  }
  if (mix[3].on && mix[3].volume > 0 && t >= nextFire) {
    rustle(t, .018 + Math.random() * .055, 2000 + 2200 * Math.random(), .18, 'highpass', ambience[2]);
    if (Math.random() < .4) rustle(t + .09, .045, 1300, .09, 'bandpass', ambience[2]);
    nextFire = t + .25 + Math.random() * 1.7;
  }
}
function startWind() {
  const air = context.createBufferSource(), filter = context.createBiquadFilter();
  const drift = context.createOscillator(), depth = context.createGain();
  air.buffer = noise;
  air.loop = true;
  filter.type = 'bandpass';
  filter.frequency.value = 480;
  filter.Q.value = 0.57;
  drift.frequency.value = 0.065;
  depth.gain.value = 170;
  drift.connect(depth).connect(filter.frequency);
  air.connect(filter).connect(ambience[1]);
  air.start();
  drift.start();
  air.onended = () => {
    air.disconnect(); filter.disconnect(); drift.disconnect(); depth.disconnect();
  };
  return {air, drift};
}
function syncSources() {
  if (!context) return;
  const audibleWind = mix[2].on && mix[2].volume > 0;
  if (audibleWind && !wind) wind = startWind();
  if (!audibleWind && wind) {
    const end = context.currentTime + .15;
    wind.air.stop(end);
    wind.drift.stop(end);
    wind = null;
  }
  const needsTicks = active && !document.hidden && context.state === 'running' &&
    [0,1,3].some(i => mix[i].on && mix[i].volume > 0);
  if (needsTicks && scheduler === null) {
    environment();
    scheduler = setInterval(environment, 150);
  } else if (!needsTicks && scheduler !== null) {
    clearInterval(scheduler);
    scheduler = null;
  }
}
function visibility() {
  if (!context) return;
  syncSources();
  if (!active || document.hidden) context.suspend().catch(() => {});
  else
    context
      .resume()
      .then(tickMusic)
      .catch(() => {});
}
export function setAudioActive(value) {
  if (active === value) return;
  active = value;
  visibility();
}
/** Invoke inside the first tap/click; subsequent calls only resume a suspended graph. */
export function unlockAudio() {
  if (!active || document.hidden) return;
  if (!context) {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      context = new Audio();
    } catch {
      return;
    }
    musicBus = context.createGain();
    effectsBus = context.createGain();
    effectsBus.gain.value = effectsOn ? 0.48 : 0;
    musicBus.connect(context.destination);
    effectsBus.connect(context.destination);
    for (let i = 0; i < 3; i++) {
      const bus = context.createGain();
      bus.gain.value = 0;
      bus.connect(context.destination);
      ambience.push(bus);
    }
    musicBus.gain.value = 0;
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    setAudio(musicOn, effectsOn, mix);
    context.addEventListener('statechange', syncSources);
    document.addEventListener('visibilitychange', visibility);
  }
  if (context.state !== 'running')
    context
      .resume()
      .then(tickMusic)
      .catch(() => {});
  else tickMusic();
}
export function setAudio(bgm, sfx, tracks = mix) {
  mix = tracks;
  musicOn = Boolean(bgm);
  effectsOn = Boolean(sfx);
  adjust(musicBus, musicOn ? 0.48 * mix[0].volume : 0);
  adjust(effectsBus, effectsOn ? 0.48 : 0);
  ambience.forEach((bus, i) => adjust(bus, mix[i + 1].on ? mix[i + 1].volume * [.55, .19, .52][i] : 0));
  syncSources();
}
export function sound(name) {
  if (!active || !context || !effectsOn || document.hidden) return;
  const at = context.currentTime + 0.006;
  const note = (hz, offset, len, vol, type, attack, end) =>
    tone(effectsBus, hz, at + offset, len, vol, type, attack, end);
  switch (name) {
    case 'bell':
      for (const [d, vol] of [
        [0, 0.19],
        [0.145, 0.11],
      ]) {
        note(880, d, 1.05, vol);
        note(1318.5, d, 1.3, vol * 0.36);
        note(2217, d, 0.37, vol * 0.14);
      }
      break;
    case 'water':
      rustle(at, 0.55, 1500, 0.12, 'lowpass');
      note(710, 0, 0.12, 0.12, 'sine', 0.012, 260);
      note(400, 0.12, 0.16, 0.07, 'sine', 0.02, 795);
      break;
    case 'harvest':
      note(740, 0, 0.12, 0.18, 'triangle');
      note(1108, 0.06, 0.48, 0.14);
      note(1480, 0.11, 0.25, 0.055);
      break;
    case 'perfect':
      [659, 784, 988, 1319].forEach((hz,i) => note(hz,i*.075,.35,.12-i*.015,'triangle'));
      break;
    case 'quack':
      note(430,0,.105,.105,'triangle',.014,205);
      note(390,.14,.12,.08,'triangle',.015,185);
      break;
    case 'sizzle':
      rustle(at, 0.74, 2700, 0.19, 'bandpass');
      for (let j = 0; j < 4; j++) note(1000 + j * 140, j * 0.11, 0.025, 0.025, 'triangle', 0.003, 610);
      break;
    case 'heart':
      note(523, 0, 0.29, 0.12);
      note(659, 0.1, 0.36, 0.1);
      note(784, 0.2, 0.57, 0.07);
      break;
    case 'click':
      note(435, 0, 0.085, 0.19, 'sine', 0.004, 184);
      note(780, 0, 0.033, 0.055, 'triangle', 0.003);
      break;
  }
}
