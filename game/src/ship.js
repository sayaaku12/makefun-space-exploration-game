// The ship's motion, kept apart from the rules: thrust, turning, braking, the star's
// gravity, and drifting on. Every helper works on a plain ship object
// { x, y, vx, vy, angle, fuel } and a step length in seconds.

import { FIELD, SHIP, STAR_PULL, PULL_CAP, THRUST_BURN } from './config.js';

/** Turn toward `targetAngle` by at most the turn rate this step; returns the new angle. */
export function turnToward(angle, targetAngle, dt) {
  let diff = targetAngle - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const step = SHIP.turnRate * dt;
  if (Math.abs(diff) <= step) return targetAngle;
  return angle + Math.sign(diff) * step;
}

/** Smallest signed difference between two angles, in (-PI, PI]. */
export function angleDiff(from, to) {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff <= -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** Burn the main engine: accelerate along the nose and spend fuel. Returns fuel used. */
export function applyThrust(ship, dt) {
  const burn = Math.min(ship.fuel, THRUST_BURN * dt);
  if (burn <= 0) return 0;
  ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
  ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
  ship.fuel -= burn;
  return burn;
}

/** Shed speed along the direction of travel, without spending fuel. */
export function applyBrake(ship, dt) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed <= 0.01) return;
  const shed = Math.min(speed, SHIP.brake * dt);
  ship.vx -= (ship.vx / speed) * shed;
  ship.vy -= (ship.vy / speed) * shed;
}

/** The star's gravity: a gentle pull that grows steeply close in, capped so a
 * slingshot never becomes a trap. */
export function applyGravity(ship, star, dt) {
  const dx = star.x - ship.x;
  const dy = star.y - ship.y;
  const distSq = dx * dx + dy * dy;
  const dist = Math.sqrt(distSq);
  if (dist <= star.radius + 6 || distSq === 0) return;
  const pull = Math.min(STAR_PULL / distSq, PULL_CAP);
  ship.vx += (dx / dist) * pull * dt;
  ship.vy += (dy / dist) * pull * dt;
}

/** Move the ship, bleed a little speed to drag, and bounce softly off the map's edge. */
export function integrate(ship, dt) {
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const r = SHIP.radius;
  if (ship.x < r) { ship.x = r; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > FIELD.width - r) { ship.x = FIELD.width - r; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < r) { ship.y = r; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > FIELD.height - r) { ship.y = FIELD.height - r; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
