// Canvas renderer: a dark neon field, a glowing prism wall, and the top bar
// the bounty asks for, score at the top, lives in the left corner and the
// wave number at the right. Screens: title, play, paused and game over.

import { BALL, FIELD, PADDLE, POWER_STYLE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const STARS = [];
for (let i = 0; i < 90; i++) {
  STARS.push({ x: ((i * 173) % 960), y: 54 + ((i * 97) % 470), r: (i % 3) * 0.6 + 0.6, a: 0.16 + (i % 5) * 0.07 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, '#0a0c24');
    g.addColorStop(1, '#070812');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#ffffff';
    for (const s of STARS) { ctx.globalAlpha = s.a; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    // Floor line the paddle rides on.
    ctx.strokeStyle = 'rgba(88, 101, 242, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, PADDLE.y + PADDLE.height + 12); ctx.lineTo(FIELD.width, PADDLE.y + PADDLE.height + 12); ctx.stroke();
  }

  function drawHud(state, best) {
    ctx.fillStyle = 'rgba(13, 16, 38, 0.92)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.hud);
    ctx.strokeStyle = 'rgba(88, 101, 242, 0.5)';
    ctx.beginPath(); ctx.moveTo(0, FIELD.hud); ctx.lineTo(FIELD.width, FIELD.hud); ctx.stroke();
    ctx.textBaseline = 'middle';
    // Lives, top-left corner: one mini paddle per life left.
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8b93d6';
    ctx.fillText('LIVES', 16, FIELD.hud / 2);
    for (let i = 0; i < state.lives; i++) {
      ctx.fillStyle = '#4dd8ff';
      ctx.shadowColor = '#4dd8ff';
      ctx.shadowBlur = 8;
      roundRect(ctx, 66 + i * 34, FIELD.hud / 2 - 5, 26, 10, 5);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8b93d6';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SCORE', FIELD.width / 2 - 70, FIELD.hud / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2 - 28, FIELD.hud / 2 + 1);
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8b93d6';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('WAVE', FIELD.width - 64, FIELD.hud / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(String(state.wave), FIELD.width - 16, FIELD.hud / 2 + 1);
    if (best > state.score) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#565e96';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`BEST ${best}`, 190, FIELD.hud / 2);
    }
  }

  function drawBricks(state) {
    for (const b of state.bricks) {
      if (!b.alive) continue;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = b.color;
      roundRect(ctx, b.x, b.y, b.w, b.h, 5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      roundRect(ctx, b.x + 3, b.y + 3, b.w - 6, 7, 3);
      ctx.fill();
      if (b.maxHp === 2 && b.hp === 2) {
        // Armoured core: a bright diamond marks a two-hit brick.
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.moveTo(b.x + b.w / 2, b.y + 5);
        ctx.lineTo(b.x + b.w / 2 + 6, b.y + b.h / 2);
        ctx.lineTo(b.x + b.w / 2, b.y + b.h - 5);
        ctx.lineTo(b.x + b.w / 2 - 6, b.y + b.h / 2);
        ctx.closePath();
        ctx.fill();
      }
      if (b.maxHp === 2 && b.hp === 1) {
        ctx.strokeStyle = 'rgba(10,10,20,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + 10, b.y + 4); ctx.lineTo(b.x + b.w / 2, b.y + b.h - 6);
        ctx.lineTo(b.x + b.w - 14, b.y + 5);
        ctx.stroke();
      }
    }
  }

  function drawPaddle(state) {
    const p = state.paddle;
    ctx.shadowColor = '#4dd8ff';
    ctx.shadowBlur = 14;
    const grad = ctx.createLinearGradient(p.x - p.width / 2, 0, p.x + p.width / 2, 0);
    grad.addColorStop(0, '#2ea8d8');
    grad.addColorStop(0.5, '#7ce7ff');
    grad.addColorStop(1, '#2ea8d8');
    ctx.fillStyle = grad;
    roundRect(ctx, p.x - p.width / 2, PADDLE.y, p.width, PADDLE.height, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function drawBalls(state) {
    for (const ball of state.balls) {
      ctx.shadowColor = '#ffe66d';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ball.x - 2, ball.y - 2, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawPowers(state) {
    for (const power of state.powers) {
      const style = POWER_STYLE[power.kind];
      ctx.shadowColor = style.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = style.color;
      ctx.beginPath(); ctx.arc(power.x, power.y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0a0c1e';
      ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.letter, power.x, power.y + 1);
    }
  }

  function drawSparks(state) {
    for (const s of state.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / 0.35);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  }

  function centerText(text, y, font, color) {
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, FIELD.width / 2, y);
  }

  function drawScene(state) {
    drawBackground();
    drawBricks(state);
    drawPowers(state);
    drawSparks(state);
    drawPaddle(state);
    drawBalls(state);
    drawHud(state, drawScene.best ?? 0);
    if (state.message && state.messageLeft > 0) {
      centerText(state.message, 300, '800 34px "Segoe UI", system-ui, sans-serif', '#ffe66d');
    }
    if (drawScene.showLaunchHint && state.balls.some((b) => b.stuck) && state.lives > 0 && !state.over) {
      centerText('CLICK OR PRESS SPACE TO LAUNCH', 452, '600 15px "Segoe UI", system-ui, sans-serif', '#8b93d6');
    }
  }

  function draw(state, screen, best) {
    drawScene.best = best;
    drawScene.showLaunchHint = screen === SCREEN_PLAY;
    drawScene(state);
    if (screen === SCREEN_PLAY) return;
    ctx.fillStyle = 'rgba(5, 6, 18, 0.62)';
    ctx.fillRect(0, FIELD.hud, FIELD.width, FIELD.height - FIELD.hud);
    if (screen === SCREEN_TITLE) {
      centerText('PRISM BREAKER', 208, '800 58px "Segoe UI", system-ui, sans-serif', '#7ce7ff');
      centerText('Bounce the light ball into the prism wall and clear every wave.', 262, '400 17px "Segoe UI", system-ui, sans-serif', '#cfd6ff');
      centerText('Catch falling cores: W widens the paddle, M splits the ball, S slows time.', 292, '400 15px "Segoe UI", system-ui, sans-serif', '#8b93d6');
      centerText('Three lives. The wall speeds up every wave. Armoured bricks take two hits.', 322, '400 15px "Segoe UI", system-ui, sans-serif', '#8b93d6');
      centerText('PRESS ENTER OR CLICK TO PLAY', 386, '700 20px "Segoe UI", system-ui, sans-serif', '#ffe66d');
    } else if (screen === SCREEN_PAUSED) {
      centerText('PAUSED', 268, '800 44px "Segoe UI", system-ui, sans-serif', '#ffffff');
      centerText('Press P to resume', 322, '400 16px "Segoe UI", system-ui, sans-serif', '#8b93d6');
    } else if (screen === SCREEN_OVER) {
      centerText('GAME OVER', 196, '800 52px "Segoe UI", system-ui, sans-serif', '#ff4d6d');
      centerText(`FINAL SCORE  ${state.score}`, 262, '700 30px "Segoe UI", system-ui, sans-serif', '#ffffff');
      centerText(`You reached wave ${state.wave}    Best score ${Math.max(best, state.score)}`, 306, '400 17px "Segoe UI", system-ui, sans-serif', '#cfd6ff');
      centerText('PRESS ENTER OR CLICK TO PLAY AGAIN', 372, '700 19px "Segoe UI", system-ui, sans-serif', '#ffe66d');
    }
  }

  return { draw };
}
