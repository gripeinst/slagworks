// The three scenes behind ?shot=cover|play|shiftend. Each one puts the real game into the
// state the screenshot needs and lets the ordinary paint pass draw it, so a scene is a frame
// of the game, not a drawing of one.
import { createBall } from './ball.js';
import { LANE, BUMPERS, RAMPS } from './table.js';
import { resetGame, burst, onHit } from './modes.js';

/** Wipe the table back to a clean sheet before staging over it. */
function clean(game, devices) {
  resetGame(game);
  game.time = 0.9;
  game.banner = null;
  game.sparks.length = 0;
  for (const b of devices.bumpers) b.flash = 0;
  for (const g of devices.ingots) {
    g.down = false;
    g.drop = 0;
    g.flash = 0;
    g.relight = 0;
  }
  devices.spinner.vel = 0;
  devices.spinner.flash = 0;
  devices.saucer.glow = 0;
}

function coverScene(game, devices) {
  clean(game, devices);
  game.score = 0;
  game.ball = 1;
  game.mult = 1;
  game.pour = false;
  game.tapOut = false;
  game.saucerHits = 0;
  game.ballSave = 0;
  game.balls = [createBall(LANE.plungerX, LANE.rest)];
  game.plungerPull = 0;
}

function playScene(game, devices, rng) {
  clean(game, devices);
  game.score = 18750;
  game.ball = 2;
  game.mult = 3;
  game.pour = true;
  game.pourFlash = 1;
  game.tapOut = true;
  game.tapOutFlash = 1.2;
  game.saucerHits = 0;
  game.ingotsDown = 2;
  devices.ingots[0].down = true;
  devices.ingots[0].drop = 1;
  devices.ingots[3].down = true;
  devices.ingots[3].drop = 1;

  const ball = createBall(640, 296, -150, 210);
  ball.trail = [];
  for (let i = 0; i < 10; i += 1) {
    ball.trail.push({ x: 700 + i * 5, y: 236 - i * 5.5 });
  }
  const second = createBall(542, 268, 190, -40);
  second.trail = [{ x: 512, y: 276 }, { x: 526, y: 272 }];
  game.balls = [ball, second];

  // all three crucibles caught in the same instant
  for (const b of devices.bumpers) {
    b.flash = 1;
    b.cool = 0.09;
    burst(game, b.x, b.y - 6, 14, 1.25, rng);
  }
  devices.bumperHits = [4, 3, 5];
  devices.spinner.vel = 13;
  devices.spinner.angle = 0.7;
  devices.spinner.flash = 1;
  devices.saucer.glow = 1;
  devices.rampGlow.left = 1;
  for (let i = 0; i < 26; i += 1) {
    const s = game.sparks[i];
    if (s) s.life = Math.max(s.life, 0.5);
  }
}

function shiftEndScene(game, devices) {
  clean(game, devices);
  game.screen = 'over';
  game.score = 41300;
  game.ball = 3;
  game.mult = 1;
  game.ingotsDown = 3;
  devices.ingots[1].down = true;
  devices.ingots[2].down = true;
  devices.ingots[4].down = true;
  game.balls = [createBall(470, 560, 40, 60)];
  game.over = { final: 41300, best: 41300, t: 0 };
  game.best = 41300;
}

export function stageShot(name, game, devices, rng) {
  if (name === 'play') playScene(game, devices, rng);
  else if (name === 'shiftend' || name === 'end') shiftEndScene(game, devices);
  else coverScene(game, devices);
  return game;
}
