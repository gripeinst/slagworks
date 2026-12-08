// The two side panels and everything written on them: the score, the ball count, the
// multiplier, the shift log's lamp rows, the insert glass over the playfield, the banner that
// names a mode and the shift board that ends the game.
import { INSERTS, PALETTE } from './paint.js';
import { INGOTS } from './table.js';

const TAU = Math.PI * 2;
const SANS = '"Bahnschrift", "Arial Narrow", "Segoe UI", sans-serif';
const MONO = '"Consolas", "Menlo", "Courier New", monospace';

const fmt = (n) => n.toLocaleString('en-US');

function label(ctx, text, x, y, size, color, align = 'left', spacing = 2) {
  ctx.font = `700 ${size}px ${SANS}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(text, x, y);
  ctx.letterSpacing = '0px';
}

/** A brass lamp: lit glass, its filament and the heat it throws. */
function lamp(ctx, x, y, r, on, color = '255,150,70') {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.5, x, y, r);
  if (on) {
    g.addColorStop(0, '#fff6e2');
    g.addColorStop(0.45, `rgba(${color},0.95)`);
    g.addColorStop(1, `rgba(${color},0.35)`);
  } else {
    g.addColorStop(0, '#2b3138');
    g.addColorStop(0.7, '#171b20');
    g.addColorStop(1, '#0a0c0e');
  }
  if (on) {
    const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.6);
    halo.addColorStop(0, `rgba(${color},0.35)`);
    halo.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.6, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = on ? 'rgba(255,240,210,0.9)' : 'rgba(201,151,63,0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

/** The insert glass over the playfield, lit in the mode colour. */
export function drawInserts(ctx, game, t) {
  const pulse = 0.75 + Math.sin(t * 6) * 0.25;
  const lit = (key, on, color) => {
    const ins = INSERTS[key];
    if (!on) return;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ins.x - ins.w / 2, ins.y - ins.h / 2, ins.w, ins.h, ins.h / 2);
    const g = ctx.createLinearGradient(ins.x, ins.y - ins.h / 2, ins.x, ins.y + ins.h / 2);
    g.addColorStop(0, `rgba(${color},${0.35 + pulse * 0.2})`);
    g.addColorStop(1, `rgba(${color},0.95)`);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = `rgba(${color},0.85)`;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = `rgba(${color},0.9)`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.font = `800 11px ${SANS}`;
    ctx.letterSpacing = '1.5px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(20,14,6,0.9)';
    ctx.fillText(ins.label, ins.x, ins.y + 0.5);
    ctx.restore();
  };
  lit('pour', game.pour, '255,170,90');
  lit('tapout', game.tapOut || game.tapOutFlash > 0, '79,210,194');

  // the insert word when dark, so the table reads even unlit
  for (const key of Object.keys(INSERTS)) {
    const ins = INSERTS[key];
    const on = key === 'pour' ? game.pour : game.tapOut;
    if (on) continue;
    ctx.save();
    ctx.font = `700 10px ${SANS}`;
    ctx.letterSpacing = '1.5px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(201,151,63,0.35)';
    ctx.fillText(ins.label, ins.x, ins.y + 0.5);
    ctx.restore();
  }
}

/** Score panel, left: the works' name, the score, the ball, the multiplier. */
export function drawLeftPanel(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.letterSpacing = '4px';
  ctx.font = `800 46px ${SANS}`;
  ctx.textBaseline = 'middle';
  const g = ctx.createLinearGradient(0, 128, 0, 176);
  g.addColorStop(0, '#f3d9a2');
  g.addColorStop(0.5, PALETTE.brass);
  g.addColorStop(1, '#8a611f');
  ctx.fillStyle = g;
  ctx.shadowColor = 'rgba(201,151,63,0.5)';
  ctx.shadowBlur = 18;
  ctx.fillText('SLAGWORKS', 195, 152);
  ctx.shadowBlur = 0;
  ctx.font = `600 12px ${SANS}`;
  ctx.letterSpacing = '6px';
  ctx.fillStyle = 'rgba(233,228,214,0.45)';
  ctx.fillText('STEEL MILL PINBALL', 195, 186);
  ctx.restore();

  // score
  label(ctx, 'SCORE', 58, 248, 13, 'rgba(233,228,214,0.5)', 'left', 3);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 44px ${MONO}`;
  ctx.fillStyle = game.score > 0 ? '#fff3d8' : 'rgba(255,243,216,0.55)';
  ctx.shadowColor = 'rgba(255,180,90,0.35)';
  ctx.shadowBlur = 12;
  ctx.fillText(fmt(game.score), 54, 296);
  ctx.restore();

  // a rule under the score
  const rule = ctx.createLinearGradient(54, 0, 336, 0);
  rule.addColorStop(0, 'rgba(201,151,63,0.55)');
  rule.addColorStop(1, 'rgba(201,151,63,0)');
  ctx.fillStyle = rule;
  ctx.fillRect(54, 326, 282, 1);

  // ball count
  label(ctx, 'BALL', 58, 366, 13, 'rgba(233,228,214,0.5)', 'left', 3);
  ctx.save();
  ctx.font = `700 30px ${MONO}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e9e4d6';
  ctx.fillText(`${Math.min(game.ball, game.ballsTotal)}`, 58, 402);
  ctx.font = `600 18px ${MONO}`;
  ctx.fillStyle = 'rgba(233,228,214,0.42)';
  ctx.fillText(`/ ${game.ballsTotal}`, 82, 405);
  ctx.restore();
  for (let i = 0; i < game.ballsTotal; i += 1) {
    const spent = game.screen === 'over' || i < game.ball - 1;
    lamp(ctx, 196 + i * 30, 400, 9, !spent, spent ? '255,90,40' : '255,170,90');
  }

  // multiplier
  label(ctx, 'MULT', 58, 458, 13, 'rgba(233,228,214,0.5)', 'left', 3);
  ctx.save();
  ctx.font = `700 40px ${MONO}`;
  ctx.textBaseline = 'middle';
  const hot = game.mult > 1;
  ctx.fillStyle = hot ? '#ffd79a' : 'rgba(233,228,214,0.6)';
  ctx.shadowColor = 'rgba(255,150,60,0.6)';
  ctx.shadowBlur = hot ? 18 : 0;
  ctx.fillText(`${game.mult}x`, 54, 500);
  ctx.restore();
  // multiplier pips
  for (let i = 0; i < 5; i += 1) {
    const on = i < game.mult;
    ctx.beginPath();
    ctx.roundRect(126 + i * 28, 490, 21, 12, 3);
    ctx.fillStyle = on ? 'rgba(255,160,70,0.95)' : 'rgba(233,228,214,0.12)';
    ctx.fill();
  }

  // ball save window
  if (game.ballSave > 0 && game.screen === 'play') {
    ctx.save();
    ctx.font = `700 12px ${SANS}`;
    ctx.letterSpacing = '2px';
    ctx.fillStyle = 'rgba(79,210,194,0.9)';
    ctx.textBaseline = 'middle';
    ctx.fillText('BALL SAVE', 54, 546);
    ctx.restore();
    const w = 240;
    ctx.fillStyle = 'rgba(79,210,194,0.18)';
    ctx.fillRect(54, 560, w, 5);
    ctx.fillStyle = 'rgba(79,210,194,0.9)';
    ctx.fillRect(54, 560, w * Math.min(1, game.ballSave / 6), 5);
  }

  // controls
  ctx.save();
  ctx.font = `600 15px ${SANS}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(233,228,214,0.72)';
  ctx.fillText('← →   FLIPPERS', 54, 612);
  ctx.fillText('SPACE  PULL PLUNGER', 54, 634);
  ctx.fillText('CLICK  FLIP OR PULL', 54, 656);
  ctx.fillText('R      CLOCK IN AGAIN', 54, 678);
  ctx.restore();
}

