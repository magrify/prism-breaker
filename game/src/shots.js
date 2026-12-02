// The screenshot scenes behind ?shot=title|play|power|over. Each one sets up
// a real state of the game, the same state the rules produce in play (bricks
// broken in a plausible pattern, a ball in flight, a falling power core), so
// the frame is what a real game looks like. Normal play uses no query
// string and is unaffected.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Break a believable wedge of bricks out of the wall, as a good run does. */
function breakPattern(state, indexes) {
  let broken = 0;
  state.bricks.forEach((brick, i) => {
    if (indexes.includes(i % 10) && i < state.bricks.length - 12) { brick.alive = false; broken++; }
  });
  return broken;
}

function freeBall(state, x, y, vx, vy) {
  const ball = state.balls[0];
  ball.x = x; ball.y = y; ball.vx = vx; ball.vy = vy; ball.stuck = false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show in the top bar.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'play') {
    const broken = breakPattern(state, [2, 3, 4, 5, 6]);
    state.score = broken * 50 + 150;
    state.paddle.x = 430;
    freeBall(state, 505, 330, 205, -315);
    state.sparks.push(
      { x: 470, y: 150, vx: 40, vy: 20, life: 0.3, color: '#ffd23f' },
      { x: 486, y: 138, vx: -30, vy: 50, life: 0.25, color: '#ff8c42' },
      { x: 452, y: 142, vx: 10, vy: -30, life: 0.2, color: '#ff4d6d' },
    );
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'power') {
    world.startWave(3);
    const broken = breakPattern(state, [1, 2, 5, 7, 8]);
    state.score = 1750 + broken * 50;
    state.lives = 2;
    state.paddle.x = 560;
    state.paddle.width = 176; // the wide core already caught
    state.paddle.wideLeft = 9;
    freeBall(state, 350, 260, -230, -290);
    state.balls.push({ x: 640, y: 330, vx: 260, vy: -240, stuck: false });
    state.powers.push({ x: 545, y: 392, kind: 'multi', vy: 150 });
    state.message = 'WAVE 3';
    state.messageLeft = 0; // keep the frame clean; the wave sits in the top bar
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'over') {
    world.startWave(4);
    breakPattern(state, [0, 2, 3, 4, 6, 7, 9]);
    state.score = 2840;
    state.lives = 0;
    state.over = true;
    state.paddle.x = 480;
    return { screen: SCREEN_OVER, best: 2840 };
  }
  // title (and any other name): a fresh wall behind the title screen.
  return { screen: SCREEN_TITLE, best: 0 };
}
