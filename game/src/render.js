// Ember Canyon GP — render.js: everything the player sees, drawn on one
// 2D canvas. Sunset desert, the canyon loop with a checkered start line,
// boost pads and oil slicks, five distinct cars, skid marks, dust and speed
// lines, and a HUD that stays off the road: lap, speed, position, time.
import { CONFIG, DRIVERS, formatTime, kmh } from './config.js';
import { headingAt, pointAt } from './track.js';

export function drawCarShape(ctx, x, y, angle, color, dark, number, isPlayer) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 19, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: a wedge nose, wide tail, cockpit — one silhouette per colour.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(10, -9);
  ctx.lineTo(-14, -10);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-18, 6);
  ctx.lineTo(-14, 10);
  ctx.lineTo(10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-2, -6);
  ctx.lineTo(-10, -5);
  ctx.lineTo(-10, 5);
  ctx.lineTo(-2, 6);
  ctx.closePath();
  ctx.fill();
  // Windshield glint.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(8, -4);
  ctx.lineTo(2, -5);
  ctx.lineTo(0, 0);
  ctx.lineTo(2, 5);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();
  // Rear wing and number roundel.
  ctx.fillStyle = dark;
  ctx.fillRect(-19, -11, 4, 22);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-6, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), -6, 0.5);
  if (isPlayer) {
    // The player's car wears a white ring so it is findable in one glance.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCheckeredLine(ctx, track, index) {
  const p = pointAt(track, index);
  const heading = headingAt(track, index);
  const nx = Math.cos(heading + Math.PI / 2);
  const ny = Math.sin(heading + Math.PI / 2);
  const half = CONFIG.roadHalfWidth;
  const rows = 2;
  const cols = 8;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const along = (r - 0.5) * 7;
      const across = -half + (c + 0.5) * ((half * 2) / cols);
      const x = p.x + Math.cos(heading) * along + nx * across;
      const y = p.y + Math.sin(heading) * along + ny * across;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(heading);
      ctx.fillRect(-3.5, -6.5, 7, 13);
      ctx.restore();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(p.x + nx * (half + 26), p.y + ny * (half + 26));
  ctx.rotate(heading + Math.PI / 2);
  ctx.fillText('START / FINISH', 0, 0);
  ctx.restore();
}

