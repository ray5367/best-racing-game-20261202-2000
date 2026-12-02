// Ember Canyon GP — main.js: the race itself.
// Owns the state machine (title -> countdown -> play -> over), the game loop,
// particles, lap flashes, best time and the deterministic ?shot= states.
// A sunset desert-canyon circuit, 3 laps, 5 cars, boost pads and oil slicks.
import { CONFIG, formatTime } from './config.js';
import { buildTrack, headingAt } from './track.js';
import { createPlayerCar, placeOnGrid, updatePlayerCar } from './car.js';
import { createRivals, placeRivalsOnGrid, racePosition, updateRivals } from './rivals.js';
import { attachInput, createInput } from './input.js';
import { createAudio, ensureAudio, playBoostWhoosh, playCountdownBeep, playFinishJingle, playOilThud, setMuted, updateEngineSound } from './audio.js';
import { renderRace } from './render.js';
import { mulberry32, range } from './random.js';
import { autopilotInputFor, stepsForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;
const statusEl = document.getElementById('status');

function readParams() {
  const params = new URLSearchParams(window.location.search);
  return { shot: params.get('shot') || '', seed: Number(params.get('seed') || '1') || 1 };
}

function buildDecorations(seed) {
  const rng = mulberry32(seed * 31 + 7);
  const mesas = [];
  const mesaSpots = [
    { x: 640, y: 330, w: 560, h: 120 },
  ];
  // Mesas frame the circuit from outside the asphalt, never on it.
  const spots = [
    { x: 640, y: 40, w: 420, h: 46 },
    { x: 1220, y: 360, w: 60, h: 260 },
    { x: 60, y: 660, w: 500, h: 40 },
    { x: 1140, y: 660, w: 220, h: 40 },
  ];
  for (const spot of spots) {
    mesas.push({ ...spot, color: range(rng, 0, 1) > 0.5 ? '#8a4b2e' : '#6e3a22' });
  }
  void mesaSpots;
  const tufts = [];
  for (let i = 0; i < 90; i++) {
    tufts.push({ x: range(rng, 20, 1260), y: range(rng, 20, 700), r: range(rng, 2, 5) });
  }
  return { mesas, tufts };
}

function createRace(seed) {
  const track = buildTrack();
  const player = createPlayerCar(track);
  const rivals = createRivals(track, seed);
  placeOnGrid(player, track, 0);
  placeRivalsOnGrid(rivals, track);
  const decorations = buildDecorations(seed);
  const race = {
    track,
    player,
    rivals,
    state: 'title',
    countdown: CONFIG.countdownSeconds,
    raceTime: 0,
    position: 1,
    playerProgress: 0,
    particles: [],
    shake: 0,
    flashText: '',
    flashTime: 0,
    bestTime: Infinity,
    frozen: false,
    seed,
    mesas: decorations.mesas,
    tufts: decorations.tufts,
    onLap(lap) {
      race.flashText = lap >= CONFIG.laps ? 'FINAL LAP!' : `LAP ${lap}`;
      race.flashTime = 2;
      playBlipSafe(660, 0.25);
    },
    onFinish(finishTime) {
      race.state = 'over';
      if (finishTime < race.bestTime) race.bestTime = finishTime;
      playFinishJingle(audio);
      announce(`Race over. Final time ${formatTime(finishTime)}, position ${race.position} of 5.`);
    },
    onBoost() {
      race.shake = 7;
      playBoostWhoosh(audio);
      spawnBurst(race, race.player.x, race.player.y, '#22d3ee', 18);
    },
    onOil() {
      race.shake = 9;
      playOilThud(audio);
      spawnBurst(race, race.player.x, race.player.y, '#14100e', 14);
    },
  };
  return race;
}

const audio = createAudio();
let race = null;
const input = createInput();

function playBlipSafe(frequency, duration) {
  if (!audio.context) return;
  // A short UI blip without importing the blip helper twice.
  const context = audio.context;
  const osc = context.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.15, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start();
  osc.stop(context.currentTime + duration);
}

function spawnBurst(raceState, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 160;
    raceState.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.6,
      maxLife: 0.6,
      size: 3 + Math.random() * 4,
      color,
    });
  }
  if (raceState.particles.length > 400) raceState.particles.splice(0, raceState.particles.length - 400);
}

