// The star system and its rules, with no drawing and no input in it: a seeded system
// is grown once, then step() advances it one fixed tick from a control object.
// The mission: scan all five worlds, dock to salvage each one, and come home to the
// station before the fuel or the clock runs out.

import {
  FIELD, MISSION_TIME, FUEL_MAX, SALVAGE_FUEL, SCAN_RANGE, DOCK_SPEED, HARVEST_TIME,
  LOG_LINES, WORLD_KINDS, SHIP,
} from './config.js';
import { applyBrake, applyGravity, applyThrust, integrate, speedOf } from './ship.js';

export const EVENT_SCAN = 1;
export const EVENT_CHARTED = 2;
export const EVENT_WIN = 4;
export const EVENT_LOSE = 8;

/** A control tick: which keys are held, one-shot presses, and the last mouse click. */
export function emptyControl() {
  return { thrust: false, rotate: 0, brake: false, scan: false, click: null };
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Grow one star system from the random source: a star, a home station, five worlds
 * placed on seeded bearings so no two overlap and none hides under the log panel. */
export function createSystem(random) {
  const star = { x: 660 + (random() - 0.5) * 60, y: 350 + (random() - 0.5) * 60, radius: 46 };
  const station = { x: 118, y: 360, radius: 26 };
  const worlds = [];
  const bearings = [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2 + random() * 0.7);
  for (let i = 0; i < WORLD_KINDS.length; i += 1) {
    const kind = WORLD_KINDS[i];
    const reach = 210 + random() * 170;
    let x = star.x + Math.cos(bearings[i]) * reach;
    let y = star.y + Math.sin(bearings[i]) * reach;
    // Keep every world on the map and clear of the station and the log panel.
    x = Math.max(70, Math.min(880, x));
    y = Math.max(110, Math.min(660, y));
    const dx = x - station.x;
    const dy = y - station.y;
    if (Math.hypot(dx, dy) < 150) { x = station.x + 170; y = Math.max(110, Math.min(660, y)); }
    worlds.push({
      ...kind,
      x, y,
      scanned: false,
      harvested: false,
      charted: false,
      // Seeded surface marks, so each world keeps its own face.
      marks: Array.from({ length: 7 }, () => ({
        a: random() * Math.PI * 2,
        r: random() * 0.55 + 0.15,
        s: random() * 0.16 + 0.06,
      })),
    });
  }
  // A seeded starfield behind everything, two depths for a slow parallax feel.
  const stars = Array.from({ length: 170 }, () => ({
    x: random() * FIELD.width,
    y: random() * FIELD.height,
    r: random() * 1.4 + 0.4,
    twinkle: random() * Math.PI * 2,
    bright: random() * 0.5 + 0.5,
  }));
  return { star, station, worlds, stars };
}

export function createWorld(random) {
  const system = createSystem(random);
  const state = {
    system,
    ship: {
      x: system.station.x + 52, y: system.station.y,
      vx: 0, vy: 0, angle: 0, fuel: FUEL_MAX,
    },
    clock: MISSION_TIME,
    resources: 0,
    chartedCount: 0,
    status: 'playing',
    loseReason: '',
    log: [],
    banner: null,
    scanPulse: null,
    particles: [],
    time: 0,
    thrusting: false,
    docked: null,
    dockTimer: 0,
    harvestedWorld: null,
    scans: 0,
    best: 0,
  };
  logLine(state, 'Salvage run begun. Five worlds to chart, then home.');
  logLine(state, 'Thrust burns fuel. Docking a world salvages fuel back.');
  return state;
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > LOG_LINES) state.log.shift();
}

function spawnExhaust(state) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  state.particles.push({
    x: ship.x + Math.cos(back) * 14,
    y: ship.y + Math.sin(back) * 14,
    vx: Math.cos(back) * 90 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 90 + (Math.random() - 0.5) * 30,
    life: 0.45, maxLife: 0.45, size: 3.5, colour: '#ffb347',
  });
}

function spawnBurst(state, x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 130;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.9, maxLife: 0.9, size: 2 + Math.random() * 2.5, colour,
    });
  }
}

function setBanner(state, title, sub) {
  state.banner = { title, sub, remaining: 3.2, duration: 3.2 };
}

function nearestWorld(state, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const world of state.system.worlds) {
    const d = distance(x, y, world.x, world.y);
    if (d < bestDist) { bestDist = d; best = world; }
  }
  return best;
}

function doScan(state, world) {
  world.scanned = true;
  state.scans += 1;
  state.scanPulse = { x: world.x, y: world.y, radius: world.radius, age: 0, life: 1.4 };
  logLine(state, `SCAN: ${world.name} — ${world.flavour}; holds ${world.resource}.`);
  spawnBurst(state, world.x, world.y, '#6fe3ff', 14);
}

function finishHarvest(state, world) {
  world.harvested = true;
  world.charted = true;
  state.chartedCount += 1;
  state.resources += world.yield;
  state.ship.fuel = Math.min(FUEL_MAX, state.ship.fuel + SALVAGE_FUEL);
  state.harvestedWorld = world;
  setBanner(state, `CHARTED: ${world.name}`, `+${world.yield} ${world.resource} salvaged · fuel topped up`);
  logLine(state, `CHARTED ${world.name}: +${world.yield} ${world.resource}. (${state.chartedCount}/5)`);
  spawnBurst(state, world.x, world.y, world.accent, 34);
  return EVENT_CHARTED;
}

