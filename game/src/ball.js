// The ball: gravity down the tilted playfield, circle-versus-segment bounces with a little
// tangential rub, and the capsule test the flippers use to throw it. Stepped in four
// sub-steps so a fast ball never tunnels through a rail.
import { BALL } from './table.js';

const SUBS = 4;
const RUB = 0.06;

export function createBall(x, y, vx = 0, vy = 0) {
  return { x, y, vx, vy, r: BALL.r, live: true, mode: 'free', t: 0, trail: [], ramp: null, calm: 0 };
}

/** Closest point to (px,py) on the segment a-b. */
function closest(ax, ay, bx, by, px, py) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return { x: ax + dx * t, y: ay + dy * t, t };
}

/**
 * Push the ball out of one solid and bounce it. Returns true when it touched. `svx/svy` is the
 * surface's own speed at the contact (a flipper throws the ball with its tip).
 */
function resolveCircle(ball, cx, cy, radius, bounce, svx = 0, svy = 0) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const min = radius + ball.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return false;
  const d = Math.sqrt(d2) || 0.0001;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = cx + nx * min;
  ball.y = cy + ny * min;
  throwOut(ball, nx, ny, bounce, svx, svy);
  return true;
}

function resolveSegment(ball, ax, ay, bx, by, radius, bounce, svx = 0, svy = 0) {
  const p = closest(ax, ay, bx, by, ball.x, ball.y);
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const min = radius + ball.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return null;
  const d = Math.sqrt(d2) || 0.0001;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = p.x + nx * min;
  ball.y = p.y + ny * min;
  throwOut(ball, nx, ny, bounce, svx, svy);
  return { nx, ny };
}

/** Reflect about the surface normal, relative to the surface's own motion. */
function throwOut(ball, nx, ny, bounce, svx, svy) {
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return;
  const j = -(1 + bounce) * vn;
  const tx = -ny;
  const ty = nx;
  const vt = rvx * tx + rvy * ty;
  ball.vx += nx * j - tx * vt * RUB;
  ball.vy += ny * j - ty * vt * RUB;
}

/**
 * Advance one ball. `solids` is assembled each frame: static segments and posts, the bumper
 * circles, and the flippers as capsules with their tip speed. `emit(kind, data)` reports hits.
 */
export function stepBall(ball, dt, solids, emit) {
  if (!ball.live || ball.mode !== 'free') return;
  const h = dt / SUBS;
  for (let s = 0; s < SUBS; s += 1) {
    ball.vy += BALL.gravity * h;
    ball.vx *= BALL.drag;
    ball.vy *= BALL.drag;
    const sp = Math.hypot(ball.vx, ball.vy);
    if (sp > BALL.maxSpeed) {
      ball.vx = (ball.vx / sp) * BALL.maxSpeed;
      ball.vy = (ball.vy / sp) * BALL.maxSpeed;
    }
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;

    for (const seg of solids.segs) {
      const reach = seg.r ?? 3;
      const hit = resolveSegment(ball, seg.ax, seg.ay, seg.bx, seg.by, reach, seg.bounce);
      if (hit) {
        if (seg.type === 'sling') {
          // the rubber fires along the face's own normal, back into the table
          ball.vx += hit.nx * 320;
          ball.vy += hit.ny * 320;
        }
        emit(seg.type, seg);
      }
    }

    for (const post of solids.posts) {
      if (resolveCircle(ball, post.x, post.y, post.r, 0.5)) emit('wall', 'post');
    }

    for (const b of solids.bumpers) {
      const before = Math.hypot(ball.vx, ball.vy);
      if (resolveCircle(ball, b.x, b.y, b.r + 4, 0.42)) {
        const dx = ball.x - b.x;
        const dy = ball.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        const kick = 380 + before * 0.25;
        ball.vx += (dx / d) * kick;
        ball.vy += (dy / d) * kick;
        emit('bumper', b);
      }
    }

    for (const cap of solids.capsules) {
      if (resolveCapsule(ball, cap)) emit('flipper', cap);
    }
  }
}

/**
 * A flipper's capsule, with the speed of the point the ball actually touched: omega crossed with
 * the lever arm from the pivot, so the tip throws harder than the base.
 */
function resolveCapsule(ball, cap) {
  const p = closest(cap.ax, cap.ay, cap.bx, cap.by, ball.x, ball.y);
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const min = cap.r + ball.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return false;
  const d = Math.sqrt(d2) || 0.0001;
  const nx = dx / d;
  const ny = dy / d;
  const rx = p.x - cap.ax;
  const ry = p.y - cap.ay;
  const svx = -cap.omega * ry;
  const svy = cap.omega * rx;
  ball.x = p.x + nx * min;
  ball.y = p.y + ny * min;
  throwOut(ball, nx, ny, cap.bounce, svx, svy);
  return true;
}

/** A short trail for the paint pass; the newest point is first. */
export function trailBall(ball) {
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 11) ball.trail.shift();
}
