// The painted table, drawn once into an offscreen canvas: soot, brushed steel, the framed
// playfield, its mill markings, the insert bezels and the three panels' plates. Everything
// that moves is drawn later by devices.js, flippers.js and ui.js on top of this bed.
import { ARC, PLAY, LANE, INGOTS } from './table.js';

const TAU = Math.PI * 2;

export const PALETTE = {
  soot: '#0b0c0e',
  iron: '#23272d',
  steel: '#39414b',
  edge: '#565f6b',
  brass: '#c9973f',
  brassBright: '#e8c27a',
  patina: '#6c7a5a',
  molten: '#ff7a2f',
  whiteHot: '#ffe9c9',
  teal: '#4fd2c2',
  paper: '#e9e4d6',
};

/** The inserts whose glass lights during play: ui.js reads these boxes. */
export const INSERTS = {
  pour: { x: 640, y: 214, w: 76, h: 19, label: 'POUR' },
  tapout: { x: 640, y: 512, w: 104, h: 21, label: 'TAP OUT' },
};

function plate(ctx, x, y, w, h, r, top, bottom) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

function bolts(ctx, points, r = 3.4) {
  for (const [x, y] of points) {
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, 0.5, x, y, r);
    g.addColorStop(0, '#8d97a3');
    g.addColorStop(0.6, '#4a525c');
    g.addColorStop(1, '#1b2026');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r + 0.8, 0, TAU);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/** Faint brushed-steel grain over a region. Deterministic: the same seed, the same streaks. */
