// The table's working parts: three crucible bumpers, the ingot bank, the flywheel spinner, the
// saucer, the two ladle ramps and the slingshot faces. This file owns their state, the
// captures that swallow a ball, and the paint pass that shows them glowing or spent.
import { BUMPERS, INGOTS, SPINNER, SAUCER, RAMPS, ARC, ORBIT, rampPoint } from './table.js';
import { onHit } from './modes.js';

const TAU = Math.PI * 2;

export function createDevices() {
  return {
    bumpers: BUMPERS.map((b) => ({ ...b, flash: 0, cool: 0 })),
    bumperHits: [0, 0, 0],
    ingots: INGOTS.map((g, i) => ({ ...g, i, down: false, drop: 0, flash: 0, relight: 0 })),
    spinner: { ...SPINNER, angle: 0, vel: 0, flash: 0 },
    spinnerCool: 0,
    saucer: { ...SAUCER, glow: 0, spits: 0 },
    slingFlash: [0, 0],
    rampGlow: { left: 0, right: 0 },
  };
}

/** Timers and the spinner's freewheeling run-down. */
export function updateDevices(devices, dt, t) {
  for (const b of devices.bumpers) {
    b.flash = Math.max(0, b.flash - dt * 2.6);
    b.cool = Math.max(0, b.cool - dt);
  }
  for (const g of devices.ingots) {
    g.flash = Math.max(0, g.flash - dt * 2.2);
    g.relight = Math.max(0, g.relight - dt);
    if (g.down && g.drop < 1) g.drop = Math.min(1, g.drop + dt * 5);
  }
  const sp = devices.spinner;
  sp.angle += sp.vel * dt;
  sp.vel *= Math.pow(0.045, dt);
  if (sp.vel < 0.25) sp.vel = 0;
  sp.flash = Math.max(0, sp.flash - dt * 2.5);
  devices.spinnerCool = Math.max(0, devices.spinnerCool - dt);
  devices.saucer.glow += (devices.saucer.glow > 0 ? -1 : 0) * dt;
  devices.saucer.spits = devices.saucer.spits | 0;
  for (let i = 0; i < 2; i += 1) devices.slingFlash[i] = Math.max(0, devices.slingFlash[i] - dt * 3);
}

/** The standing ingots, as capsules the ball bounces off: each mouth reports its own slot. */
export function ingotSolids(devices) {
  const out = [];
  for (const g of devices.ingots) {
    if (g.down) continue;
    out.push({
      kind: 'seg', type: 'target', tag: g.i, r: g.w / 2 - 1, bounce: 0.5,
      ax: g.x + g.w / 2, ay: g.y + 2, bx: g.x + g.w / 2, by: g.y + g.h - 2,
    });
  }
  return out;
}

/** Bumper circles for the ball's collision pass. */
export function bumperSolids(devices) {
  return devices.bumpers;
}

function near(ball, p, r) {
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  return dx * dx + dy * dy < r * r;
}

/**
 * Everything that grabs a free ball: the two ramp scoops, the saucer mouth and the spinner's
 * wire. Returns true when the ball was taken out of ordinary play.
 */
export function captureBall(game, devices, ball, rng) {
  if (ball.mode !== 'free') return false;
  const speed = Math.hypot(ball.vx, ball.vy);

  for (const side of ['left', 'right']) {
    const scoop = RAMPS[side].scoop;
    if (near(ball, scoop, scoop.r + 3) && speed > 350) {
      ball.mode = 'ramp';
      ball.ramp = side;
      ball.t = 0;
      ball.vx = 0;
      ball.vy = 0;
      devices.rampGlow[side] = 1;
      onHit(game, 'ramp', {}, devices, rng);
      return true;
    }
  }

  if (near(ball, SAUCER, SAUCER.r + 2)) {
    ball.mode = 'saucer';
    ball.t = 0;
    ball.hold = 0.8;
    ball.x = SAUCER.x;
    ball.y = SAUCER.y;
    ball.vx = 0;
    ball.vy = 0;
    devices.saucer.glow = 1;
    onHit(game, 'saucer', {}, devices, rng);
    return true;
  }

  if (devices.spinnerCool <= 0 && near(ball, SPINNER, SPINNER.r + 5) && speed > 130) {
    devices.spinnerCool = 0.5;
    devices.spinner.vel += 16 + speed * 0.012;
    devices.spinner.flash = 1;
    ball.vx *= 0.94;
    ball.vy *= 0.94;
    onHit(game, 'spinner', {}, devices, rng);
    return true;
  }
  return false;
}

