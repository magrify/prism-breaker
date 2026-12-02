// Boot and the one loop: input is read every frame, the world advances in
// fixed steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. Screens: title, play, paused, game over.
//
// ?seed=N fixes the wall layout and power drops. ?shot=title|play|power|over
// (with &seed=N) stages that scene instead of running the loop, paints it
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BRICK, EVENT_LOSE, EVENT_OVER, EVENT_PADDLE, EVENT_POWER, EVENT_WALL, EVENT_WAVE } from './world.js';
import { ACTION_CONFIRM, ACTION_LAUNCH, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function writeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch { /* private mode: the best score just does not persist */ }
}

let best = readBest();
let screen = SCREEN_TITLE;
let accumulator = 0;
let lastTime = performance.now();
let announcedOver = false;

function announce(text) {
  if (status) status.textContent = text;
}

function playEvents(events) {
  if (events & EVENT_PADDLE) audio.paddle();
  if (events & EVENT_WALL) audio.wall();
  if (events & EVENT_BRICK) audio.brick(false);
  if (events & EVENT_POWER) audio.power();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_LOSE) audio.lose();
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  announcedOver = false;
  announce('Prism Breaker started. Wave 1.');
}

function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = (now - lastTime) / 1000;
  lastTime = now;
  if (elapsed > MAX_FRAME) elapsed = MAX_FRAME;

  if (input.take(ACTION_MUTE)) announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');

  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
    if (input.take(ACTION_CONFIRM) || input.take(ACTION_LAUNCH)) { audio.unlock(); startGame(); }
  } else if (screen === SCREEN_PAUSED) {
    if (input.take(ACTION_PAUSE) || input.take(ACTION_CONFIRM)) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_PLAY) {
    if (input.take(ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
    } else {
      if (input.take(ACTION_LAUNCH)) { audio.unlock(); playEvents(world.launch()); }
      accumulator += elapsed;
      const move = { dir: input.direction(), targetX: input.pointerX() };
      while (accumulator >= STEP) {
        const events = world.step(STEP, move);
        playEvents(events);
        if (events & EVENT_WAVE) announce(`Wave ${world.state.wave}.`);
        accumulator -= STEP;
        if (world.state.over) break;
      }
      if (world.state.over && !announcedOver) {
        announcedOver = true;
        audio.over();
        if (world.state.score > best) { best = world.state.score; writeBest(best); }
        screen = SCREEN_OVER;
        announce(`Game over. Final score ${world.state.score}.`);
      }
    }
  }
  input.clearPressed();
  renderer.draw(world.state, screen, best);
}

if (shot !== null) {
  const staged = stageShot(shot, world);
  best = Math.max(best, staged.best);
  renderer.draw(world.state, staged.screen, best);
  renderer.draw(world.state, staged.screen, best);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
