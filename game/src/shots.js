// Ember Canyon GP — shots.js: deterministic screenshot states and the
// autopilot that drives the player car through them.
// ?shot=start shows the title over the full grid; ?shot=play a lap-1 race;
// ?shot=race a lap-2 drift battle; ?shot=end the finished race screen.
// Each state is built by actually simulating the race with the autopilot,
// so every screenshot is a real frame of the game's own code, not a mock.
import { CONFIG } from './config.js';
import { headingAt, pointAt } from './track.js';

export const SHOT_STEPS = {
  play: 260,
  race: 700,
};

function normaliseAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

// Steer the player car toward a point a little ahead on the centreline,
// brake for sharp corners, drift when the turn is tight at speed.
export function autopilotInputFor(player, track) {
  const lookAhead = pointAt(track, player.trackIndex + 14);
  const desired = Math.atan2(lookAhead.y - player.y, lookAhead.x - player.x);
  const diff = normaliseAngle(desired - player.angle);
  const aheadHeading = headingAt(track, player.trackIndex + 30);
  const corner = Math.abs(normaliseAngle(aheadHeading - player.angle));
  return {
    up: corner < 1.1 || Math.abs(player.speed) < 180,
    down: corner >= 1.1 && Math.abs(player.speed) > 240,
    left: diff < -0.06,
    right: diff > 0.06,
    drift: Math.abs(diff) > 0.45 && Math.abs(player.speed) > 200,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
  };
}

// How many fixed steps each shot simulates from the green light.
export function stepsForShot(shot) {
  if (shot === 'play') return SHOT_STEPS.play;
  if (shot === 'race') return SHOT_STEPS.race;
  return 0;
}