/** Shift log, right: the two mode lamps, the ingot count and the ball save. */
export function drawRightPanel(ctx, game, t) {
  const rows = [
    { y: 142, name: 'POUR', on: game.pour, color: '255,170,90', note: game.pour ? 'LIT' : 'RAMP SHOT' },
    { y: 206, name: 'TAP OUT', on: game.tapOut, color: '79,210,194', note: game.tapOut ? 'MULTIBALL' : `${Math.min(3, game.saucerHits)} / 3 SAUCER` },
    { y: 270, name: 'INGOTS', on: game.ingotsDown > 0, color: '232,194,122', note: `${game.ingotsDown} / ${INGOTS.length} DOWN` },
  ];
  for (const row of rows) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(944, row.y - 22, 282, 44, 8);
    ctx.fillStyle = 'rgba(8,10,12,0.55)';
    ctx.fill();
    ctx.strokeStyle = row.on ? `rgba(${row.color},0.5)` : 'rgba(233,228,214,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    const blink = row.on ? 0.75 + Math.sin(t * (row.name === 'TAP OUT' ? 9 : 3)) * 0.25 : 0;
    lamp(ctx, 970, row.y, 11, row.on, row.color);
    if (blink > 0.8) {
      ctx.beginPath();
      ctx.arc(970, row.y, 16, 0, TAU);
      ctx.strokeStyle = `rgba(${row.color},${(blink - 0.8) * 2})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    label(ctx, row.name, 996, row.y - 6, 17, row.on ? '#f6efe2' : 'rgba(233,228,214,0.45)', 'left', 2);
    ctx.save();
    ctx.font = `500 11px ${SANS}`;
    ctx.letterSpacing = '1.5px';
    ctx.fillStyle = row.on ? `rgba(${row.color},0.85)` : 'rgba(233,228,214,0.3)';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.note, 996, row.y + 10);
    ctx.restore();
  }

  // ingot pips under the bank row
  for (let i = 0; i < INGOTS.length; i += 1) {
    ctx.beginPath();
    ctx.roundRect(996 + i * 20, 296, 14, 7, 2);
    ctx.fillStyle = i < game.ingotsDown ? 'rgba(232,194,122,0.9)' : 'rgba(233,228,214,0.14)';
    ctx.fill();
  }
}

/** The centre banner: a mode called out over the table. */
export function drawBanner(ctx, game) {
  const b = game.banner;
  if (!b) return;
  const k = b.t / b.life;
  const fade = k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) / 0.25 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));
  const y = 300 - (1 - Math.min(1, k * 4)) * 10;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 54px ${SANS}`;
  ctx.letterSpacing = '6px';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffe6bd';
  ctx.fillText(b.text, 640, y);
  ctx.shadowBlur = 0;
  if (b.sub) {
    ctx.font = `600 17px ${SANS}`;
    ctx.letterSpacing = '4px';
    ctx.fillStyle = 'rgba(79,210,194,0.9)';
    ctx.fillText(b.sub, 640, y + 40);
  }
  ctx.restore();
}

/** The shift board: the game over plate over a dimmed table. */
export function drawShiftBoard(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,5,6,0.72)';
  ctx.fillRect(0, 0, 1280, 720);

  const x = 350;
  const y = 176;
  const w = 580;
  const h = 368;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#333a43');
  g.addColorStop(0.5, '#20262c');
  g.addColorStop(1, '#12161a');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,194,122,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 40px ${SANS}`;
  ctx.letterSpacing = '8px';
  ctx.fillStyle = '#ffd79a';
  ctx.shadowColor = 'rgba(255,150,60,0.5)';
  ctx.shadowBlur = 20;
  ctx.fillText('SHIFT ENDS', 640, y + 62);
  ctx.shadowBlur = 0;

  ctx.font = `600 13px ${SANS}`;
  ctx.letterSpacing = '4px';
  ctx.fillStyle = 'rgba(233,228,214,0.55)';
  ctx.fillText('FINAL SCORE', 640, y + 120);

  ctx.font = `700 58px ${MONO}`;
  ctx.fillStyle = '#fff3d8';
  ctx.fillText(fmt(game.over.final), 640, y + 168);

  ctx.font = `600 13px ${SANS}`;
  ctx.letterSpacing = '4px';
  ctx.fillStyle = 'rgba(233,228,214,0.5)';
  ctx.fillText('BEST', 640, y + 224);
  ctx.font = `700 30px ${MONO}`;
  ctx.fillStyle = 'rgba(232,194,122,0.95)';
  ctx.fillText(fmt(game.over.best), 640, y + 258);

  // three spent ball lamps
  for (let i = 0; i < 3; i += 1) {
    lamp(ctx, 592 + i * 48, y + 300, 11, false, '255,90,40');
  }

  ctx.font = `700 16px ${SANS}`;
  ctx.letterSpacing = '4px';
  ctx.fillStyle = 'rgba(79,210,194,0.9)';
  ctx.fillText('PRESS R TO CLOCK IN AGAIN', 640, y + 340);
  ctx.restore();
}
