// Every tuning number, colour and world definition for Starfall Salvage, in one
// place. The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the mission clock. Chart all five worlds and come home before it ends. */
export const MISSION_TIME = 180;

/** Fuel the ship launches with. Thrust burns it; salvaging a world tops it back up. */
export const FUEL_MAX = 100;
export const THRUST_BURN = 7;
export const SALVAGE_FUEL = 25;

/** How far a scan reaches, and how close and slow the ship must be to dock. */
export const SCAN_RANGE = 280;
export const DOCK_SPEED = 90;

/** The star's pull: acceleration = STAR_PULL / distance^2, capped at PULL_CAP. */
export const STAR_PULL = 1500000;
export const PULL_CAP = 220;

export const SHIP = {
  radius: 13,
  /** Degrees per second the ship can turn. */
  turnRate: 2.7,
  /** Acceleration while the main engine burns, in px/s^2. */
  thrust: 270,
  /** How much velocity the brake sheds each second. */
  brake: 200,
  /** Gentle drag, so a drifting ship slowly settles. */
  drag: 0.02,
};

/** Seconds a docked harvest takes before the world counts as charted. */
export const HARVEST_TIME = 1.5;

/** How many log lines the panel keeps on screen. */
export const LOG_LINES = 9;

/** The five worlds of the Kestrel Reach, in the order the log charts them. */
export const WORLD_KINDS = [
  {
    name: 'VELL', kind: 'ember', flavour: 'ember world, rivers of slow fire',
    resource: 'ferrite', yield: 40, radius: 34,
    body: '#c94f2e', land: '#e08a3c', accent: '#ffd27a',
  },
  {
    name: 'KESS', kind: 'frost', flavour: 'frost world, glaciers over black seas',
    resource: 'ice crystal', yield: 35, radius: 30,
    body: '#bcd8e8', land: '#7fa8c9', accent: '#ffffff',
  },
  {
    name: 'TARN', kind: 'rust', flavour: 'rust desert, dunes that sing in the wind',
    resource: 'ochre dust', yield: 30, radius: 32,
    body: '#b0713c', land: '#d9a05b', accent: '#f2d49b',
  },
  {
    name: 'IOLA', kind: 'ocean', flavour: 'ocean world, kelp forests under storm cloud',
    resource: 'kelp-oil', yield: 45, radius: 36,
    body: '#2e7f8a', land: '#57b8a2', accent: '#cfeee2',
  },
  {
    name: 'MIRE', kind: 'ringed', flavour: 'ringed giant, helium rains in its storms',
    resource: 'helium-3', yield: 50, radius: 40,
    body: '#8a6fb0', land: '#b79ad6', accent: '#e8d9ff',
  },
];

export const PALETTE = {
  backdrop: '#05070f',
  sky: '#0a0e22',
  nebulaA: '#1b2a5e',
  nebulaB: '#3a1b4d',
  starCore: '#fff3c4',
  starGlow: '#ffb347',
  station: '#9fd8e8',
  ship: '#e8f1f5',
  shipAccent: '#ff9d45',
  flame: '#ffb347',
  flameCore: '#fff3c4',
  panel: '#10182e',
  panelEdge: '#2a3a5e',
  text: '#eef1f5',
  muted: '#93a0bd',
  gold: '#f2c94c',
  fuelLow: '#e5534b',
  fuelOk: '#57c785',
  scanRing: '#6fe3ff',
  banner: '#ffd27a',
  logNew: '#a8e6a1',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best haul is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-salvage.best';
