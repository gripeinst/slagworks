// Boot, the one loop, and the paint order. Input is read every frame; the table advances in
// fixed 1/120 s steps; the static bed is painted once and the working parts, balls, sparks and
// panels are drawn over it. ?shot=cover|play|shiftend stages a scene instead of playing.
import { createRandom } from './rng.js';
import {
  PLAY, LANE, BALL, DRAIN_Y, LAUNCH, SAUCER, ORBIT,
  buildColliders,
} from './table.js';
import { createBall, stepBall, trailBall } from './ball.js';
import { createFlippers, updateFlippers, flipperCapsules, drawFlippers } from './flippers.js';
import {
  createDevices, updateDevices, ingotSolids, captureBall, stepSpecial,
  drawBumpers, drawIngots, drawSpinner, drawSaucer, drawRamps,
} from './devices.js';
import {
  createGame, resetGame, launchBall, drainBall, updateModes, onHit,
  updateSparks, SCORE,
} from './modes.js';
import { paintTable, INSERTS } from './paint.js';
import { drawLeftPanel, drawRightPanel, drawBanner, drawInserts, drawShiftBoard } from './ui.js';
import { stageShot } from './shots.js';

const W = 1280;
const H = 720;
const STEP = 1 / 120;
const BEST_KEY = 'slagworks.best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const rng = createRandom(seed);
const game = createGame(readBest());
const devices = createDevices();
const flippers = createFlippers();
const base = buildColliders();

// the bed: frame, playfield, mill markings, panel plates, painted once
const bed = document.createElement('canvas');
bed.width = W;
bed.height = H;
paintTable(bed.getContext('2d'), createRandom(seed ^ 0x51ed));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    /* a private window keeps the best for this visit only */
  }
}

// ---- input ----

const held = { left: false, right: false, space: false };
let plungerCharge = 0;

function isLane(x, y) {
  return x > LANE.x0 - 6 && y > 470;
}

function pressPlunger() {
  if (game.screen !== 'play') return;
  if (!game.balls.some((b) => b.mode === 'free' && b.y > LANE.floor - 90 && b.x > LANE.x0)) {
    // a ball is not waiting in the lane; the press still charges, it will be used on the next one
    return;
  }
  if (!held.space) plungerCharge = 0;
  held.space = true;
}

function releasePlunger() {
  if (!held.space) return;
  held.space = false;
  const speed = LAUNCH.min + (LAUNCH.max - LAUNCH.min) * Math.min(1, plungerCharge * 1.25);
  launchBall(game, speed);
  plungerCharge = 0;
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const k = event.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'z' || k === 'Z') {
    held.left = true;
    event.preventDefault();
  } else if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === '/' || k === "'") {
    held.right = true;
    event.preventDefault();
  } else if (k === ' ' || k === 'Spacebar') {
    pressPlunger();
    event.preventDefault();
  } else if (k === 'r' || k === 'R') {
    startShift();
  }
});

window.addEventListener('keyup', (event) => {
  const k = event.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'z' || k === 'Z') held.left = false;
  else if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === '/' || k === "'") held.right = false;
  else if (k === ' ' || k === 'Spacebar') releasePlunger();
});

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * W;
  const y = ((event.clientY - rect.top) / rect.height) * H;
  if (isLane(x, y)) {
    pressPlunger();
  } else if (x < 640) {
    held.left = true;
  } else {
    held.right = true;
  }
  event.preventDefault();
});

window.addEventListener('pointerup', () => {
  releasePlunger();
  held.left = false;
  held.right = false;
});

window.addEventListener('blur', () => {
  held.left = false;
  held.right = false;
  releasePlunger();
});

function startShift() {
  resetGame(game);
  for (const g of devices.ingots) {
    g.down = false;
    g.drop = 0;
  }
  devices.spinner.vel = 0;
  devices.saucer.spits = 0;
  game.best = readBest();
  saveBest(game.best);
}

// ---- simulation ----

