// The table: every wall, post, target and capture point of the Slagworks playfield in the
// logical 1280x720 space, plus the collider list the ball runs against. Nothing here draws;
// paint.js, devices.js and flippers.js read the same numbers, so art and physics agree.

export const VIEW = { w: 1280, h: 720 };

/** The playfield's inner rectangle: below the arc, between the side walls. */
export const PLAY = { x0: 380, y0: 30, x1: 900, y1: 690 };

/** The rounded top: a half circle centred low enough to give the shooter lane its sweep. */
export const ARC = { cx: 640, cy: 290, r: 260 };

/** The shooter lane up the right edge, its divider and the plunger floor. */
export const LANE = { x0: 858, x1: 900, top: 262, floor: 618, rest: 606, plungerX: 879 };

/** Ball constants: radius, the table's tilt (gravity down the screen) and its speed limits. */
export const BALL = { r: 10, gravity: 1500, drag: 0.9994, maxSpeed: 2300 };

/** Three crucible bumpers in the upper third. */
export const BUMPERS = [
  { x: 560, y: 250, r: 33 },
  { x: 720, y: 250, r: 33 },
  { x: 640, y: 344, r: 33 },
];

/** Five brass ingot drop targets on the centre line, under the crucibles. */
export const INGOTS = Array.from({ length: 5 }, (_, i) => ({ x: 560 + i * 27, y: 430, w: 22, h: 40 }));

/** The flywheel spinner, mid right. */
export const SPINNER = { x: 772, y: 430, r: 23, span: 34 };

/** The shared saucer the two ladle ramps feed, at the top of the arc. */
export const SAUCER = { x: 640, y: 152, r: 18 };

export const FLIPPERS = {
  left: { px: 548, py: 606, len: 86, rest: 32, up: -30, r: 7.5, side: -1 },
  right: { px: 732, py: 606, len: 86, rest: 148, up: 210, r: 7.5, side: 1 },
};

/** The two ladle ramps: a raised band from a scoop on the playfield up to the saucer. */
export const RAMPS = {
  left: { p0: { x: 500, y: 430 }, p1: { x: 468, y: 292 }, p2: { x: 600, y: 190 }, scoop: { x: 500, y: 430, r: 17 } },
  right: { p0: { x: 780, y: 430 }, p1: { x: 812, y: 292 }, p2: { x: 680, y: 190 }, scoop: { x: 780, y: 430, r: 17 } },
};

/** Quadratic point on a ramp band, t in 0..1: the path a captured ball rides. */
export function rampPoint(ramp, t) {
  const u = 1 - t;
  return {
    x: u * u * ramp.p0.x + 2 * u * t * ramp.p1.x + t * t * ramp.p2.x,
    y: u * u * ramp.p0.y + 2 * u * t * ramp.p1.y + t * t * ramp.p2.y,
  };
}

/** The gutter that swallows a ball: below the apron, across the middle. */
export const DRAIN_Y = 700;

/**
 * Every solid in the table, as segments and circles the ball bounces off. `type` names what a
 * hit means: a plain wall, a kicking slingshot face, or a dead post.
 */
export function buildColliders() {
  const segs = [];
  const seg = (ax, ay, bx, by, type = 'wall', bounce = 0.52) => segs.push({ kind: 'seg', ax, ay, bx, by, type, bounce });

  // The top arc, flat-faced enough to collide cleanly.
  const steps = 44;
  for (let i = 0; i < steps; i += 1) {
    const a0 = Math.PI + (i / steps) * Math.PI;
    const a1 = Math.PI + ((i + 1) / steps) * Math.PI;
    seg(
      ARC.cx + ARC.r * Math.cos(a0), ARC.cy + ARC.r * Math.sin(a0),
      ARC.cx + ARC.r * Math.cos(a1), ARC.cy + ARC.r * Math.sin(a1),
      'wall', 0.5,
    );
  }

  // Side walls down from where the arc meets them.
  seg(PLAY.x0, ARC.cy, PLAY.x0, PLAY.y1);
  seg(PLAY.x1, ARC.cy, PLAY.x1, PLAY.y1);

  // The shooter lane's divider and the plunger it rests on.
  seg(LANE.x0, LANE.top, LANE.x0, PLAY.y1, 'wall', 0.44);
  seg(LANE.x0, LANE.floor, LANE.x1, LANE.floor, 'wall', 0.05);

  // Slingshots above each flipper: the face throws the ball back up the table.
  seg(452, 486, 497, 560, 'sling', 1.02);
  seg(828, 486, 783, 560, 'sling', 1.02);

  // Inlane rails: they funnel a ball onto the flipper and leave an outlane beside the wall.
  seg(410, 570, 506, 616, 'wall', 0.4);
  seg(842, 570, 748, 616, 'wall', 0.4);

  const posts = [];
  return { segs, posts };
}

/** Where the launcher leaves the ball and how hard the plunger can throw it. */
export const LAUNCH = { min: 1080, max: 1880, chargeRate: 1.55 };

/** The lane exit: the shot up the lane carries the ball to the top of the arc, then it drops in. */
export const ORBIT = { from: 0, to: -0.5 * Math.PI, radius: ARC.r - 10, triggerY: 320 };