/** The scripted journeys: a ball riding a ladle ramp, or resting in the saucer before the kick. */
export function stepSpecial(ball, dt, devices) {
  if (ball.mode === 'orbit') {
    // The shot up the lane carries the ball into the top arc; from there it sweeps the orbit
    // rail on its own, so a launch always lands the ball in the playfield.
    ball.t += dt * (1.9 + 1.1 * (ball.power ?? 0.5));
    const k = Math.min(1, ball.t);
    const theta = ORBIT.from + (ORBIT.to - ORBIT.from) * k;
    ball.x = ARC.cx + ORBIT.radius * Math.cos(theta);
    ball.y = ARC.cy + ORBIT.radius * Math.sin(theta);
    if (ball.t >= 1) {
      // over the top of the arc: drop into the bumper field, harder on a full pull
      const power = ball.power ?? 0.5;
      ball.mode = 'free';
      ball.x = ARC.cx - 6;
      ball.y = ARC.cy - ORBIT.radius + 4;
      ball.vx = -40 + power * 70;
      ball.vy = 140 + power * 260;
    }
    return;
  }
  if (ball.mode === 'ramp') {
    ball.t += dt / 0.72;
    const path = rampPoint(RAMPS[ball.ramp], Math.min(1, ball.t));
    ball.x = path.x;
    ball.y = path.y;
    if (ball.t >= 1) {
      ball.mode = 'saucer';
      ball.t = 0;
      ball.hold = 0.8;
      ball.x = SAUCER.x;
      ball.y = SAUCER.y;
      return 'saucer';
    }
    return;
  }
  if (ball.mode === 'saucer') {
    ball.hold -= dt;
    ball.x = SAUCER.x;
    ball.y = SAUCER.y + 3;
    if (ball.hold <= 0) {
      const dir = devices.saucer.spits % 2 === 0 ? -1 : 1;
      devices.saucer.spits += 1;
      ball.mode = 'free';
      ball.x = SAUCER.x + dir * 8;
      ball.y = SAUCER.y + 18;
      ball.vx = 240 * dir;
      ball.vy = 420;
    }
  }
}

// ---- paint pass ----

