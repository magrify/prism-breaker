# Prism Breaker

Prism Breaker is an original neon brick-breaker arcade game. Steer the paddle, bounce the light ball into the prism wall, and clear wave after wave of bricks. The top bar shows the score in the middle, your lives as mini paddles in the left corner, and the wave number on the right. You have three lives. The ball speeds up as bricks break and as waves climb. From wave 2, armoured bricks with a bright core take two hits. From wave 3, the wall has gaps.

Broken bricks sometimes drop a power core. Catch it with the paddle to earn points and an effect. W widens the paddle for a while. M splits the ball into three. S slows time for a few seconds. Losing your last ball costs a life. Clear every brick to advance a wave and earn a clear bonus. The game over screen shows your final score and the best score, which the browser remembers.

## Quickstart

One command, from this folder:

    node serve.ts

Then open http://localhost:8080 in a desktop browser such as Chrome. The game loads only its own files and needs no network access and no build step. Any other static file server works too, for example `python3 -m http.server 8080 --directory game`.

## Controls

- Mouse, or Left and Right arrow keys, or A and D: move the paddle
- Click, Space or Enter: launch the ball, start, and play again
- P or Esc: pause and resume
- M: mute and unmute the synthesized sound effects

## Layout

- game/index.html is the page the browser opens, game/style.css styles the page around the canvas
- game/src/config.js holds the field, paddle, ball, wall and scoring numbers
- game/src/world.js holds the game state and the fixed-step physics: paddle, balls, bricks, power cores, sparks, lives and waves
- game/src/render.js draws the field, the prism wall, the top bar and the title, paused and game over screens
- game/src/input.js reads keyboard and mouse, game/src/audio.js synthesizes every sound with WebAudio, no audio files
- game/src/main.js is the boot and the game loop, game/src/shots.js stages the screenshot scenes behind ?shot=
- main.ts is the hand-in program: it copies game/ and screenshots/ to the output directory and writes the dossier
- serve.ts is a small local static server for game/, vendor/makefun-game.ts is the vendored hand-in library
