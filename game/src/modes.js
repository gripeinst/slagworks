// The rules of the shift: three balls, a combo multiplier, ball save, the POUR lamp, TAP OUT
// multiball and the end-of-ball bonus. Every score in the game passes through addScore, so the
// multiplier, the banner and the shift log all stay in step.
import { BUMPERS, SAUCER } from './table.js';
import { createBall } from './ball.js';

export const SCORE = {
  bumper: 500,
  ingot: 750,
  ramp: 2500,
  saucer: 1000,
  sling: 100,
  spinnerRev: 100,
  bonusPerIngot: 1000,
};

export const START_BALLS = 3;
export const BALL_SAVE = 6;
export const COMBO_WINDOW = 2.4;
export const MULT_CAP = 5;
export const TAPOUT_HITS = 3;

export function createGame(best = 0) {
  return {
    screen: 'ready',
    score: 0,
    best,
    ball: 1,
    ballsTotal: START_BALLS,
    mult: 1,
    combo: 0,
    comboTimer: 0,
    multHold: 0,
    pour: false,
    pourFlash: 0,
    tapOut: false,
    tapOutFlash: 0,
    saucerHits: 0,
    ballSave: 0,
    ingotsDown: 0,
    balls: [],
    time: 0,
    banner: null,
    sparks: [],
    plungerPull: 0,
    plungerHeld: false,
    autoLaunch: 0,
    over: { final: 0, best: 0, t: 0 },
    stats: { bumpers: 0, ramps: 0, ingots: 0, spins: 0, slings: 0 },
  };
}

/** A fresh shift: score, ball one, everything dark, one ball on the plunger. */
export function resetGame(game) {
  game.screen = 'play';
  game.score = 0;
  game.ball = 1;
  game.mult = 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.multHold = 0;
  game.pour = false;
  game.pourFlash = 0;
  game.tapOut = false;
  game.tapOutFlash = 0;
  game.saucerHits = 0;
  game.ballSave = 0;
  game.ingotsDown = 0;
  game.balls = [];
  game.banner = null;
  game.sparks.length = 0;
  game.stats = { bumpers: 0, ramps: 0, ingots: 0, spins: 0, slings: 0 };
  game.over = { final: 0, best: game.best, t: 0 };
  newBall(game);
}

/** Put a ball on the plunger and start its save window. */
export function newBall(game, save = BALL_SAVE) {
  game.balls.length = 0;
  game.balls.push(createBall(879, 606));
  game.ballSave = save;
  game.plungerPull = 0;
  game.autoLaunch = 0;
  if (game.screen === 'play') banner(game, `BALL ${game.ball}`, 'SHIFT STARTED');
}

/** The plunger lets go: the ball leaves the lane with the charge it held. */
export function launchBall(game, speed) {
  const b = game.balls.find((ball) => ball.mode === 'free' && ball.y > 500 && ball.x > 855);
  if (!b) return false;
  b.vy = -speed;
  b.vx = -12;
  b.y = 600;
  game.plungerPull = 0;
  game.ballSave = Math.max(game.ballSave, 2);
  return true;
}

export function banner(game, text, sub = '', life = 1.8) {
  game.banner = { text, sub, t: 0, life };
}

/** Score through the multiplier, and lengthen the combo when the shot lands inside the window. */
export function addScore(game, points, bumpCombo = true) {
  const value = Math.round(points * game.mult);
  game.score += value;
  if (bumpCombo) {
    game.combo += 1;
    game.comboTimer = COMBO_WINDOW;
    // three shots on the trot widen the multiplier; it falls back when the chain breaks
    const fromCombo = Math.min(MULT_CAP, 1 + Math.floor(game.combo / 3));
    if (fromCombo > game.mult) game.mult = fromCombo;
  }
  return value;
}

/** Fire the sparks that mark a hit, in table space, with a little seeded spread. */
export function burst(game, x, y, n, hot = 1, rng) {
  for (let i = 0; i < n; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const sp = rng.range(60, 340) * hot;
    game.sparks.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      life: rng.range(0.28, 0.85) * hot,
      max: 1,
      size: rng.range(1.4, 3.4),
      hot: rng.next(),
    });
  }
  if (game.sparks.length > 320) game.sparks.splice(0, game.sparks.length - 320);
}