function lose(state, reason) {
  state.status = 'lost';
  state.loseReason = reason;
  logLine(state, reason === 'fuel' ? 'Fuel spent. The Kestrel drifts dark.' : 'Mission clock expired. The Reach keeps its secrets.');
  return EVENT_LOSE;
}

/**
 * Advance the world one fixed step. Returns event flags (EVENT_SCAN, EVENT_CHARTED,
 * EVENT_WIN, EVENT_LOSE). While docked the ship rides the world it is harvesting;
 * the scan key and a mouse click both scan the nearest world in range. In idle
 * mode (the title screen) only the visuals age — the clock and the rules wait.
 */
export function stepWorld(state, dt, control, idle = false) {
  const ship = state.ship;
  let events = 0;
  state.time += dt;

  // Particles and pulses age even after the mission ends, so the end frame stays alive.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  if (state.scanPulse) {
    state.scanPulse.age += dt;
    if (state.scanPulse.age >= state.scanPulse.life) state.scanPulse = null;
  }
  if (state.banner) {
    state.banner.remaining -= dt;
    if (state.banner.remaining <= 0) state.banner = null;
  }

  if (idle || state.status !== 'playing') return events;

  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    return lose(state, 'clock');
  }

  // A click on a world in scan range scans it; a click elsewhere is just a heading
  // nudge the pilot may use, handled by the caller, not by the world.
  if (control.click) {
    const clicked = nearestWorld(state, control.click.x, control.click.y, 60);
    if (clicked && !clicked.scanned && distance(ship.x, ship.y, clicked.x, clicked.y) <= SCAN_RANGE) {
      doScan(state, clicked);
      events |= EVENT_SCAN;
    }
  }
  if (control.scan) {
    const target = state.system.worlds.find((w) => !w.scanned && distance(ship.x, ship.y, w.x, w.y) <= SCAN_RANGE);
    if (target) {
      doScan(state, target);
      events |= EVENT_SCAN;
    }
  }

  if (state.docked) {
    // Riding the world while the salvage crew works.
    const world = state.docked;
    ship.x = world.x + Math.cos(ship.angle + Math.PI) * (world.radius + SHIP.radius + 4);
    ship.y = world.y + Math.sin(ship.angle + Math.PI) * (world.radius + SHIP.radius + 4);
    ship.vx = 0;
    ship.vy = 0;
    state.dockTimer -= dt;
    if (state.dockTimer <= 0) {
      state.docked = null;
      events |= finishHarvest(state, world);
      // Push clear of the world so the next leg starts clean.
      ship.vx = Math.cos(ship.angle) * 40;
      ship.vy = Math.sin(ship.angle) * 40;
    }
    return events;
  }

  // Fly.
  if (control.rotate !== 0) ship.angle += control.rotate * SHIP.turnRate * dt;
  state.thrusting = false;
  if (control.thrust && ship.fuel > 0) {
    applyThrust(ship, dt);
    state.thrusting = true;
    spawnExhaust(state);
    if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
  }
  if (control.brake) applyBrake(ship, dt);
  applyGravity(ship, state.system.star, dt);
  integrate(ship, dt);

  if (ship.fuel <= 0) {
    ship.fuel = 0;
    return lose(state, 'fuel');
  }

  // Docking: slow and close to a scanned world starts the harvest.
  const speed = speedOf(ship);
  for (const world of state.system.worlds) {
    if (!world.scanned || world.harvested) continue;
    if (distance(ship.x, ship.y, world.x, world.y) <= world.radius + SHIP.radius + 12 && speed <= DOCK_SPEED) {
      state.docked = world;
      state.dockTimer = HARVEST_TIME;
      logLine(state, `Docked at ${world.name}. Salvage crew aboard…`);
      break;
    }
  }

  // Home: slow and close to the station, with all five worlds charted, ends the run.
  if (state.chartedCount === WORLD_KINDS.length) {
    const station = state.system.station;
    if (distance(ship.x, ship.y, station.x, station.y) <= station.radius + SHIP.radius + 12 && speed <= DOCK_SPEED) {
      state.status = 'won';
      state.best = Math.max(state.best, state.resources);
      setBanner(state, 'MISSION COMPLETE', `${state.resources} salvage · ${state.scans} scans · ${Math.ceil(state.clock)}s to spare`);
      logLine(state, `HOME. All five worlds charted. ${state.resources} salvage aboard.`);
      spawnBurst(state, station.x, station.y, '#a8e6a1', 40);
      events |= EVENT_WIN;
    }
  }

  return events;
}

/** Reset the world for a fresh run on the same system (same seed, same map). */
export function resetWorld(state) {
  const station = state.system.station;
  for (const world of state.system.worlds) {
    world.scanned = false;
    world.harvested = false;
    world.charted = false;
  }
  state.ship = {
    x: station.x + 52, y: station.y,
    vx: 0, vy: 0, angle: 0, fuel: FUEL_MAX,
  };
  state.clock = MISSION_TIME;
  state.resources = 0;
  state.chartedCount = 0;
  state.status = 'playing';
  state.loseReason = '';
  state.log = [];
  state.banner = null;
  state.scanPulse = null;
  state.particles = [];
  state.time = 0;
  state.thrusting = false;
  state.docked = null;
  state.dockTimer = 0;
  state.harvestedWorld = null;
  state.scans = 0;
  logLine(state, 'Salvage run begun. Five worlds to chart, then home.');
  logLine(state, 'Thrust burns fuel. Docking a world salvages fuel back.');
}