function glowRing(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export function drawBumpers(ctx, devices, t) {
  for (const b of devices.bumpers) {
    const flash = b.flash;
    const pulse = 0.62 + Math.sin(t * 2.1 + b.x * 0.02) * 0.1 + flash * 0.5;

    // the heat it throws on the bed
    glowRing(ctx, b.x, b.y, b.r * (2.5 + flash * 0.9), '255,122,47', 0.16 + flash * 0.22);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(b.x + 4, b.y + 9, b.r * 1.02, b.r * 0.72, 0, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fill();
    ctx.restore();

    // cast-iron bowl
    const bowl = ctx.createRadialGradient(b.x - b.r * 0.45, b.y - b.r * 0.55, b.r * 0.1, b.x, b.y, b.r);
    bowl.addColorStop(0, '#6a747f');
    bowl.addColorStop(0.42, '#39414b');
    bowl.addColorStop(0.78, '#23272d');
    bowl.addColorStop(1, '#101317');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fillStyle = bowl;
    ctx.fill();

    // the molten pool in the bowl
    const core = ctx.createRadialGradient(b.x - b.r * 0.18, b.y - b.r * 0.2, b.r * 0.05, b.x, b.y, b.r * 0.66);
    core.addColorStop(0, `rgba(255,244,216,${0.55 + pulse * 0.45})`);
    core.addColorStop(0.3, `rgba(255,190,110,${0.45 + pulse * 0.5})`);
    core.addColorStop(0.68, `rgba(255,122,47,${0.3 + pulse * 0.45})`);
    core.addColorStop(1, 'rgba(96,32,6,0.9)');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.66, 0, TAU);
    ctx.fillStyle = core;
    ctx.fill();

    // rim: a lit lip at the top left, soot at the bottom right
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(196,208,220,0.5)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 1.5, Math.PI * 0.92, Math.PI * 1.86);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(8,10,12,0.75)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 1.5, Math.PI * -0.08, Math.PI * 0.86);
    ctx.stroke();

    // three studs on the rim
    for (let i = 0; i < 3; i += 1) {
      const a = t * 0.35 + (i * TAU) / 3;
      const sx = b.x + Math.cos(a) * (b.r - 5);
      const sy = b.y + Math.sin(a) * (b.r - 5);
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, TAU);
      ctx.fillStyle = 'rgba(200,212,224,0.35)';
      ctx.fill();
    }

    if (flash > 0.01) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 2 + (1 - flash) * 9, 0, TAU);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = `rgba(255,233,201,${flash * 0.85})`;
      ctx.stroke();
    }
  }
}

