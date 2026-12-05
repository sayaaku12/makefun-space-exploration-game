// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Canvas shapes and text: a starfield, a glowing star,
// five worlds that each read as a place, a ship with a visible engine flare, a
// scan pulse that answers, and a discovery banner that lands.

import { FIELD, FONT, HARVEST_TIME, PALETTE, SCAN_RANGE, SHIP } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const HUD_H = 56;
const LOG = { x: 968, y: 68, width: 292, line: 17 };
const FUEL = { x: 24, y: 20, width: 190, height: 16 };

function wrapText(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (context.measureText(next).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function drawStarfield(state) {
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebulae, fixed in the sky so the map reads the same every run.
    const nebula = (x, y, r, color) => {
      const g = context.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(10,14,34,0)');
      context.fillStyle = g;
      context.fillRect(x - r, y - r, r * 2, r * 2);
    };
    nebula(300, 180, 260, 'rgba(27,42,94,0.55)');
    nebula(950, 560, 300, 'rgba(58,27,77,0.5)');
    for (const s of state.system.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * 1.5 + s.twinkle);
      context.globalAlpha = s.bright * twinkle;
      circle(s.x, s.y, s.r, '#dfe8ff');
    }
    context.globalAlpha = 1;
  }

  function drawStar(star) {
    const glow = context.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.radius * 3.2);
    glow.addColorStop(0, 'rgba(255,179,71,0.55)');
    glow.addColorStop(1, 'rgba(255,179,71,0)');
    context.fillStyle = glow;
    context.fillRect(star.x - star.radius * 3.2, star.y - star.radius * 3.2, star.radius * 6.4, star.radius * 6.4);
    circle(star.x, star.y, star.radius, PALETTE.starCore);
    circle(star.x, star.y, star.radius * 0.72, '#ffd27a');
    text('SOLEN', star.x, star.y + star.radius + 20, 13, PALETTE.muted, 'center');
  }

  function drawWorld(world, state) {
    const { x, y, radius: r } = world;
    if (world.kind === 'ringed') {
      context.strokeStyle = 'rgba(231,217,255,0.75)';
      context.lineWidth = 5;
      context.beginPath();
      context.ellipse(x, y, r * 1.9, r * 0.42, -0.35, 0, Math.PI * 2);
      context.stroke();
    }
    circle(x, y, r, world.body);
    // Surface marks, clipped to the disc.
    context.save();
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.clip();
    if (world.kind === 'ringed') {
      for (let band = -2; band <= 2; band += 1) {
        context.fillStyle = band % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(40,20,60,0.18)';
        context.fillRect(x - r, y + band * r * 0.36 - r * 0.16, r * 2, r * 0.32);
      }
    } else {
      for (const m of world.marks) {
        const mx = x + Math.cos(m.a) * r * m.r;
        const my = y + Math.sin(m.a) * r * m.r;
        circle(mx, my, r * m.s, world.land);
      }
    }
    if (world.kind === 'ember') {
      context.strokeStyle = world.accent;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x - r * 0.2, y + r * 0.1, r * 0.55, 0.4, 2.4);
      context.stroke();
      context.beginPath();
      context.arc(x + r * 0.3, y - r * 0.35, r * 0.4, 2.6, 4.4);
      context.stroke();
    }
    if (world.kind === 'frost') {
      context.fillStyle = 'rgba(255,255,255,0.85)';
      context.beginPath();
      context.ellipse(x, y - r * 0.82, r * 0.55, r * 0.22, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(x, y + r * 0.84, r * 0.45, r * 0.18, 0, 0, Math.PI * 2);
      context.fill();
    }
    if (world.kind === 'ocean') {
      context.strokeStyle = 'rgba(255,255,255,0.35)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x, y - r * 0.2, r * 0.6, 3.4, 5.6);
      context.stroke();
      context.beginPath();
      context.arc(x, y + r * 0.3, r * 0.5, 0.6, 2.6);
      context.stroke();
    }
    context.restore();
    // Rim light from the star.
    context.strokeStyle = 'rgba(255,243,196,0.35)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.stroke();
    // Name, and a marker while it still needs charting.
    text(world.name, x, y - r - 10, 14, world.charted ? PALETTE.logNew : PALETTE.text, 'center');
    if (!world.charted) {
      const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
      context.globalAlpha = pulse;
      text(world.scanned ? '◇ SALVAGE HERE' : '◆ UNCHARTED', x, y + r + 20, 11, world.scanned ? PALETTE.gold : PALETTE.scanRing, 'center');
      context.globalAlpha = 1;
    }
  }

  function drawStation(station, state) {
    const { x, y, radius: r } = station;
    context.strokeStyle = PALETTE.station;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(x, y, r * 0.55, 0, Math.PI * 2);
    context.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + state.time * 0.15;
      context.beginPath();
      context.moveTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55);
      context.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      context.stroke();
    }
    const blink = Math.sin(state.time * 4) > 0;
    circle(x, y, 4, blink ? '#a8e6a1' : '#2a5a3a');
    text('HOME STATION', x, y + r + 20, 12, PALETTE.station, 'center');
  }

  function drawShip(state) {
    const ship = state.ship;
    // The scan's reach, faint, so the player learns when a scan will answer.
    context.strokeStyle = 'rgba(111,227,255,0.13)';
    context.setLineDash([4, 8]);
    context.lineWidth = 1;
    context.beginPath();
    context.arc(ship.x, ship.y, SCAN_RANGE, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);

    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.angle);
    if (state.thrusting && state.status === 'playing') {
      const flicker = 16 + Math.random() * 10;
      context.fillStyle = PALETTE.flame;
      context.beginPath();
      context.moveTo(-SHIP.radius * 0.7, 5);
      context.lineTo(-SHIP.radius - flicker, 0);
      context.lineTo(-SHIP.radius * 0.7, -5);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.flameCore;
      context.beginPath();
      context.moveTo(-SHIP.radius * 0.7, 3);
      context.lineTo(-SHIP.radius - flicker * 0.55, 0);
      context.lineTo(-SHIP.radius * 0.7, -3);
      context.closePath();
      context.fill();
    }
    // Hull: a dart the eye knows at a glance.
    context.fillStyle = PALETTE.ship;
    context.beginPath();
    context.moveTo(SHIP.radius + 4, 0);
    context.lineTo(-SHIP.radius * 0.8, SHIP.radius * 0.75);
    context.lineTo(-SHIP.radius * 0.35, 0);
    context.lineTo(-SHIP.radius * 0.8, -SHIP.radius * 0.75);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.shipAccent;
    context.beginPath();
    context.moveTo(SHIP.radius * 0.45, 0);
    context.lineTo(-SHIP.radius * 0.1, 4);
    context.lineTo(-SHIP.radius * 0.1, -4);
    context.closePath();
    context.fill();
    circle(2, 0, 3, '#0a0e22');
    context.restore();

    if (state.docked) {
      const pct = 1 - state.dockTimer / HARVEST_TIME;
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(ship.x, ship.y, 24, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      context.stroke();
      text('SALVAGING…', ship.x, ship.y - 34, 12, PALETTE.gold, 'center');
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      circle(p.x, p.y, p.size, p.colour);
    }
    context.globalAlpha = 1;
  }

  function drawScanPulse(state) {
    const pulse = state.scanPulse;
    if (!pulse) return;
    const progress = pulse.age / pulse.life;
    const radius = pulse.radius + progress * 190;
    context.globalAlpha = 1 - progress;
    context.strokeStyle = PALETTE.scanRing;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
  }

  function drawHud(state) {
    context.fillStyle = 'rgba(10,16,32,0.92)';
    context.fillRect(0, 0, FIELD.width, HUD_H);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, HUD_H, FIELD.width, 1);

    // Fuel gauge.
    text('FUEL', FUEL.x, FUEL.y + 2, 13, PALETTE.muted, 'left', 'top');
    const fuelFrac = state.ship.fuel / 100;
    context.fillStyle = '#1b2438';
    context.fillRect(FUEL.x + 52, FUEL.y, FUEL.width, FUEL.height);
    context.fillStyle = fuelFrac < 0.25 ? PALETTE.fuelLow : PALETTE.fuelOk;
    context.fillRect(FUEL.x + 52, FUEL.y, FUEL.width * fuelFrac, FUEL.height);
    text(String(Math.ceil(state.ship.fuel)), FUEL.x + 52 + FUEL.width + 10, FUEL.y + 1, 15, fuelFrac < 0.25 ? PALETTE.fuelLow : PALETTE.text, 'left', 'top');

    // Salvage.
    text(`◆ SALVAGE ${state.resources}`, 330, 20, 18, PALETTE.gold, 'left', 'top');
    // Worlds charted.
    text(`WORLDS ${state.chartedCount}/5`, 560, 20, 18, state.chartedCount === 5 ? PALETTE.logNew : PALETTE.text, 'left', 'top');
    // Mission clock.
    const clock = Math.max(0, Math.ceil(state.clock));
    const mm = String(Math.floor(clock / 60)).padStart(2, '0');
    const ss = String(clock % 60).padStart(2, '0');
    text(`T-${mm}:${ss}`, 780, 20, 18, clock < 60 ? PALETTE.fuelLow : PALETTE.text, 'left', 'top');
    text('KESTREL REACH', 1180, 20, 13, PALETTE.muted, 'right', 'top');
  }

  function drawLog(state) {
    context.fillStyle = 'rgba(16,24,46,0.88)';
    context.fillRect(LOG.x, LOG.y, LOG.width, 250);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(LOG.x, LOG.y, LOG.width, 250);
    text('DISCOVERY LOG', LOG.x + 12, LOG.y + 22, 13, PALETTE.gold, 'left', 'top');
    context.font = `13px ${FONT}`;
    let y = LOG.y + 44;
    const lines = [];
    for (const entry of state.log.slice(-6)) {
      lines.push(...wrapText(context, entry, LOG.width - 24));
    }
    const shown = lines.slice(-10);
    for (let i = 0; i < shown.length; i += 1) {
      const fresh = i === shown.length - 1 && state.log.length > 0;
      text(shown[i], LOG.x + 12, y, 13, fresh ? PALETTE.logNew : PALETTE.muted, 'left', 'top');
      y += LOG.line;
    }
  }

  function drawBanner(state) {
    const banner = state.banner;
    if (!banner) return;
    const progress = 1 - banner.remaining / banner.duration;
    const scaleIn = progress < 0.12 ? progress / 0.12 : 1;
    const alpha = banner.remaining < 0.6 ? banner.remaining / 0.6 : 1;
    context.save();
    context.globalAlpha = alpha;
    context.translate(FIELD.width / 2, 300);
    context.scale(scaleIn, scaleIn);
    // Expanding pulse ring behind the words.
    const ringR = 60 + progress * 260;
    context.globalAlpha = alpha * (1 - progress) * 0.8;
    context.strokeStyle = PALETTE.banner;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, ringR, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = alpha;
    context.fillStyle = 'rgba(5,7,15,0.72)';
    const w = 560;
    context.fillRect(-w / 2, -58, w, 116);
    context.strokeStyle = PALETTE.banner;
    context.lineWidth = 2;
    context.strokeRect(-w / 2, -58, w, 116);
    text(banner.title, 0, -8, 34, PALETTE.banner, 'center');
    text(banner.sub, 0, 30, 16, PALETTE.text, 'center');
    context.restore();
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 30;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(5,7,15,0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 118 + i * 30, 17, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 19, PALETTE.gold, 'center');
  }

  /** Paint one frame: the field, the HUD and log, then the screen's own panel. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawStarfield(state);
    drawStar(state.system.star);
    drawStation(state.system.station, state);
    for (const world of state.system.worlds) drawWorld(world, state);
    drawScanPulse(state);
    drawParticles(state);
    drawShip(state);
    drawBanner(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('STARFALL SALVAGE', [
        'Pilot the salvage ship Kestrel across a living star system.',
        'Scan five worlds, dock to salvage each one, then come home.',
        'Thrust burns fuel — slingshot around the star Solen to save it.',
        'Docking a world salvages fuel back. The clock gives you 3:00.',
        '',
        'W / ↑ thrust · A D / ← → turn · S / ↓ brake · E or click: scan',
      ], 'Press Space or click to launch', PALETTE.gold);
      return;
    }
    drawHud(state);
    drawLog(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The Reach will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      if (state.status === 'won') {
        drawPanel('MISSION COMPLETE', [
          `All five worlds charted. Salvage aboard: ${state.resources}.`,
          `Scans made: ${state.scans} · Time to spare: ${Math.max(0, Math.ceil(state.clock))}s.`,
          `Best haul: ${Math.max(best, state.resources)}.`,
        ], 'Press Space or click to fly again', PALETTE.logNew);
      } else {
        const reason = state.loseReason === 'fuel'
          ? 'Fuel spent — the Kestrel drifts dark among the stars.'
          : 'The mission clock ran out — the Reach keeps its secrets.';
        drawPanel('MISSION LOST', [
          reason,
          `Worlds charted: ${state.chartedCount}/5 · Salvage aboard: ${state.resources}.`,
        ], 'Press Space or click to try again', PALETTE.fuelLow);
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
