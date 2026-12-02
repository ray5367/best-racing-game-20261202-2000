// Ember Canyon GP — rivals.js: the four AI rivals.
// Each rival follows the centreline at its own pace with a fixed lateral offset
// and a little wobble, so the field stays close all race instead of spreading
// out. They get faster every lap, and they drift wide on the hairpins.
import { CONFIG, DRIVERS } from './config.js';
import { headingAt, pointAt } from './track.js';
import { mulberry32, range } from './random.js';

export function createRivals(track, seed) {
  const rng = mulberry32(seed * 7919 + 13);
  const rivals = [];
  for (let i = 0; i < CONFIG.rivalCount; i++) {
    const driver = DRIVERS[i + 1];
    const lateral = i % 2 === 0 ? -24 : 24;
    rivals.push({
      driver,
      lateral,
      // Arc distance travelled since the grid (pixels); negative while the
      // car still sits behind the start line, so it lines up with the
      // player's totalProgress exactly.
      distance: -30 - i * 34,
      speed: 0,
      baseSpeed: CONFIG.rivalBaseSpeed[i],
      wobblePhase: rng() * Math.PI * 2,
      wobbleSpeed: range(rng, 0.5, 1.1),
      x: 0,
      y: 0,
      angle: 0,
      trackIndex: 0,
      lap: 1,
      finished: false,
      finishTime: 0,
      drift: false,
    });
  }
  return rivals;
}

export function placeRivalsOnGrid(rivals, track) {
  rivals.forEach((rival, i) => {
    const slot = i + 1;
    const idx = track.points.length - 14 - slot * 10;
    const p = pointAt(track, idx);
    const heading = headingAt(track, idx);
    const lateral = slot % 2 === 0 ? -24 : 24;
    const nx = Math.cos(heading + Math.PI / 2);
    const ny = Math.sin(heading + Math.PI / 2);
    rival.x = p.x + nx * lateral;
    rival.y = p.y + ny * lateral;
    rival.angle = heading;
    rival.trackIndex = idx;
    rival.distance = -30 - slot * 34;
  });
}

export function updateRivals(rivals, dt, track, raceTime, lap) {
  const count = track.points.length;
  for (const rival of rivals) {
    if (rival.finished) continue;
    // Target speed: base pace, faster every lap, eased on tight corners.
    const target = (rival.baseSpeed + (lap - 1) * CONFIG.rivalLapBonus) * (0.92 + 0.08 * Math.sin(raceTime * rival.wobbleSpeed + rival.wobblePhase));
    rival.speed += (target - rival.speed) * Math.min(1, dt * 1.4);
    rival.distance += rival.speed * dt;
    const lapFromDistance = Math.max(1, Math.floor(rival.distance / track.totalLength) + 1);
    if (lapFromDistance > rival.lap && lapFromDistance <= CONFIG.laps) rival.lap = lapFromDistance;
    if (rival.distance >= track.totalLength * CONFIG.laps) {
      rival.finished = true;
      rival.finishTime = raceTime;
    }
    // Position on the loop, with a wobbling lateral offset for a human feel.
    const loopDistance = ((rival.distance % track.totalLength) + track.totalLength) % track.totalLength;
    const indexFloat = (loopDistance / track.totalLength) * count;
    const index = Math.floor(indexFloat) % count;
    const p = pointAt(track, index);
    const heading = headingAt(track, index);
    const wobble = Math.sin(raceTime * rival.wobbleSpeed + rival.wobblePhase) * 10;
    const lateral = rival.lateral + wobble;
    const nx = Math.cos(heading + Math.PI / 2);
    const ny = Math.sin(heading + Math.PI / 2);
    rival.x = p.x + nx * lateral;
    rival.y = p.y + ny * lateral;
    rival.angle = heading;
    rival.trackIndex = index;
    rival.drift = Math.abs(Math.sin(raceTime * 0.7 + rival.wobblePhase)) > 0.92;
  }
}

// Race position from arc progress: the player against the four rivals.
export function racePosition(playerProgress, rivals) {
  let position = 1;
  for (const rival of rivals) {
    if (rival.distance > playerProgress) position += 1;
  }
  return position;
}

export function rivalProgress(rival) {
  return rival.distance;
}