export function drawIngots(ctx, devices, t) {
  for (const g of devices.ingots) {
    const cx = g.x + g.w / 2;
    if (g.down) {
      // the empty slot in the rail
      ctx.beginPath();
      ctx.roundRect(g.x + 1, g.y + 6, g.w - 2, g.h - 10, 4);
      ctx.fillStyle = 'rgba(6,7,9,0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,132,145,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (g.relight > 0) {
        ctx.beginPath();
        ctx.roundRect(g.x + 1, g.y + 6, g.w - 2, g.h - 10, 4);
        ctx.strokeStyle = `rgba(255,150,70,${g.relight * 0.6})`;
        ctx.stroke();
      }
      continue;
    }
    const lift = 1 - g.drop;
    ctx.save();
    ctx.globalAlpha = lift;
    ctx.translate(0, g.drop * 10);
    // slot shadow
    ctx.beginPath();
    ctx.ellipse(cx + 2, g.y + g.h - 2, g.w * 0.6, 5, 0, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    // brass slug
    const body = ctx.createLinearGradient(g.x, g.y, g.x + g.w, g.y + g.h);
    body.addColorStop(0, '#ffe8b8');
    body.addColorStop(0.2, '#e0af58');
    body.addColorStop(0.5, '#b1802f');
    body.addColorStop(0.74, '#f0cc86');
    body.addColorStop(1, '#8a5f1f');
    ctx.beginPath();
    ctx.roundRect(g.x, g.y, g.w, g.h, 4);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,214,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(g.x + 2, g.y + g.h - 4);
    ctx.lineTo(g.x + 2, g.y + 4);
    ctx.lineTo(g.x + g.w - 3, g.y + 4);
    ctx.stroke();
    // stamped numeral
    ctx.fillStyle = 'rgba(40,26,6,0.8)';
    ctx.font = '700 11px "Bahnschrift", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(g.i + 1), cx, g.y + g.h / 2);
    ctx.restore();
    if (g.flash > 0) {
      ctx.beginPath();
      ctx.roundRect(g.x - 1, g.y - 1, g.w + 2, g.h + 2, 5);
      ctx.strokeStyle = `rgba(255,233,201,${g.flash * 0.9})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

export function drawSpinner(ctx, devices, t) {
  const s = devices.spinner;
  const spin = Math.min(1, s.vel / 16);
  glowRing(ctx, s.x, s.y, s.r * 2.6, '79,210,194', 0.08 + s.flash * 0.18 + spin * 0.05);

  // the two guide wires the wheel is slung between
  ctx.strokeStyle = 'rgba(160,174,190,0.5)';
  ctx.lineWidth = 1.6;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s.x + dir * s.span, s.y - s.r - 10);
    ctx.lineTo(s.x + dir * s.span, s.y + s.r + 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s.x + dir * s.span, s.y - s.r - 10, 2.2, 0, TAU);
    ctx.fillStyle = 'rgba(200,212,224,0.6)';
    ctx.fill();
  }

  ctx.save();
  ctx.translate(s.x, s.y);

  // the blurred disc of a wheel turning fast
  if (spin > 0.05) {
    const disc = ctx.createRadialGradient(0, 0, 2, 0, 0, s.r);
    disc.addColorStop(0, `rgba(232,194,122,${0.16 * spin})`);
    disc.addColorStop(1, `rgba(232,194,122,${0.04 * spin})`);
    ctx.beginPath();
    ctx.arc(0, 0, s.r, 0, TAU);
    ctx.fillStyle = disc;
    ctx.fill();
  }

  ctx.rotate(s.angle);
  // six fan blades
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * TAU) / 6);
    const g = ctx.createLinearGradient(0, 0, 0, -s.r);
    g.addColorStop(0, '#8a6426');
    g.addColorStop(0.55, '#d7ab5c');
    g.addColorStop(1, '#f0d9a8');
    ctx.beginPath();
    ctx.moveTo(-3.4, -6);
    ctx.lineTo(-6.4, -s.r + 3);
    ctx.lineTo(6.4, -s.r + 3);
    ctx.lineTo(3.4, -6);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,8,0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  // the tooth ring, so it reads as a wheel and not a badge
  ctx.beginPath();
  ctx.arc(0, 0, s.r, 0, TAU);
  ctx.strokeStyle = '#3a2c12';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,214,160,0.75)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let i = 0; i < 12; i += 1) {
    const a = (i * TAU) / 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (s.r + 1), Math.sin(a) * (s.r + 1));
    ctx.lineTo(Math.cos(a) * (s.r + 6), Math.sin(a) * (s.r + 6));
    ctx.strokeStyle = 'rgba(212,186,132,0.55)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // hub
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, TAU);
  const hub = ctx.createRadialGradient(-2, -2, 0.5, 0, 0, 6.2);
  hub.addColorStop(0, '#fff3d8');
  hub.addColorStop(0.5, '#c9973f');
  hub.addColorStop(1, '#4a3410');
  ctx.fillStyle = hub;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 2.1, 0, TAU);
  ctx.fillStyle = '#ff7a2f';
  ctx.fill();
  ctx.restore();
}

export function drawSaucer(ctx, devices, game, t) {
  const s = devices.saucer;
  const lit = Math.max(devices.saucer.glow, game.pour ? 1 : 0);
  glowRing(ctx, s.x, s.y, s.r * 2.8, '255,122,47', 0.12 + lit * 0.2 + Math.sin(t * 2.4) * 0.02);

  // brass collar: this is a target, not a drain
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r + 9, 0, TAU);
  const collar = ctx.createLinearGradient(s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r);
  collar.addColorStop(0, '#f0d9a8');
  collar.addColorStop(0.4, '#c9973f');
  collar.addColorStop(0.75, '#7d5a21');
  collar.addColorStop(1, '#3a2a0e');
  ctx.fillStyle = collar;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // the mouth: a dark well with a hot lip
  const g = ctx.createRadialGradient(s.x, s.y - 4, 2, s.x, s.y, s.r + 2);
  g.addColorStop(0, '#040507');
  g.addColorStop(0.62, '#141a1f');
  g.addColorStop(1, '#4b3320');
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r + 1, 0, TAU);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r + 1, 0, TAU);
  ctx.strokeStyle = `rgba(255,150,70,${0.5 + lit * 0.45})`;
  ctx.lineWidth = 2;
  ctx.stroke();

  // the molten ring inside the cup, brightest when the pour is lit
  const pool = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r - 2);
  pool.addColorStop(0, `rgba(255,233,201,${0.1 + lit * 0.35})`);
  pool.addColorStop(0.5, `rgba(255,122,47,${0.06 + lit * 0.25})`);
  pool.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r - 1, 0, TAU);
  ctx.fillStyle = pool;
  ctx.fill();
}

export function drawRamps(ctx, devices, game, t) {
  for (const side of ['left', 'right']) {
    const ramp = RAMPS[side];
    const glow = devices.rampGlow[side];
    const lit = game.pour ? 0.35 : 0;
    ctx.save();
    ctx.lineCap = 'round';

    // the drop shadow that lifts the band off the bed
    ctx.beginPath();
    ctx.moveTo(ramp.p0.x + 5, ramp.p0.y + 9);
    ctx.quadraticCurveTo(ramp.p1.x + 5, ramp.p1.y + 9, ramp.p2.x + 5, ramp.p2.y + 9);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 19;
    ctx.stroke();

    // the travelled surface
    ctx.beginPath();
    ctx.moveTo(ramp.p0.x, ramp.p0.y);
    ctx.quadraticCurveTo(ramp.p1.x, ramp.p1.y, ramp.p2.x, ramp.p2.y);
    const g = ctx.createLinearGradient(ramp.p0.x, ramp.p0.y, ramp.p2.x, ramp.p2.y);
    g.addColorStop(0, '#3d454f');
    g.addColorStop(0.45, '#4a545f');
    g.addColorStop(1, '#5a6572');
    ctx.strokeStyle = g;
    ctx.lineWidth = 15;
    ctx.stroke();

    // the hot centre line: this is where the ball runs
    ctx.beginPath();
    ctx.moveTo(ramp.p0.x, ramp.p0.y);
    ctx.quadraticCurveTo(ramp.p1.x, ramp.p1.y, ramp.p2.x, ramp.p2.y);
    ctx.strokeStyle = `rgba(255,170,90,${0.16 + glow * 0.4 + lit})`;
    ctx.lineWidth = 5;
    ctx.stroke();

    // the rails: bright brass on the inside, soot on the outside
    for (const [off, color, width] of [[-8.5, 'rgba(240,214,160,0.85)', 2.2], [8.5, 'rgba(8,10,12,0.95)', 2.6]]) {
      ctx.beginPath();
      ctx.moveTo(ramp.p0.x, ramp.p0.y + off);
      ctx.quadraticCurveTo(ramp.p1.x, ramp.p1.y + off, ramp.p2.x, ramp.p2.y + off);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    // the scoop mouth at the foot of the ramp
    ctx.beginPath();
    ctx.ellipse(ramp.scoop.x, ramp.scoop.y, ramp.scoop.r + 3, ramp.scoop.r + 1, 0, 0, TAU);
    const collar = ctx.createLinearGradient(ramp.scoop.x - 20, ramp.scoop.y - 20, ramp.scoop.x + 20, ramp.scoop.y + 20);
    collar.addColorStop(0, '#f0d9a8');
    collar.addColorStop(0.5, '#c9973f');
    collar.addColorStop(1, '#5a4014');
    ctx.fillStyle = collar;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ramp.scoop.x, ramp.scoop.y, ramp.scoop.r - 1, ramp.scoop.r - 3, 0, 0, TAU);
    ctx.fillStyle = '#050608';
    ctx.fill();
    // an arrow in the mouth, pointing up the ramp
    ctx.save();
    ctx.translate(ramp.scoop.x, ramp.scoop.y);
    const toP1 = Math.atan2(ramp.p1.y - ramp.p0.y, ramp.p1.x - ramp.p0.x);
    ctx.rotate(toP1 + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(5, 4);
    ctx.lineTo(-5, 4);
    ctx.closePath();
    ctx.fillStyle = `rgba(255,190,120,${0.55 + glow * 0.4})`;
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }
}