export function updateSparks(game, dt) {
  const list = game.sparks;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const s = list[i];
    s.life -= dt;
    if (s.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    s.vy += 900 * dt;
    s.vx *= 0.985;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
}

/**
 * A hit from the physics, turned into score, lamps and sparks. `devices` is only read for the
 * bumper index, so the rules stay testable without the paint pass.
 */
export function onHit(game, kind, data, devices, rng) {
  switch (kind) {
    case 'bumper': {
      const index = devices.bumpers.findIndex((b) => b.x === data.x && b.y === data.y);
      if (index >= 0) {
        const bump = devices.bumpers[index];
        if (bump.cool > 0) return;
        bump.cool = 0.09;
        bump.flash = 1;
        devices.bumperHits[index] += 1;
      }
      addScore(game, SCORE.bumper);
      game.stats.bumpers += 1;
      burst(game, data.x, data.y, 10, 1, rng);
      break;
    }
    case 'sling': {
      addScore(game, SCORE.sling, false);
      game.stats.slings += 1;
      burst(game, data.ax, data.ay, 5, 0.75, rng);
      break;
    }
    case 'target': {
      const ingot = devices.ingots[data.tag];
      if (!ingot || ingot.down) return;
      ingot.down = true;
      ingot.drop = 1;
      ingot.flash = 1;
      game.ingotsDown += 1;
      game.stats.ingots += 1;
      addScore(game, SCORE.ingot);
      burst(game, ingot.x + ingot.w / 2, ingot.y, 9, 0.9, rng);
      if (game.ingotsDown >= devices.ingots.length) {
        game.mult = Math.min(MULT_CAP, game.mult + 1);
        game.multHold = 20;
        game.combo = 0;
        banner(game, 'INGOT BANK CLEARED', `MULT ${game.mult}x FOR 20s`);
        for (const g of devices.ingots) g.relight = 1;
      }
      break;
    }
    case 'spinner': {
      addScore(game, SCORE.spinnerRev * 4);
      game.stats.spins += 4;
      burst(game, SPIN_X, SPIN_Y, 5, 0.6, rng);
      break;
    }
    case 'ramp': {
      addScore(game, SCORE.ramp);
      game.stats.ramps += 1;
      game.pour = true;
      game.pourFlash = 1;
      banner(game, 'POUR', 'LADLE RAMP +2,500');
      break;
    }
    case 'saucer': {
      addScore(game, SCORE.saucer, false);
      game.pour = true;
      game.pourFlash = 1;
      game.saucerHits += 1;
      if (!game.tapOut && game.saucerHits >= TAPOUT_HITS) startTapOut(game, rng);
      break;
    }
    default:
      break;
  }
}

const SPIN_X = 772;
const SPIN_Y = 430;

/** Three saucer hits: two more balls, and the TAP OUT lamp burns while they last. */
export function startTapOut(game, rng) {
  game.tapOut = true;
  game.tapOutFlash = 1.6;
  game.saucerHits = 0;
  banner(game, 'TAP OUT', 'MULTIBALL', 2.2);
  for (let i = 0; i < 2; i += 1) {
    const b = createBall(SAUCER.x, SAUCER.y + 6 + i * 16);
    b.vx = i === 0 ? -240 : 240;
    b.vy = 260;
    game.balls.push(b);
  }
  burst(game, SAUCER.x, SAUCER.y, 26, 1.4, rng);
}

/** A ball left the table. Ball save brings it back; otherwise the shift moves on. */
export function drainBall(game, ball, rng) {
  ball.live = false;
  const index = game.balls.indexOf(ball);
  if (index >= 0) game.balls.splice(index, 1);
  if (game.balls.length > 0) return;

  if (game.ballSave > 0) {
    game.balls.push(createBall(879, 606));
    banner(game, 'BALL SAVED', 'BACK ON THE PLUNGER');
    game.ballSave = 0;
    return;
  }
  endBall(game, rng);
}

/** Bonus, then the next ball, or the shift board. */
export function endBall(game, rng) {
  const bonus = SCORE.bonusPerIngot * game.mult * Math.max(1, game.ingotsDown);
  game.score += bonus;
  game.combo = 0;
  game.mult = 1;
  game.multHold = 0;
  game.pour = false;
  game.pourFlash = 0;
  game.tapOut = false;
  game.saucerHits = 0;
  if (game.score > game.best) game.best = game.score;

  if (game.ball >= game.ballsTotal) {
    game.screen = 'over';
    game.over = { final: game.score, best: game.best, t: 0 };
    game.banner = null;
    return;
  }
  game.ball += 1;
  game.ingotsDown = 0;
  newBall(game);
  banner(game, `BONUS ${bonus.toLocaleString('en-US')}`, `BALL ${game.ball}`);
}

/** Timers: ball save, combo, the held multiplier and the lamps fading back out. */
export function updateModes(game, dt) {
  game.time += dt;
  if (game.ballSave > 0) game.ballSave = Math.max(0, game.ballSave - dt);
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) {
      game.combo = 0;
      if (game.multHold <= 0) game.mult = 1;
    }
  }
  if (game.multHold > 0) {
    game.multHold -= dt;
    if (game.multHold <= 0) game.mult = Math.max(1, Math.min(MULT_CAP, 1 + Math.floor(game.combo / 3)));
  }
  game.pourFlash = Math.max(0, game.pourFlash - dt * 1.6);
  game.tapOutFlash = Math.max(0, game.tapOutFlash - dt);
  if (game.banner) {
    game.banner.t += dt;
    if (game.banner.t > game.banner.life) game.banner = null;
  }
  if (game.screen === 'over') game.over.t += dt;
}
