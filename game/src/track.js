// Ember Canyon GP — track.js: the canyon circuit itself.
// The centreline is a closed Catmull-Rom loop through canyon control points,
// sampled densely so the car, the rivals and the renderer all share one truth:
// an index along the loop, an (x, y) and a heading at that index.
import { CONFIG } from './config.js';

// Control points of the canyon loop (world = canvas coordinates, 1280x720).
const CONTROL_POINTS = [
  { x: 170, y: 150 },
  { x: 480, y: 105 },
  { x: 830, y: 118 },
  { x: 1090, y: 190 },
  { x: 1150, y: 380 },
  { x: 1010, y: 565 },
  { x: 700, y: 605 },
  { x: 420, y: 585 },
  { x: 180, y: 540 },
  { x: 105, y: 340 },
];

const SAMPLES_PER_SEGMENT = 48;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function buildTrack() {
  const n = CONTROL_POINTS.length;
  const points = [];
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      points.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
    }
  }
  // Cumulative arc length, so progress can be measured in pixels, not indices.
  const arc = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1];
    const b = points[i % points.length];
    arc.push(arc[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const totalLength = arc[points.length];
  // Heading at every sample, from the next sample.
  const headings = points.map((p, i) => {
    const q = points[(i + 1) % points.length];
    return Math.atan2(q.y - p.y, q.x - p.x);
  });
  // Boost pads sit on the two long straights; oil slicks guard the hairpins.
  // Fractions of the loop so they stay put for every seed.
  const boostPads = [0.16, 0.58].map((f) => ({ fraction: f, index: Math.floor(f * points.length), armed: true }));
  const oilSlicks = [0.30, 0.47, 0.72, 0.88].map((f, i) => ({
    fraction: f,
    index: Math.floor(f * points.length),
    lateral: i % 2 === 0 ? -22 : 22,
    active: true,
  }));
  return { points, arc, totalLength, headings, boostPads, oilSlicks, startIndex: 0 };
}

export function pointAt(track, index) {
  const i = ((Math.round(index) % track.points.length) + track.points.length) % track.points.length;
  return track.points[i];
}

export function headingAt(track, index) {
  const i = ((Math.round(index) % track.points.length) + track.points.length) % track.points.length;
  return track.headings[i];
}

export function arcLengthAt(track, index) {
  const i = ((Math.round(index) % track.points.length) + track.points.length) % track.points.length;
  return track.arc[i];
}

// Nearest centreline sample to (x, y), searched in a window around a hint so
// a car can never teleport its progress across the loop.
export function nearestIndex(track, x, y, hintIndex) {
  const count = track.points.length;
  const window = 60;
  let best = hintIndex;
  let bestDist = Infinity;
  for (let d = -window; d <= window; d++) {
    const i = ((Math.round(hintIndex) + d) % count + count) % count;
    const p = track.points[i];
    const dist = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return { index: best, distance: Math.sqrt(bestDist) };
}

// Signed forward step of the centreline index between two frames.
export function indexDelta(track, fromIndex, toIndex) {
  const count = track.points.length;
  let delta = toIndex - fromIndex;
  if (delta > count / 2) delta -= count;
  if (delta < -count / 2) delta += count;
  return delta;
}
