// The autopilot: a patient salvage pilot that flies the real rules, used by the
// screenshot scenes and by the headless playtest sims. It steers for the nearest
// uncharted world, scans it in range, slows to dock, salvages, then flies home.
// It never touches the world's state — it only returns a control tick.

import { SCAN_RANGE, SHIP } from './config.js';
import { angleDiff, speedOf } from './ship.js';
import { emptyControl } from './world.js';

/**
 * Fly one tick toward `target` ({x, y, radius}) and stop gently at its edge.
 * Velocity steering: aim for a speed that shrinks as the target nears, and burn
 * only to close the gap between the velocity we have and the velocity we want —
 * so an overshoot brakes itself instead of circling the target and wasting fuel.
 */
function approach(ship, target, arriveRadius) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const control = { thrust: false, rotate: 0, brake: false };
  const maxSpeed = Math.min(170, 50 + Math.max(0, dist - arriveRadius) * 0.5);
  const wantVx = (dx / (dist || 1)) * maxSpeed;
  const wantVy = (dy / (dist || 1)) * maxSpeed;
  const errX = wantVx - ship.vx;
  const errY = wantVy - ship.vy;
  const err = Math.hypot(errX, errY);
  if (err < 8) return control;
  const wantAngle = Math.atan2(errY, errX);
  const diff = angleDiff(ship.angle, wantAngle);
  if (Math.abs(diff) > 0.08) control.rotate = Math.sign(diff);
  if (Math.abs(diff) < 0.5) control.thrust = true;
  return control;
}

/** One control tick for the whole mission, from the world's current state. */
export function autopilot(state) {
  const control = emptyControl();
  if (state.status !== 'playing') return control;
  const ship = state.ship;

  // Riding a harvest: hold still and let the crew work.
  if (state.docked) return control;

  const worlds = state.system.worlds;
  let target = null;
  let targetRadius = 0;
  if (state.chartedCount === worlds.length) {
    target = state.system.station;
    targetRadius = target.radius + SHIP.radius + 8;
  } else {
    // Nearest world still needing work: unscanned first, then scanned-but-unsalvaged.
    let bestDist = Infinity;
    for (const world of worlds) {
      if (world.charted) continue;
      const d = Math.hypot(world.x - ship.x, world.y - ship.y) - (world.scanned ? 0 : 120);
      if (d < bestDist) {
        bestDist = d;
        target = world;
        targetRadius = world.radius + SHIP.radius + 8;
      }
    }
  }
  if (!target) return control;

  const fly = approach(ship, target, targetRadius);
  control.thrust = fly.thrust;
  control.rotate = fly.rotate;
  control.brake = fly.brake;

  // Scan the target the moment it is in range.
  if (target.scanned === false && Math.hypot(target.x - ship.x, target.y - ship.y) <= SCAN_RANGE - 20) {
    control.scan = true;
  }
  return control;
}

/** A reckless pilot for the loss sim: full thrust, turning in a slow circle, never
 * scanning or docking — it burns the tank dry on purpose. */
export function wastefulPilot(state) {
  const control = emptyControl();
  if (state.status !== 'playing') return control;
  control.thrust = true;
  control.rotate = 1;
  return control;
}
