// Prism Breaker tuning: field, paddle, ball, brick wall and scoring.
// Every number the game runs on lives here so the balance is one read away.

export const FIELD = { width: 960, height: 540, hud: 48 };

export const STEP = 1 / 120; // fixed physics step, seconds
export const BEST_KEY = 'prism-breaker-best';

export const PADDLE = {
  width: 112,
  wideWidth: 176,
  height: 14,
  y: 502,
  speed: 640, // keyboard speed, px/s
  wideSeconds: 14,
};

export const BALL = {
  radius: 8,
  baseSpeed: 372,
  waveSpeedUp: 26, // added per wave
  brickSpeedUp: 1.6, // added per brick broken
  maxSpeed: 640,
  minVertical: 0.28, // |vy| fraction of speed, so the ball never loops flat
};

export const WALL = {
  cols: 10,
  brickWidth: 84,
  brickHeight: 24,
  gap: 6,
  top: 86,
};
WALL.offsetX = (FIELD.width - (WALL.cols * WALL.brickWidth + (WALL.cols - 1) * WALL.gap)) / 2;

export const SCORE = {
  brick: 50,
  hardBrick: 90,
  powerCatch: 25,
  waveClear: 250,
};

export const LIVES_START = 3;

// Row colours, top row first; a wave cycles the palette so later waves look new.
export const PALETTES = [
  ['#ff4d6d', '#ff8c42', '#ffd23f', '#3fd68f', '#38b6ff', '#b388ff'],
  ['#38b6ff', '#3fd68f', '#ffd23f', '#ff8c42', '#ff4d6d', '#f778ba'],
  ['#b388ff', '#f778ba', '#ff4d6d', '#ffd23f', '#3fd68f', '#38b6ff'],
];

export const POWER_KINDS = ['wide', 'multi', 'slow'];
export const POWER_STYLE = {
  wide: { color: '#3fd68f', letter: 'W', label: 'WIDE PADDLE' },
  multi: { color: '#ffd23f', letter: 'M', label: 'TRIPLE BALL' },
  slow: { color: '#38b6ff', letter: 'S', label: 'SLOW TIME' },
};
export const POWER_FALL_SPEED = 150;
export const SLOW_SECONDS = 8;
export const SLOW_FACTOR = 0.62;