function spawnDust(raceState) {
  const player = raceState.player;
  if (!player.offTrack || Math.abs(player.speed) < 60) return;
  raceState.particles.push({
    x: player.x + (Math.random() - 0.5) * 20,
    y: player.y + (Math.random() - 0.5) * 20,
    vx: (Math.random() - 0.5) * 30,
    vy: (Math.random() - 0.5) * 30,
    life: 0.8,
    maxLife: 0.8,
    size: 5 + Math.random() * 5,
    color: '#d8b58a',
  });
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startCountdown() {
  ensureAudio(audio);
  race.state = 'countdown';
  race.countdown = CONFIG.countdownSeconds;
  race.raceTime = 0;
  announce('Get ready. Three, two, one, go.');
}

function resetRace() {
  const seed = race.seed;
  const best = race.bestTime;
  race = createRace(seed);
  race.bestTime = best;
  syncGameObject();
  startCountdown();
}

function backToTitle() {
  const seed = race.seed;
  const best = race.bestTime;
  race = createRace(seed);
  race.bestTime = best;
  syncGameObject();
}

// One fixed simulation step: physics, rivals, particles, timers.
function stepRace(dt, drivingInput) {
  if (race.state === 'countdown') {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    const after = Math.ceil(race.countdown);
    if (after !== before) playCountdownBeep(audio, after <= 0);
    if (race.countdown <= 0) {
      race.state = 'play';
      playCountdownBeep(audio, true);
      announce('Go! Race the canyon circuit, three laps.');
    }
  }
  if (race.state === 'play') {
    race.raceTime += dt;
    updatePlayerCar(race.player, drivingInput, dt, race.track, race);
    updateRivals(race.rivals, dt, race.track, race.raceTime, race.player.lap);
    race.playerProgress = playerProgressPx();
    race.position = racePosition(race.playerProgress, race.rivals);
    spawnDust(race);
  }
  if (race.state === 'over') {
    updateRivals(race.rivals, dt, race.track, race.raceTime, race.player.lap);
  }
  race.shake = Math.max(0, race.shake - dt * 22);
  race.flashTime = Math.max(0, race.flashTime - dt);
  for (const p of race.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  race.particles = race.particles.filter((p) => p.life > 0);
  updateEngineSound(audio, race.player.speed, race.player.drifting, race.state === 'play');
}

// Player progress in arc-length pixels, so it compares directly with the
// rivals' arc distance when the race position is computed.
function playerProgressPx() {
  return race.player.totalProgress * (race.track.totalLength / race.track.points.length);
}

function syncGameObject() {
  window.__game = {
    state: race.state,
    lap: race.player.lap,
    laps: CONFIG.laps,
    speed: Math.abs(race.player.speed),
    position: race.position,
    time: race.raceTime,
    score: race.player.finished ? race.player.finishTime : 0,
    best: race.bestTime,
    player: { x: race.player.x, y: race.player.y },
    angle: race.player.angle,
    targetAngle: headingAt(race.track, race.player.trackIndex + 14),
    rivals: race.rivals.length,
  };
}

// Deterministic screenshot states: simulate the real race, then freeze it
// so the frame the screenshot takes is stable.
function applyShot(shot, seed) {
  if (shot === 'start') {
    race.state = 'title';
    race.frozen = true;
    return;
  }
  if (shot === 'play' || shot === 'race') {
    race.state = 'play';
    const steps = stepsForShot(shot);
    for (let i = 0; i < steps; i++) {
      const auto = autopilotInputFor(race.player, race.track);
      race.raceTime += 1 / 60;
      updatePlayerCar(race.player, auto, 1 / 60, race.track, race);
      updateRivals(race.rivals, 1 / 60, race.track, race.raceTime, race.player.lap);
      race.playerProgress = playerProgressPx();
      race.position = racePosition(race.playerProgress, race.rivals);
      if (race.player.finished) break;
    }
    race.frozen = true;
    return;
  }
  if (shot === 'end') {
    race.state = 'play';
    // Drive the whole race on autopilot, then show the real end screen.
    for (let i = 0; i < 9000; i++) {
      const auto = autopilotInputFor(race.player, race.track);
      race.raceTime += 1 / 60;
      updatePlayerCar(race.player, auto, 1 / 60, race.track, race);
      updateRivals(race.rivals, 1 / 60, race.track, race.raceTime, race.player.lap);
      race.playerProgress = playerProgressPx();
      race.position = racePosition(race.playerProgress, race.rivals);
      if (race.player.finished) break;
    }
    if (!race.player.finished) {
      race.player.finished = true;
      race.player.finishTime = race.raceTime;
      race.player.lap = CONFIG.laps;
    }
    race.state = 'over';
    if (race.player.finishTime < race.bestTime) race.bestTime = race.player.finishTime;
    race.frozen = true;
  }
}

const params = readParams();
race = createRace(params.seed);
syncGameObject();

attachInput(input, canvas, {
  onConfirm() {
    ensureAudio(audio);
    if (race.state === 'title') startCountdown();
    else if (race.state === 'over') resetRace();
  },
  onRestart() {
    ensureAudio(audio);
    resetRace();
  },
  onMute() {
    ensureAudio(audio);
    setMuted(audio, !audio.muted);
    announce(audio.muted ? 'Sound muted.' : 'Sound on.');
  },
  onPause() {
    if (race.state === 'play') {
      race.state = 'paused';
      announce('Paused.');
    } else if (race.state === 'paused') {
      race.state = 'play';
      announce('Resumed.');
    }
  },
});

if (params.shot) applyShot(params.shot, params.seed);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!race.frozen && race.state !== 'paused') stepRace(dt, input);
  renderRace(ctx, race);
  syncGameObject();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