function grain(ctx, rng, x0, y0, w, h, count, alpha) {
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const x = x0 + rng.next() * w;
    const y = y0 + rng.next() * h;
    const len = 6 + rng.next() * 46;
    const a = alpha * (0.25 + rng.next() * 0.75);
    ctx.strokeStyle = rng.next() > 0.45 ? `rgba(255,255,255,${a * 0.5})` : `rgba(0,0,0,${a})`;
    ctx.lineWidth = 0.6 + rng.next() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

/** A painted window into the cast house: a ladle pouring into a mold, sparks off the stream. */
function castHouse(ctx, x, y, w, h) {
  ctx.save();
  // the window frame
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fillStyle = '#0a0c0e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,151,63,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 6);
  ctx.clip();

  // the shop floor: hot at the left, soot to the right
  const floor = ctx.createLinearGradient(x, y, x + w, y + h);
  floor.addColorStop(0, '#2a1608');
  floor.addColorStop(0.42, '#14171b');
  floor.addColorStop(1, '#0a0c0e');
  ctx.fillStyle = floor;
  ctx.fillRect(x, y, w, h);

  // furnace mouth, left
  const mouth = ctx.createRadialGradient(x + 56, y + 86, 4, x + 56, y + 86, 62);
  mouth.addColorStop(0, 'rgba(255,233,201,0.95)');
  mouth.addColorStop(0.35, 'rgba(255,122,47,0.75)');
  mouth.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = mouth;
  ctx.fillRect(x, y + 24, 150, 110);
  ctx.beginPath();
  ctx.moveTo(x + 24, y + h - 12);
  ctx.lineTo(x + 24, y + 74);
  ctx.quadraticCurveTo(x + 56, y + 46, x + 88, y + 74);
  ctx.lineTo(x + 88, y + h - 12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(8,9,11,0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,140,60,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // the ladle, tipping at the right
  ctx.beginPath();
  ctx.moveTo(x + w - 96, y + 30);
  ctx.lineTo(x + w - 26, y + 40);
  ctx.lineTo(x + w - 34, y + 74);
  ctx.quadraticCurveTo(x + w - 62, y + 84, x + w - 92, y + 66);
  ctx.closePath();
  ctx.fillStyle = '#1b2026';
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,163,178,0.4)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // the pour
  const pour = ctx.createLinearGradient(0, y + 40, 0, y + h);
  pour.addColorStop(0, 'rgba(255,244,214,0.95)');
  pour.addColorStop(0.4, 'rgba(255,170,80,0.85)');
  pour.addColorStop(1, 'rgba(255,110,40,0.15)');
  ctx.beginPath();
  ctx.moveTo(x + w - 62, y + 62);
  ctx.lineTo(x + w - 54, y + 62);
  ctx.lineTo(x + w - 46, y + h - 10);
  ctx.lineTo(x + w - 58, y + h - 10);
  ctx.closePath();
  ctx.fillStyle = pour;
  ctx.fill();
  // the pool it lands in
  const pool = ctx.createRadialGradient(x + w - 52, y + h - 12, 2, x + w - 52, y + h - 12, 46);
  pool.addColorStop(0, 'rgba(255,240,205,0.95)');
  pool.addColorStop(0.4, 'rgba(255,140,60,0.6)');
  pool.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(x + w - 52, y + h - 10, 52, 20, 0, 0, TAU);
  ctx.fill();

  // sparks off the stream
  for (let i = 0; i < 22; i += 1) {
    const r = Math.sin(i * 12.9898) * 0.5 + 0.5;
    const a = (i * 2.399) % TAU;
    const d = 12 + r * 44;
    ctx.beginPath();
    ctx.arc(x + w - 56 + Math.cos(a) * d, y + h - 24 + Math.sin(a) * d * 0.6, 0.9 + r * 1.3, 0, TAU);
    ctx.fillStyle = `rgba(255,${180 + Math.floor(r * 60)},${120 + Math.floor(r * 80)},${0.25 + r * 0.5})`;
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.font = '600 11px "Bahnschrift", "Arial Narrow", sans-serif';
  ctx.letterSpacing = '2.5px';
  ctx.fillStyle = 'rgba(233,228,214,0.35)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAPPING FLOOR', x + 2, y + h + 12);
  ctx.restore();
}

/** Heat haze rising from the two lower corners; a slow, soft, orange bloom. */
function heatHaze(ctx, x, y, w, h, strength) {
  const g = ctx.createRadialGradient(x, y, 10, x, y, w);
  g.addColorStop(0, `rgba(255,122,47,${strength})`);
  g.addColorStop(0.45, `rgba(255,90,30,${strength * 0.35})`);
  g.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, TAU);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

/**
 * Paint the whole static bed into `ctx` (a 1280x720 canvas). Called once at boot and again when
 * the table has to be rebuilt; nothing here depends on the score.
 */
export function paintTable(ctx, rng) {
  // ---- backdrop: the shop floor at night
  ctx.fillStyle = '#07080a';
  ctx.fillRect(0, 0, 1280, 720);
  const wash = ctx.createRadialGradient(640, 300, 40, 640, 380, 780);
  wash.addColorStop(0, 'rgba(74,86,100,0.22)');
  wash.addColorStop(0.55, 'rgba(38,44,52,0.12)');
  wash.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1280, 720);
  grain(ctx, rng, 0, 0, 1280, 720, 260, 0.05);

  heatHaze(ctx, 210, 700, 300, 190, 0.1);
  heatHaze(ctx, 1070, 700, 300, 190, 0.08);

  // ---- the two side plates
  for (const [x, w] of [[30, 330], [920, 330]]) {
    plate(ctx, x, 30, w, 660, 14, '#2b3138', '#161a1f');
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 1, 31, w - 2, 658, 13);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150,164,180,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 4, 34, w - 8, 652, 11);
    ctx.stroke();
    grain(ctx, rng, x + 6, 36, w - 12, 648, 120, 0.045);
    bolts(ctx, [
      [x + 14, 44], [x + w - 14, 44], [x + 14, 676], [x + w - 14, 676],
      [x + w / 2, 44], [x + w / 2, 676],
    ]);
  }

  // ---- table frame
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(366, 16, 548, 690, 26);
  const frame = ctx.createLinearGradient(366, 16, 914, 706);
  frame.addColorStop(0, '#7b8694');
  frame.addColorStop(0.18, '#3d454f');
  frame.addColorStop(0.5, '#262b31');
  frame.addColorStop(0.82, '#454d57');
  frame.addColorStop(1, '#171a1e');
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  // bright lip along the top of the frame
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(369, 19, 542, 684, 24);
  ctx.strokeStyle = 'rgba(226,236,246,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // ---- playfield bed
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(PLAY.x0, PLAY.y1);
  ctx.lineTo(PLAY.x0, ARC.cy);
  ctx.arc(ARC.cx, ARC.cy, ARC.r, Math.PI, TAU);
  ctx.lineTo(PLAY.x1, PLAY.y1);
  ctx.closePath();
  const bed = ctx.createLinearGradient(PLAY.x0, PLAY.y0, PLAY.x1, PLAY.y1);
  bed.addColorStop(0, '#252b33');
  bed.addColorStop(0.42, '#1b2027');
  bed.addColorStop(1, '#121619');
  ctx.fillStyle = bed;
  ctx.fill();
  ctx.clip();

  // furnace light from the top of the arc
  const bloom = ctx.createRadialGradient(640, 120, 20, 640, 250, 420);
  bloom.addColorStop(0, 'rgba(255,140,60,0.13)');
  bloom.addColorStop(0.6, 'rgba(255,110,40,0.03)');
  bloom.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(PLAY.x0, PLAY.y0, 520, 500);

  // steel plate seams and grain
  grain(ctx, rng, PLAY.x0, PLAY.y0, 520, 660, 220, 0.055);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (const y of [236, 402, 566]) {
    ctx.beginPath();
    ctx.moveTo(PLAY.x0, y);
    ctx.lineTo(PLAY.x1, y);
    ctx.stroke();
  }

  // a huge, faded stencil of the works behind the bumpers
  ctx.save();
  ctx.translate(640, 300);
  ctx.rotate(-0.02);
  ctx.font = '800 88px "Bahnschrift", "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(201,151,63,0.045)';
  ctx.fillText('SLAGWORKS', 0, 0);
  ctx.restore();

  // lane markings: the orbit arrows down each side, painted, not lit
  const arrow = (x, y, angle) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(9, 4);
    ctx.lineTo(0, 0);
    ctx.lineTo(-9, 4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(232,194,122,0.16)';
    ctx.fill();
    ctx.restore();
  };
  arrow(404, 380, 0.12);
  arrow(404, 620, 0.2);
  arrow(876, 380, -0.12);

  // the orbit rail: the lane's track over the top of the arc, painted so the launch path reads
  ctx.save();
  ctx.beginPath();
  ctx.arc(ARC.cx, ARC.cy, ARC.r - 16, Math.PI * 0.02, Math.PI * 0.98);
  ctx.strokeStyle = 'rgba(201,151,63,0.22)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ARC.cx, ARC.cy, ARC.r - 16, Math.PI * 0.02, Math.PI * 0.98);
  ctx.strokeStyle = 'rgba(240,214,160,0.3)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * (0.04 + i * 0.092);
    const x = ARC.cx + Math.cos(a) * (ARC.r - 16);
    const y = ARC.cy + Math.sin(a) * (ARC.r - 16);
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, TAU);
    ctx.fillStyle = 'rgba(240,214,160,0.35)';
    ctx.fill();
  }
  ctx.restore();

  // ingot bank rail: a painted brass bed under the slugs
  ctx.beginPath();
  ctx.roundRect(INGOTS[0].x - 10, INGOTS[0].y + 8, INGOTS[4].x + INGOTS[4].w - INGOTS[0].x + 20, 36, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,151,63,0.28)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // apron: two steel cheeks with the drain between them
  const apron = (x0, x1, mirror) => {
    const g = ctx.createLinearGradient(0, 650, 0, 692);
    g.addColorStop(0, '#4b535d');
    g.addColorStop(0.35, '#2a3037');
    g.addColorStop(1, '#14181c');
    ctx.beginPath();
    ctx.moveTo(x0, 692);
    ctx.lineTo(x0, 668);
    ctx.lineTo(x0 + (mirror ? 46 : 18), 648);
    ctx.lineTo(x1 - (mirror ? 18 : 46), 648);
    ctx.lineTo(x1, 668);
    ctx.lineTo(x1, 692);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };
  apron(380, 598, false);
  apron(682, 900, true);

  // the drain chute
  const chute = ctx.createLinearGradient(0, 640, 0, 700);
  chute.addColorStop(0, 'rgba(0,0,0,0.2)');
  chute.addColorStop(0.5, '#040506');
  chute.addColorStop(1, 'rgba(0,0,0,0.9)');
  ctx.beginPath();
  ctx.moveTo(596, 640);
  ctx.lineTo(684, 640);
  ctx.lineTo(676, 700);
  ctx.lineTo(604, 700);
  ctx.closePath();
  ctx.fillStyle = chute;
  ctx.fill();
  // hazard chevrons at the chute mouth
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(596, 640);
  ctx.lineTo(684, 640);
  ctx.lineTo(676, 700);
  ctx.lineTo(604, 700);
  ctx.closePath();
  ctx.clip();
  for (let i = -2; i < 8; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(201,151,63,0.16)' : 'rgba(0,0,0,0.1)';
    ctx.beginPath();
    ctx.moveTo(590 + i * 16, 700);
    ctx.lineTo(600 + i * 16, 640);
    ctx.lineTo(608 + i * 16, 640);
    ctx.lineTo(598 + i * 16, 700);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // the drain, named, so a glance knows what the gap is
  ctx.save();
  ctx.font = '700 12px "Bahnschrift", "Arial Narrow", sans-serif';
  ctx.letterSpacing = '4px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,90,60,0.75)';
  ctx.fillText('DRAIN', 640, 656);
  ctx.restore();

  // shooter lane bed and the plunger's tube
  ctx.beginPath();
  ctx.roundRect(LANE.x0 + 2, LANE.top, LANE.x1 - LANE.x0 - 4, 690 - LANE.top, 6);
  const laneG = ctx.createLinearGradient(LANE.x0, 0, LANE.x1, 0);
  laneG.addColorStop(0, '#0e1216');
  laneG.addColorStop(0.35, '#242b33');
  laneG.addColorStop(0.75, '#161b20');
  laneG.addColorStop(1, '#07090b');
  ctx.fillStyle = laneG;
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,164,180,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // a warm strip down the lane, so the chrome ball has something to sit against
  const laneGlow = ctx.createLinearGradient(0, 690, 0, LANE.top);
  laneGlow.addColorStop(0, 'rgba(255,140,60,0.16)');
  laneGlow.addColorStop(0.7, 'rgba(255,140,60,0.05)');
  laneGlow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = laneGlow;
  ctx.fillRect(LANE.x0 + 3, LANE.top, LANE.x1 - LANE.x0 - 6, 690 - LANE.top);

  // insert bezels: dark glass in a brass ring, unlit until ui.js lights them
  for (const key of Object.keys(INSERTS)) {
    const ins = INSERTS[key];
    ctx.beginPath();
    ctx.roundRect(ins.x - ins.w / 2, ins.y - ins.h / 2, ins.w, ins.h, ins.h / 2);
    ctx.fillStyle = 'rgba(8,10,12,0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,151,63,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // vignette, still inside the playfield clip
  const vig = ctx.createRadialGradient(640, 360, 230, 640, 380, 660);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(PLAY.x0, PLAY.y0, 520, 660);
  ctx.restore();

  // ---- the mill at the bottom of the score panel
  castHouse(ctx, 52, 462, 286, 118);

  // ---- shared static panel text (labels that never change)
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(233,228,214,0.5)';
  ctx.font = '600 13px "Bahnschrift", "Arial Narrow", sans-serif';
  ctx.letterSpacing = '3px';
  ctx.textAlign = 'left';
  ctx.fillText('SHIFT LOG', 948, 92);
  ctx.fillText('CONTROLS', 948, 560);
  ctx.restore();

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(233,228,214,0.42)';
  ctx.font = '600 13px "Bahnschrift", "Arial Narrow", sans-serif';
  ctx.letterSpacing = '3px';
  ctx.fillText('FURNACE 4', 54, 92);
  ctx.restore();

  // rules card down the right panel
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '600 15px "Bahnschrift", "Arial Narrow", sans-serif';
  const rows = [
    ['CRUCIBLE', '500'],
    ['INGOT', '750'],
    ['LADLE RAMP', '2,500'],
    ['SAUCER', '1,000'],
    ['FLYWHEEL', '100/REV'],
    ['3 SAUCER HITS', 'TAP OUT'],
  ];
  let ry = 594;
  for (const [a, b] of rows) {
    ctx.fillStyle = 'rgba(233,228,214,0.55)';
    ctx.fillText(a, 948, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(232,194,122,0.85)';
    ctx.fillText(b, 1222, ry);
    ctx.textAlign = 'left';
    ry += 21;
  }
  ctx.restore();
}
