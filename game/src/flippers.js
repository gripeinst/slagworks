// The two flippers: brass paddles that swing on a pivot, snap up in about eighty milliseconds
// and carry their tip speed into the ball. Each one reports its sweep as a capsule the ball
// collides with, so a ball caught off the tip is thrown harder than one caught at the base.
import { FLIPPERS } from './table.js';

const SWING = 26; // radians a second: a full snap in a little over 70 ms
const DEG = Math.PI / 180;

export function createFlippers() {
  const make = (spec) => ({
    spec,
    angle: spec.rest * DEG,
    target: spec.rest * DEG,
    omega: 0,
    glow: 0,
  });
  return { left: make(FLIPPERS.left), right: make(FLIPPERS.right) };
}

export function updateFlippers(flippers, dt, pressedLeft, pressedRight) {
  for (const key of ['left', 'right']) {
    const f = flippers[key];
    const want = (key === 'left' ? pressedLeft : pressedRight) ? f.spec.up : f.spec.rest;
    f.target = want * DEG;
    const before = f.angle;
    const step = SWING * dt;
    if (Math.abs(f.target - f.angle) <= step) f.angle = f.target;
    else f.angle += Math.sign(f.target - f.angle) * step;
    f.omega = (f.angle - before) / dt;
    f.glow = Math.max(0, f.glow - dt * 3.4);
  }
}

/** The capsule each flipper presents this frame, with the speed of the surface at its tip. */
export function flipperCapsules(flippers) {
  const out = [];
  for (const key of ['left', 'right']) {
    const f = flippers[key];
    const { px, py, len, r } = f.spec;
    const tx = px + Math.cos(f.angle) * len;
    const ty = py + Math.sin(f.angle) * len;
    // The pivot is the lever's base: ball.js turns this omega into a surface speed at whatever
    // point the ball touches, so a ball caught on the tip is thrown appreciably harder.
    out.push({ key, ax: px, ay: py, bx: tx, by: ty, r, bounce: 0.34, omega: f.omega });
  }
  return out;
}

/** Pivot, tip and the paddle's outline at an angle, for the paint pass. */
export function flipperShape(spec, angle) {
  const { px, py, len, r } = spec;
  const tx = px + Math.cos(angle) * len;
  const ty = py + Math.sin(angle) * len;
  return { px, py, tx, ty, r };
}

/** One tapered brass paddle: a bright top edge, a rubber face and a cast base at the pivot. */
function drawPaddle(ctx, f) {
  const { px, py, len } = f.spec;
  const glow = f.glow;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(f.angle);

  // the shadow it casts on the bed
  ctx.save();
  ctx.translate(3, 6);
  ctx.beginPath();
  ctx.moveTo(len, -5);
  ctx.lineTo(18, -9.5);
  ctx.quadraticCurveTo(-2, -10.5, -10, 0);
  ctx.quadraticCurveTo(-2, 10.5, 18, 9.5);
  ctx.lineTo(len, 5);
  ctx.arc(len, 0, 5, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  ctx.restore();

  // the body
  ctx.beginPath();
  ctx.moveTo(len, -5);
  ctx.lineTo(18, -9.5);
  ctx.quadraticCurveTo(-2, -10.5, -10, 0);
  ctx.quadraticCurveTo(-2, 10.5, 18, 9.5);
  ctx.lineTo(len, 5);
  ctx.arc(len, 0, 5, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -10, 0, 10);
  g.addColorStop(0, '#f6dca6');
  g.addColorStop(0.28, '#d3a352');
  g.addColorStop(0.55, '#9a6c25');
  g.addColorStop(0.82, '#6a4717');
  g.addColorStop(1, '#3a260a');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,238,200,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // rubber on the striking face
  ctx.beginPath();
  ctx.moveTo(len - 1.5, -4.6);
  ctx.lineTo(20, -8.8);
  ctx.quadraticCurveTo(2, -9.6, -6.5, 0);
  ctx.quadraticCurveTo(2, 9.6, 20, 8.8);
  ctx.lineTo(len - 1.5, 4.6);
  ctx.strokeStyle = 'rgba(24,28,33,0.85)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // cast pivot boss
  ctx.beginPath();
  ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
  const boss = ctx.createRadialGradient(-2, -2, 0.5, 0, 0, 6.4);
  boss.addColorStop(0, '#cfd8e2');
  boss.addColorStop(0.6, '#6d7784');
  boss.addColorStop(1, '#242a30');
  ctx.fillStyle = boss;
  ctx.fill();

  if (glow > 0.01) {
    ctx.beginPath();
    ctx.moveTo(len, -5);
    ctx.lineTo(18, -9.5);
    ctx.quadraticCurveTo(-2, -10.5, -10, 0);
    ctx.quadraticCurveTo(-2, 10.5, 18, 9.5);
    ctx.lineTo(len, 5);
    ctx.strokeStyle = `rgba(255,233,201,${glow * 0.7})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFlippers(ctx, flippers) {
  drawPaddle(ctx, flippers.left);
  drawPaddle(ctx, flippers.right);
}
