// Ember Canyon GP — car.js: the player's car — arcade physics, drifting,
// boost pads, oil spins, off-track slowdown and lap counting.
import { CONFIG } from './config.js';
import { headingAt, indexDelta, nearestIndex, pointAt } from './track.js';

export function createPlayerCar(track) {
  const start = pointAt(track, 0);
  const heading = headingAt(track, 0);
  return {
    x: start.x,
    y: start.y - 0,
    angle: heading,
    speed: 0,
    trackIndex: 0,
    totalProgress: 0,
    lap: 1,
    laps: CONFIG.laps,
    offTrack: false,
    drifting: false,
    boostTime: 0,
    spinTime: 0,
    skidLeft: [],
    skidRight: [],
    lastBoostPad: -1,
    lastOil: -1,
    finished: false,
    finishTime: 0,
  };
}

// Place the car on the start grid, staggered behind the line like a real grid.
export function placeOnGrid(car, track, slot) {
  const idx = track.points.length - 14 - slot * 10;
  const p = pointAt(track, idx);
  const heading = headingAt(track, idx);
  const lateral = slot % 2 === 0 ? -24 : 24;
  const nx = Math.cos(heading + Math.PI / 2);
  const ny = Math.sin(heading + Math.PI / 2);
  car.x = p.x + nx * lateral;
  car.y = p.y + ny * lateral;
  car.angle = heading;
  car.trackIndex = idx;
  car.speed = 0;
}

export function updatePlayerCar(car, input, dt, track, state) {
  const cfg = CONFIG;
  // Steering follows speed: no turn at a standstill, full turn at speed.
  const steerInput = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const speedFactor = Math.min(1, Math.abs(car.speed) / 120);
  car.drifting = Boolean(input.drift && Math.abs(car.speed) > 120 && steerInput !== 0);
  const steer = steerInput * cfg.steerRate * speedFactor * (car.drifting ? cfg.driftSteerBoost : 1);
  car.angle += steer * dt * (car.speed >= 0 ? 1 : -1);

  // Throttle / brake / reverse.
  if (car.spinTime > 0) {
    car.spinTime -= dt;
  } else if (input.up) {
    car.speed += cfg.playerAccel * dt;
  } else if (input.down) {
    car.speed -= car.speed > 20 ? cfg.playerBrake * dt : cfg.playerReverseAccel * dt;
  }
  if (car.boostTime > 0) {
    car.boostTime -= dt;
    car.speed = Math.min(cfg.boostSpeed, car.speed + 500 * dt);
  }

  // Drag, then the off-track penalty: sand and rock bleed speed hard.
  const near = nearestIndex(track, car.x, car.y, car.trackIndex);
  car.offTrack = near.distance > cfg.roadHalfWidth + 6;
  const drag = car.offTrack ? cfg.offTrackDrag : cfg.driftGrip === 0 ? 0 : cfg.playerDrag;
  car.speed -= car.speed * drag * dt;
  const maxSpeed = car.offTrack ? cfg.offTrackMaxSpeed : cfg.playerMaxSpeed;
  if (car.speed > maxSpeed && car.boostTime <= 0) car.speed = maxSpeed;
  if (car.speed < -cfg.playerMaxReverse) car.speed = -cfg.playerMaxReverse;
  if (!input.up && !input.down && Math.abs(car.speed) < 8) car.speed = 0;

  // Move, with drift sliding the car sideways instead of gripping the road.
  const grip = car.drifting ? cfg.driftGrip : cfg.normalGrip;
  const vx = Math.cos(car.angle) * car.speed;
  const vy = Math.sin(car.angle) * car.speed;
  car.x += vx * dt * (0.35 + 0.65 * grip) + (car.drifting ? Math.cos(car.angle + Math.PI / 2) * car.speed * 0.22 * dt * steerInput : 0);
  car.y += vy * dt * (0.35 + 0.65 * grip) + (car.drifting ? Math.sin(car.angle + Math.PI / 2) * car.speed * 0.22 * dt * steerInput : 0);

  // Skid marks while drifting or braking hard at speed.
  if ((car.drifting || (input.down && Math.abs(car.speed) > 200)) && Math.abs(car.speed) > 100) {
    const px = Math.cos(car.angle + Math.PI / 2);
    const py = Math.sin(car.angle + Math.PI / 2);
    car.skidLeft.push({ x: car.x + px * 9, y: car.y + py * 9, life: 1 });
    car.skidRight.push({ x: car.x - px * 9, y: car.y - py * 9, life: 1 });
    if (car.skidLeft.length > 240) car.skidLeft.shift();
    if (car.skidRight.length > 240) car.skidRight.shift();
  }
  for (const mark of car.skidLeft) mark.life -= dt * 0.25;
  for (const mark of car.skidRight) mark.life -= dt * 0.25;
  car.skidLeft = car.skidLeft.filter((m) => m.life > 0);
  car.skidRight = car.skidRight.filter((m) => m.life > 0);

  // Track progress: forward motion along the centreline, lap on the line.
  const now = nearestIndex(track, car.x, car.y, car.trackIndex);
  const delta = indexDelta(track, car.trackIndex, now.index);
  car.trackIndex = now.index;
  if (delta > 0) car.totalProgress += delta;
  else if (delta < -3) car.totalProgress += delta; // reversing over the line costs progress
  const lapFromProgress = Math.floor(car.totalProgress / track.points.length) + 1;
  if (lapFromProgress > car.lap && lapFromProgress <= cfg.laps) {
    car.lap = lapFromProgress;
    state.onLap(car.lap);
  }
  if (car.totalProgress >= track.points.length * cfg.laps && !car.finished) {
    car.finished = true;
    car.finishTime = state.raceTime;
    state.onFinish(car.finishTime);
  }

  // Boost pads: crossing one fires a burst of speed and particles.
  for (let i = 0; i < track.boostPads.length; i++) {
    const pad = track.boostPads[i];
    const d = Math.abs(indexDelta(track, car.trackIndex, pad.index));
    if (d < 6 && car.lastBoostPad !== i) {
      car.lastBoostPad = i;
      car.boostTime = cfg.boostDuration;
      state.onBoost(pad);
    }
    if (d > 20) car.lastBoostPad = -1;
  }
  // Oil slicks: one touch spins the car out for a moment.
  for (let i = 0; i < track.oilSlicks.length; i++) {
    const slick = track.oilSlicks[i];
    if (!slick.active) continue;
    const p = pointAt(track, slick.index);
    const nx = Math.cos(headingAt(track, slick.index) + Math.PI / 2);
    const ny = Math.sin(headingAt(track, slick.index) + Math.PI / 2);
    const ox = p.x + nx * slick.lateral;
    const oy = p.y + ny * slick.lateral;
    if (Math.hypot(car.x - ox, car.y - oy) < 26 && car.spinTime <= 0) {
      car.lastOil = i;
      car.spinTime = cfg.oilSpinTime;
      car.speed *= 0.45;
      state.onOil(slick);
    }
  }
}
