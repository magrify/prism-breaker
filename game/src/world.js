// The Prism Breaker world: paddle, balls, the prism wall, falling power
// cores and the score. Pure state and fixed-step physics, no drawing and no
// DOM, so the screenshot scenes can run the same rules headlessly.
//
// step(dt, move) advances one fixed step. `move` is {dir, targetX}: the
// keyboard direction and an optional pointer x the paddle steers toward.
// The return value is a bitmask of EVENT_* flags for sound and announcements.

import { BALL, FIELD, LIVES_START, PADDLE, PALETTES, POWER_FALL_SPEED, POWER_KINDS, SCORE, SLOW_FACTOR, SLOW_SECONDS, WALL } from './config.js';

export const EVENT_PADDLE = 1;
export const EVENT_WALL = 2;
export const EVENT_BRICK = 4;
export const EVENT_POWER = 8;
export const EVENT_LOSE = 16;
export const EVENT_WAVE = 32;
export const EVENT_OVER = 64;
export const EVENT_LAUNCH = 128;

const ROWS_BASE = 5;

export function createWorld(random) {
  const state = {
    score: 0,
    lives: LIVES_START,
    wave: 1,
    paddle: { x: FIELD.width / 2, width: PADDLE.width, wideLeft: 0 },
    balls: [],
    bricks: [],
    powers: [],
    sparks: [],
    slowLeft: 0,
    message: '',
    messageLeft: 0,
    over: false,
    cleared: false,
  };

  function rowsForWave(wave) {
    return Math.min(7, ROWS_BASE + Math.floor((wave - 1) / 2));
  }

  function buildWall(wave) {
    const rows = rowsForWave(wave);
    const palette = PALETTES[(wave - 1) % PALETTES.length];
    const bricks = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < WALL.cols; c++) {
        // Later waves punch a few gaps and armour some bricks with a second hit.
        if (wave >= 3 && random() < 0.06) continue;
        const hard = wave >= 2 && (r === 0 || random() < 0.14);
        bricks.push({
          x: WALL.offsetX + c * (WALL.brickWidth + WALL.gap),
          y: WALL.top + r * (WALL.brickHeight + WALL.gap),
          w: WALL.brickWidth,
          h: WALL.brickHeight,
          hp: hard ? 2 : 1,
          maxHp: hard ? 2 : 1,
          color: palette[r % palette.length],
          alive: true,
        });
      }
    }
    return bricks;
  }

  function ballSpeed() {
    const broken = state.bricks.filter((b) => !b.alive).length;
    const raw = BALL.baseSpeed + (state.wave - 1) * BALL.waveSpeedUp + broken * BALL.brickSpeedUp;
    return Math.min(BALL.maxSpeed, raw);
  }

  function serveBall(angle = -Math.PI / 3.4) {
    const speed = ballSpeed();
    return {
      x: state.paddle.x,
      y: PADDLE.y - BALL.radius - 1,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      stuck: true,
    };
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES_START;
    state.wave = 1;
    state.paddle.x = FIELD.width / 2;
    state.paddle.width = PADDLE.width;
    state.paddle.wideLeft = 0;
    state.bricks = buildWall(1);
    state.balls = [serveBall()];
    state.powers = [];
    state.sparks = [];
    state.slowLeft = 0;
    state.message = '';
    state.messageLeft = 0;
    state.over = false;
    state.cleared = false;
  }

  function nextWave() {
    state.wave += 1;
    state.score += SCORE.waveClear;
    state.bricks = buildWall(state.wave);
    state.balls = [serveBall()];
    state.powers = [];
    state.message = `WAVE ${state.wave}`;
    state.messageLeft = 1.6;
  }

  function launch() {
    let events = 0;
    for (const ball of state.balls) {
      if (ball.stuck) { ball.stuck = false; events |= EVENT_LAUNCH; }
    }
    return events;
  }

  function dropPower(x, y) {
    const kind = POWER_KINDS[Math.floor(random() * POWER_KINDS.length)];
    state.powers.push({ x, y, kind, vy: POWER_FALL_SPEED });
  }

  function applyPower(kind) {
    if (kind === 'wide') {
      state.paddle.width = PADDLE.wideWidth;
      state.paddle.wideLeft = PADDLE.wideSeconds;
    } else if (kind === 'multi') {
      const src = state.balls.find((b) => !b.stuck) ?? state.balls[0];
      if (src && state.balls.length < 6) {
        for (const da of [-0.5, 0.5]) {
          const sp = Math.hypot(src.vx, src.vy);
          const a = Math.atan2(src.vy, src.vx) + da;
          state.balls.push({ x: src.x, y: src.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, stuck: false });
        }
      }
    } else if (kind === 'slow') {
      state.slowLeft = SLOW_SECONDS;
    }
  }

  function bounceWalls(ball) {
    let events = 0;
    if (ball.x - BALL.radius < 0) { ball.x = BALL.radius; ball.vx = Math.abs(ball.vx); events |= EVENT_WALL; }
    if (ball.x + BALL.radius > FIELD.width) { ball.x = FIELD.width - BALL.radius; ball.vx = -Math.abs(ball.vx); events |= EVENT_WALL; }
    if (ball.y - BALL.radius < FIELD.hud) { ball.y = FIELD.hud + BALL.radius; ball.vy = Math.abs(ball.vy); events |= EVENT_WALL; }
    return events;
  }

  function bouncePaddle(ball) {
    const p = state.paddle;
    const half = p.width / 2;
    if (ball.vy <= 0) return 0;
    if (ball.y + BALL.radius < PADDLE.y || ball.y - BALL.radius > PADDLE.y + PADDLE.height) return 0;
    if (ball.x < p.x - half - BALL.radius || ball.x > p.x + half + BALL.radius) return 0;
    const rel = Math.max(-1, Math.min(1, (ball.x - p.x) / half));
    const speed = Math.hypot(ball.vx, ball.vy);
    const angle = rel * 1.05; // up to about 60 degrees off vertical
    ball.vx = Math.sin(angle) * speed;
    ball.vy = -Math.cos(angle) * speed;
    ball.y = PADDLE.y - BALL.radius - 0.5;
    return EVENT_PADDLE;
  }

  function hitBricks(ball) {
    let events = 0;
    for (const brick of state.bricks) {
      if (!brick.alive) continue;
      const nx = Math.max(brick.x, Math.min(ball.x, brick.x + brick.w));
      const ny = Math.max(brick.y, Math.min(ball.y, brick.y + brick.h));
      const dx = ball.x - nx;
      const dy = ball.y - ny;
      if (dx * dx + dy * dy > BALL.radius * BALL.radius) continue;
      brick.hp -= 1;
      events |= EVENT_BRICK;
      for (let i = 0; i < 7; i++) {
        state.sparks.push({ x: nx, y: ny, vx: (random() - 0.5) * 260, vy: (random() - 0.5) * 260, life: 0.35, color: brick.color });
      }
      if (brick.hp <= 0) {
        brick.alive = false;
        state.score += brick.maxHp === 2 ? SCORE.hardBrick : SCORE.brick;
        if (random() < 0.16) dropPower(brick.x + brick.w / 2, brick.y + brick.h / 2);
      }
      // Reflect on the shallower penetration axis.
      if (Math.abs(dx) > Math.abs(dy)) ball.vx = dx > 0 ? Math.abs(ball.vx) : -Math.abs(ball.vx);
      else ball.vy = dy > 0 ? Math.abs(ball.vy) : -Math.abs(ball.vy);
      keepBallPlayable(ball);
      break;
    }
    return events;
  }

  function keepBallPlayable(ball) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed === 0) return;
    const minVy = BALL.minVertical * speed;
    if (Math.abs(ball.vy) < minVy) {
      ball.vy = (ball.vy < 0 ? -1 : 1) * minVy;
      ball.vx = Math.sign(ball.vx || 1) * Math.sqrt(Math.max(0, speed * speed - ball.vy * ball.vy));
    }
  }

  function step(rawDt, move) {
    if (state.over) return 0;
    let events = 0;
    const dt = rawDt * (state.slowLeft > 0 ? SLOW_FACTOR : 1);
    if (state.slowLeft > 0) state.slowLeft = Math.max(0, state.slowLeft - rawDt);
    if (state.paddle.wideLeft > 0) {
      state.paddle.wideLeft = Math.max(0, state.paddle.wideLeft - rawDt);
      if (state.paddle.wideLeft === 0) state.paddle.width = PADDLE.width;
    }
    if (state.messageLeft > 0) state.messageLeft = Math.max(0, state.messageLeft - rawDt);

    // Paddle: pointer target wins, else keyboard direction.
    const half = state.paddle.width / 2;
    if (move && typeof move.targetX === 'number') {
      const target = Math.max(half, Math.min(FIELD.width - half, move.targetX));
      const diff = target - state.paddle.x;
      const maxStep = PADDLE.speed * 2.2 * rawDt;
      state.paddle.x += Math.max(-maxStep, Math.min(maxStep, diff));
    } else if (move && move.dir) {
      state.paddle.x += move.dir * PADDLE.speed * rawDt;
    }
    state.paddle.x = Math.max(half, Math.min(FIELD.width - half, state.paddle.x));

    // Falling power cores.
    for (const power of state.powers) {
      power.y += power.vy * dt;
      if (power.y > PADDLE.y - 6 && power.y < PADDLE.y + PADDLE.height + 10
        && Math.abs(power.x - state.paddle.x) < state.paddle.width / 2 + 12) {
        power.caught = true;
        state.score += SCORE.powerCatch;
        applyPower(power.kind);
        state.message = power.kind === 'wide' ? 'WIDE PADDLE' : power.kind === 'multi' ? 'TRIPLE BALL' : 'SLOW TIME';
        state.messageLeft = 1.2;
        events |= EVENT_POWER;
      }
    }
    state.powers = state.powers.filter((p) => !p.caught && p.y < FIELD.height + 20);

    // Balls.
    const survivors = [];
    for (const ball of state.balls) {
      if (ball.stuck) {
        ball.x = state.paddle.x;
        ball.y = PADDLE.y - BALL.radius - 1;
        survivors.push(ball);
        continue;
      }
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      events |= bounceWalls(ball);
      events |= bouncePaddle(ball);
      events |= hitBricks(ball);
      if (ball.y - BALL.radius > FIELD.height) {
        events |= EVENT_LOSE; // resolved below: a lost ball among several is quiet
      } else {
        survivors.push(ball);
      }
    }
    const lostAny = state.balls.length !== survivors.length;
    state.balls = survivors;
    if (state.balls.length === 0) {
      state.lives -= 1;
      if (state.lives <= 0) {
        state.over = true;
        events |= EVENT_OVER;
      } else {
        state.balls = [serveBall()];
        state.powers = [];
      }
    } else if (lostAny) {
      events &= ~EVENT_LOSE;
    }

    // Sparks fade.
    for (const s of state.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    state.sparks = state.sparks.filter((s) => s.life > 0);

    // Wave cleared?
    if (!state.over && state.bricks.every((b) => !b.alive)) {
      nextWave();
      events |= EVENT_WAVE;
    }
    return events;
  }

  /** Jump straight to a wave with a fresh wall (screenshot staging and tests). */
  function startWave(wave) {
    state.wave = wave;
    state.bricks = buildWall(wave);
    state.balls = [serveBall()];
    state.powers = [];
    state.over = false;
  }

  reset();
  return { state, reset, launch, step, startWave };
}
