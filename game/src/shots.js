// The screenshot scenes behind ?shot=start|play|discovery|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by the same
// autopilot a player could imitate, so the frame is what a real game looks like
// and the same seed always gives the same frame.

import { STEP } from './config.js';
import { autopilot } from './autopilot.js';
import { emptyControl, EVENT_CHARTED, EVENT_SCAN, EVENT_WIN, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_LIMIT_SECONDS = 240;
const END_LIMIT_SECONDS = 600;

/** Run the autopilot until `stop` says the scene is ready, or the limit runs out. */
function runUntil(state, limitSeconds, stop) {
  for (let index = 0; index < limitSeconds / STEP; index += 1) {
    const events = stepWorld(state, STEP, autopilot(state));
    if (stop(events, state)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, discovery or end; any other name is
 * start) and return the screen to draw over it and the best haul to show.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'discovery' && name !== 'end') {
    // The title idles: the ship waits at the station, the sky twinkles, the clock holds.
    for (let index = 0; index < START_SECONDS / STEP; index += 1) stepWorld(world, STEP, emptyControl(), true);
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'play') {
    // Fly until the first scan answers, then a breath more so the pulse is visible.
    runUntil(world, PLAY_LIMIT_SECONDS, (events) => (events & EVENT_SCAN) !== 0);
    for (let index = 0; index < 0.5 / STEP; index += 1) stepWorld(world, STEP, autopilot(world));
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'discovery') {
    // Fly until the first world is charted, then hold the frame while the banner
    // is still up and the log carries the CHARTED line.
    runUntil(world, PLAY_LIMIT_SECONDS, (events) => (events & EVENT_CHARTED) !== 0);
    if (world.banner) world.banner.remaining = 2.4;
    return { screen: SCREEN_PLAY, best: 0 };
  }

  // end: fly the whole mission home, and show the completed run.
  runUntil(world, END_LIMIT_SECONDS, (events) => (events & EVENT_WIN) !== 0);
  return { screen: SCREEN_OVER, best: world.resources };
}
