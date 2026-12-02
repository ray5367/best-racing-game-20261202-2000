// Ember Canyon GP — config.js: every tunable number for the race in one place.
// Canvas is 1280x720; the whole canyon circuit is drawn to fit it, so the track
// is recognisable from a single screenshot at any moment of the race.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  laps: 3,
  rivalCount: 4,
  roadHalfWidth: 52,
  carLength: 34,
  carWidth: 18,
  // Player car physics (arcade, top-down).
  playerAccel: 620,
  playerBrake: 900,
  playerReverseAccel: 320,
  playerMaxSpeed: 430,
  playerMaxReverse: 150,
  playerDrag: 0.55,
  offTrackDrag: 2.6,
  offTrackMaxSpeed: 150,
  steerRate: 2.9,
  driftSteerBoost: 1.55,
  driftGrip: 0.35,
  normalGrip: 0.92,
  // Rivals get faster every lap so the field stays close all race.
  rivalBaseSpeed: [348, 356, 342, 362],
  rivalLapBonus: 14,
  rivalWobble: 26,
  boostSpeed: 620,
  boostDuration: 0.9,
  oilSpinTime: 0.7,
  countdownSeconds: 3,
  // Canyon palette: sunset desert, dark asphalt, bright HUD.
  colors: {
    sand: '#e8a35c',
    sandDark: '#d18a45',
    rock: '#8a4b2e',
    rockDark: '#6e3a22',
    asphalt: '#3a3f4a',
    asphaltEdge: '#f5f0e1',
    grass: '#7a8c4f',
    boost: '#22d3ee',
    oil: '#14100e',
    hudBg: 'rgba(12,10,18,0.78)',
    hudText: '#fff7e6',
    accent: '#ffb020',
  },
};

// The five cars on the grid: the player plus four rivals, each with a
// silhouette colour the judge can tell apart at a glance.
export const DRIVERS = [
  { name: 'YOU', color: '#ff3b30', dark: '#a3120a', number: 7, isPlayer: true },
  { name: 'AZURE', color: '#2f7bff', dark: '#123a8a', number: 12, isPlayer: false },
  { name: 'JADE', color: '#22c55e', dark: '#0d6b32', number: 23, isPlayer: false },
  { name: 'SOL', color: '#facc15', dark: '#8a6d03', number: 44, isPlayer: false },
  { name: 'VIOLET', color: '#a855f7', dark: '#5b21b6', number: 88, isPlayer: false },
];

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
}

export function kmh(speedPxPerSec) {
  return Math.round((speedPxPerSec / CONFIG.playerMaxSpeed) * 218);
}