function laneBall() {
  return game.balls.find((b) => b.mode === 'free' && b.x > LANE.x0 && b.y > LANE.floor - 110);
}

function update(dt) {
  if (game.screen === 'play') {
    const inLane = laneBall();
    if (held.space && inLane) {
      plungerCharge = Math.min(1, plungerCharge + dt * LAUNCH.chargeRate);
      game.plungerPull = plungerCharge;
      inLane.y = LANE.rest + 20 * plungerCharge;
    } else {
      game.plungerPull = Math.max(0, game.plungerPull - dt * 4);
    }

    updateFlippers(flippers, dt, held.left, held.right);

    const solids = {
      segs: base.segs.concat(ingotSolids(devices)),
      posts: base.posts,
      bumpers: devices.bumpers,
      capsules: flipperCapsules(flippers),
    };

    for (const ball of game.balls) {
      if (ball.mode === 'free') {
        stepBall(ball, dt, solids, (kind, data) => onHit(game, kind, data, devices, rng));
        // a hard shot up the lane leaves it at the top of the arc: hand it to the orbit rail
        if (ball.live && ball.vy < -200 && ball.x > LANE.x0 - 10 && ball.y < ORBIT.triggerY) {
          ball.mode = 'orbit';
          ball.t = 0;
          ball.power = Math.max(0, Math.min(1, (Math.abs(ball.vy) - LAUNCH.min) / (LAUNCH.max - LAUNCH.min)));
        } else {
          captureBall(game, devices, ball, rng);
        }
      } else {
        if (stepSpecial(ball, dt, devices) === 'saucer') onHit(game, 'saucer', {}, devices, rng);
      }
      trailBall(ball);
      if (ball.live && (ball.y > DRAIN_Y || ball.x < PLAY.x0 - 30 || ball.x > PLAY.x1 + 30)) {
        drainBall(game, ball, rng);
      }
    }

    // a ball that settles in the lane is fed back to the plunger a moment later
    if (inLane && !held.space) {
      game.autoLaunch += dt;
      if (game.autoLaunch > 1.4) {
        launchBall(game, LAUNCH.min + 380);
        game.autoLaunch = 0;
      }
    } else {
      game.autoLaunch = 0;
    }

    updateDevices(devices, dt, game.time);
    updateModes(game, dt);
    updateSparks(game, dt);
    saveBest(game.best);
    if (statusEl) statusEl.textContent = `Score ${game.score}. Ball ${game.ball} of ${game.ballsTotal}. Multiplier ${game.mult}.`;
  } else {
    updateDevices(devices, dt, game.time);
    updateModes(game, dt);
    updateSparks(game, dt);
  }
}

// ---- paint ----

function drawBall(ctx, ball) {
  const trail = ball.trail;
  for (let i = 0; i < trail.length; i += 1) {
    const k = i / trail.length;
    const p = trail[i];
    ctx.beginPath();
    ctx.arc(p.x, p.y, BALL.r * (0.35 + k * 0.6), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,180,110,${0.03 + k * 0.14})`;
    ctx.fill();
  }
  if (!ball.live) return;
  // a ball waiting on the plunger gets a slow brass ring, so it is never lost in the dark lane
  if (ball.mode === 'free' && ball.x > LANE.x0 && Math.abs(ball.vy) < 40 && ball.y > LANE.floor - 120) {
    const pulse = 0.45 + Math.sin(game.time * 3.2) * 0.25;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL.r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(240,196,120,${pulse})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // shadow on the bed
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 7, BALL.r * 0.95, BALL.r * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  // the heat it catches from the table
  const halo = ctx.createRadialGradient(ball.x, ball.y, BALL.r * 0.5, ball.x, ball.y, BALL.r * 3);
  halo.addColorStop(0, 'rgba(255,200,140,0.34)');
  halo.addColorStop(0.45, 'rgba(255,160,90,0.14)');
  halo.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.r * 3, 0, Math.PI * 2);
  ctx.fill();
  // chrome ball with a white-hot reflection
  const g = ctx.createRadialGradient(ball.x - 3.4, ball.y - 4.2, 0.6, ball.x, ball.y, BALL.r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.22, '#f2f7fb');
  g.addColorStop(0.55, '#a3aeba');
  g.addColorStop(0.82, '#4c5560');
  g.addColorStop(1, '#12161a');
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,252,244,0.85)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // the furnace's reflection, low on the ball
  ctx.beginPath();
  ctx.arc(ball.x + 2.6, ball.y + 3.4, 3.1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,140,70,0.5)';
  ctx.fill();
}

function drawSparks(ctx, game) {
  if (game.sparks.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of game.sparks) {
    const a = Math.max(0, Math.min(1, s.life * 1.6));
    const hot = s.hot > 0.55 ? '255,233,201' : '255,140,60';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${hot},${a})`;
    ctx.fill();
  }
  ctx.restore();
}