function drawTrack(ctx, track, race) {
  const { points } = track;
  const half = CONFIG.roadHalfWidth;
  // Asphalt ribbon: stroke the centreline wide, then edge lines.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = CONFIG.colors.asphalt;
  ctx.lineWidth = half * 2;
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = CONFIG.colors.asphaltEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  // Centre dashes.
  ctx.strokeStyle = 'rgba(245,240,225,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 26]);
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  // Boost pads: glowing cyan chevrons on the straights.
  for (const pad of track.boostPads) {
    const p = pointAt(track, pad.index);
    const heading = headingAt(track, pad.index);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(heading);
    ctx.fillStyle = CONFIG.colors.boost;
    ctx.globalAlpha = 0.9;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(k * 12 - 6, -26);
      ctx.lineTo(k * 12 + 8, 0);
      ctx.lineTo(k * 12 - 6, 26);
      ctx.lineTo(k * 12 - 14, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  // Oil slicks: dark glossy blobs guarding the hairpins.
  for (const slick of track.oilSlicks) {
    if (!slick.active) continue;
    const p = pointAt(track, slick.index);
    const heading = headingAt(track, slick.index);
    const nx = Math.cos(heading + Math.PI / 2);
    const ny = Math.sin(heading + Math.PI / 2);
    const x = p.x + nx * slick.lateral;
    const y = p.y + ny * slick.lateral;
    ctx.fillStyle = CONFIG.colors.oil;
    ctx.beginPath();
    ctx.ellipse(x, y, 20, 13, heading, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,90,200,0.5)';
    ctx.beginPath();
    ctx.ellipse(x - 5, y - 3, 7, 4, heading, 0, Math.PI * 2);
    ctx.fill();
  }
  drawCheckeredLine(ctx, track, 0);
  // Skid marks laid down by the player's drifts.
  ctx.strokeStyle = 'rgba(20,16,14,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const mark of race.player.skidLeft) {
    ctx.globalAlpha = Math.max(0, mark.life);
    ctx.beginPath();
    ctx.moveTo(mark.x - 2, mark.y - 2);
    ctx.lineTo(mark.x + 2, mark.y + 2);
    ctx.stroke();
  }
  for (const mark of race.player.skidRight) {
    ctx.globalAlpha = Math.max(0, mark.life);
    ctx.beginPath();
    ctx.moveTo(mark.x - 2, mark.y - 2);
    ctx.lineTo(mark.x + 2, mark.y + 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawDesert(ctx, race) {
  const c = CONFIG.colors;
  // Sunset sky gradient baked into the sand: the whole frame is warm.
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#f7b267');
  sky.addColorStop(0.55, c.sand);
  sky.addColorStop(1, c.sandDark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // Canyon mesas ringing the circuit, drawn from the seeded decoration list.
  for (const mesa of race.mesas) {
    ctx.fillStyle = mesa.color;
    ctx.beginPath();
    ctx.moveTo(mesa.x - mesa.w / 2, mesa.y + mesa.h);
    ctx.lineTo(mesa.x - mesa.w / 2 + 12, mesa.y);
    ctx.lineTo(mesa.x + mesa.w / 2 - 12, mesa.y);
    ctx.lineTo(mesa.x + mesa.w / 2, mesa.y + mesa.h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,160,0.35)';
    ctx.fillRect(mesa.x - mesa.w / 2 + 12, mesa.y, mesa.w - 24, 8);
  }
  // Scrub tufts and pebbles for texture.
  ctx.fillStyle = 'rgba(90,60,20,0.5)';
  for (const tuft of race.tufts) {
    ctx.beginPath();
    ctx.arc(tuft.x, tuft.y, tuft.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSpeedLines(ctx, speed) {
  if (speed < 260) return;
  const alpha = Math.min(0.5, (speed - 260) / 500);
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const y = ((i * 97 + Math.floor(speed)) % 720);
    const x = (i * 211) % 1280;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 46, y);
    ctx.stroke();
  }
}

function drawHud(ctx, race) {
  const player = race.player;
  const c = CONFIG.colors;
  ctx.fillStyle = c.hudBg;
  ctx.beginPath();
  ctx.roundRect(16, 14, 1248, 64, 12);
  ctx.fill();
  ctx.fillStyle = c.hudText;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('EMBER CANYON GP', 36, 46);
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`LAP ${Math.min(player.lap, CONFIG.laps)}/${CONFIG.laps}`, 430, 46);
  ctx.fillStyle = c.accent;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${kmh(Math.abs(player.speed))} km/h`, 640, 46);
  ctx.fillStyle = c.hudText;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`POS P${race.position}/5`, 850, 46);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`TIME ${formatTime(race.raceTime)}`, 1005, 46);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`BEST ${formatTime(race.bestTime)}`, 1252, 46);
  // Position chips for all five drivers, so the field order reads instantly.
  const order = [...race.rivals]
    .map((r) => ({ name: r.driver.name, color: r.driver.color, progress: r.distance }))
    .concat([{ name: 'YOU', color: '#ff3b30', progress: race.playerProgress }])
    .sort((a, b) => b.progress - a.progress);
  ctx.textAlign = 'left';
  order.forEach((entry, i) => {
    const y = 100 + i * 26;
    ctx.fillStyle = 'rgba(12,10,18,0.6)';
    ctx.beginPath();
    ctx.roundRect(16, y, 132, 22, 6);
    ctx.fill();
    ctx.fillStyle = entry.color;
    ctx.fillRect(24, y + 5, 12, 12);
    ctx.fillStyle = '#fff7e6';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`P${i + 1}  ${entry.name}`, 42, y + 12);
  });
  // Lap flash message.
  if (race.flashText && race.flashTime > 0) {
    ctx.globalAlpha = Math.min(1, race.flashTime);
    ctx.fillStyle = '#ffb020';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(race.flashText, 640, 150);
    ctx.globalAlpha = 1;
  }
}

function drawCountdown(ctx, race) {
  if (race.state !== 'countdown') return;
  const n = Math.ceil(race.countdown);
  ctx.fillStyle = 'rgba(12,10,18,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#ffb020';
  ctx.font = 'bold 140px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(n > 0 ? String(n) : 'GO!', 640, 360);
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('WASD / arrows to drive — Space to drift', 640, 480);
}

function drawTitle(ctx, race) {
  ctx.fillStyle = 'rgba(20,10,8,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb020';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('EMBER CANYON GP', 640, 210);
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('3 laps · 5 cars · boost pads · oil slicks · sunset canyon circuit', 640, 280);
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Press ENTER or click to race', 640, 360);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '20px sans-serif';
  ctx.fillText('WASD / arrows drive · Space drift · R restart · M mute · P pause', 640, 420);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Best time ${formatTime(race.bestTime)}`, 640, 470);
}

function drawEndScreen(ctx, race) {
  ctx.fillStyle = 'rgba(12,10,18,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb020';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(race.position === 1 ? 'YOU WIN THE CANYON!' : `FINISH — P${race.position} OF 5`, 640, 220);
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`Final time ${formatTime(race.player.finishTime)}`, 640, 310);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`Laps ${CONFIG.laps}/${CONFIG.laps}  ·  Best ${formatTime(race.bestTime)}`, 640, 360);
  const order = [...race.rivals]
    .map((r) => ({ name: r.driver.name, time: r.finishTime || Infinity, lap: r.lap }))
    .concat([{ name: 'YOU', time: race.player.finishTime, lap: CONFIG.laps }])
    .sort((a, b) => a.time - b.time);
  order.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? '#ffd166' : '#fff7e6';
    ctx.font = 'bold 22px sans-serif';
    const result = Number.isFinite(entry.time) ? formatTime(entry.time) : `LAP ${entry.lap}/${CONFIG.laps} — STILL RACING`;
    ctx.fillText(`P${i + 1}  ${entry.name}   ${result}`, 640, 420 + i * 34);
  });
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press R to race again', 640, 640);
}

export function renderRace(ctx, race) {
  ctx.save();
  // Screen shake while boosting or spinning.
  if (race.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * race.shake, (Math.random() - 0.5) * race.shake);
  }
  drawDesert(ctx, race);
  drawTrack(ctx, race.track, race);
  drawParticles(ctx, race.particles);
  // Rivals first, player on top so the eye finds the hero car.
  for (const rival of race.rivals) {
    drawCarShape(ctx, rival.x, rival.y, rival.angle, rival.driver.color, rival.driver.dark, rival.driver.number, false);
  }
  drawCarShape(ctx, race.player.x, race.player.y, race.player.angle, DRIVERS[0].color, DRIVERS[0].dark, DRIVERS[0].number, true);
  drawSpeedLines(ctx, Math.abs(race.player.speed));
  ctx.restore();
  drawHud(ctx, race);
  if (race.state === 'title') drawTitle(ctx, race);
  if (race.state === 'countdown') drawCountdown(ctx, race);
  if (race.state === 'over') drawEndScreen(ctx, race);
  if (race.state === 'paused') {
    ctx.fillStyle = 'rgba(12,10,18,0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#fff7e6';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — press P to resume', 640, 360);
  }
}