function drawPlunger(ctx) {
  const pull = game.plungerPull;
  const x = LANE.plungerX;
  const top = 616 + 20 * pull;
  // rod
  const g = ctx.createLinearGradient(x - 6, 0, x + 6, 0);
  g.addColorStop(0, '#5e6773');
  g.addColorStop(0.4, '#d7e0e8');
  g.addColorStop(0.6, '#8a949f');
  g.addColorStop(1, '#262b31');
  ctx.beginPath();
  ctx.roundRect(x - 6, top, 12, 692 - top, 4);
  ctx.fillStyle = g;
  ctx.fill();
  // knob
  ctx.beginPath();
  ctx.arc(x, top + 4, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#b9c4ce';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // spring
  ctx.strokeStyle = 'rgba(150,162,175,0.55)';
  ctx.lineWidth = 1.4;
  for (let y = top + 18; y < 688; y += 8) {
    ctx.beginPath();
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x + 7, y + 4);
    ctx.stroke();
  }
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bed, 0, 0);
  drawRamps(ctx, devices, game, game.time);
  drawInserts(ctx, game, game.time);
  drawBumpers(ctx, devices, game.time);
  drawIngots(ctx, devices, game.time);
  drawSpinner(ctx, devices, game.time);
  drawSaucer(ctx, devices, game, game.time);
  drawFlippers(ctx, flippers, game.time);
  drawPlunger(ctx);
  for (const ball of game.balls) drawBall(ctx, ball);
  drawSparks(ctx, game);
  drawLeftPanel(ctx, game);
  drawRightPanel(ctx, game, game.time);
  if (game.screen === 'play') drawBanner(ctx, game);
  if (game.screen === 'over') drawShiftBoard(ctx, game);
  // a warm top coat: the whole machine under furnace light
  const coat = ctx.createLinearGradient(0, 0, 0, H);
  coat.addColorStop(0, 'rgba(255,140,60,0.045)');
  coat.addColorStop(0.4, 'rgba(255,140,60,0)');
  coat.addColorStop(1, 'rgba(20,10,4,0.18)');
  ctx.fillStyle = coat;
  ctx.fillRect(0, 0, W, H);
}

// ---- fit the canvas to the window, keeping the 16:9 frame ----

function fit() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

// ---- go ----

// A handle for local play-testing and for the screenshot probe: the same update() the loop
// runs, callable in a batch so a test can drive the table without waiting on frames.
window.__slag = {
  game,
  devices,
  flippers,
  render,
  step: (n = 1, draw = false) => {
    for (let i = 0; i < n; i += 1) update(STEP);
    if (draw) render();
  },
  launch: (speed = 1400) => launchBall(game, speed),
  held,
};

if (shot) {
  stageShot(shot, game, devices, createRandom(seed ^ 0xa11ce));
  render();
  requestAnimationFrame(() => {
    render();
    window.__shotReady = true;
  });
} else {
  resetGame(game);
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 10) {
      update(STEP);
      acc -= STEP;
      guard += 1;
    }
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
