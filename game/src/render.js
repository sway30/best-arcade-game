'use strict';

const WIDTH = 800;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const INK = '#0b182a';
const PAPER = '#f5f0dc';

function orbitText(ctx, text, x, y, color = '#82a7c3', size = 10) {
  ctx.fillStyle = color;
  ctx.font = '700 ' + size + 'px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function circle(ctx, radius, color, width = 1) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function path(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function arc(ctx, radius, start, end, color, width = 1) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, start, end);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawGrid(ctx) {
  const gradient = ctx.createRadialGradient(CX, CY, 26, CX, CY, 419);
  gradient.addColorStop(0, '#1f4054');
  gradient.addColorStop(.62, '#102339');
  gradient.addColorStop(1, INK);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = '#213b50';
  ctx.lineWidth = .75;
  ctx.beginPath();
  for (let x = 0; x <= WIDTH; x += 25) {
    ctx.moveTo(x + .5, 0);
    ctx.lineTo(x + .5, HEIGHT);
  }
  for (let y = 0; y <= HEIGHT; y += 25) {
    ctx.moveTo(0, y + .5);
    ctx.lineTo(WIDTH, y + .5);
  }
  ctx.stroke();

  ctx.save();
  ctx.translate(CX, CY);
  for (const radius of [58, 87, RAIL - 7, RAIL + 7, 171, 221, 267]) {
    circle(ctx, radius, radius === 267 ? '#52728c' : '#36546c');
  }
  circle(ctx, RAIL, '#7ea1b2', 1.5);
  for (let i = 0; i < 120; i++) {
    const bearing = i * TAU / 120;
    const inner = i % 10 === 0 ? 253 : i % 5 === 0 ? 258 : 263;
    ctx.beginPath();
    ctx.moveTo(Math.cos(bearing) * inner, Math.sin(bearing) * inner);
    ctx.lineTo(Math.cos(bearing) * 267, Math.sin(bearing) * 267);
    ctx.strokeStyle = i % 10 === 0 ? '#7995ad' : '#496981';
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const bearing = i * TAU / 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(bearing) * 137, Math.sin(bearing) * 137);
    ctx.lineTo(Math.cos(bearing) * 249, Math.sin(bearing) * 249);
    ctx.strokeStyle = '#2c495e';
    ctx.stroke();
  }
  orbitText(ctx, '000°', 0, -282);
  orbitText(ctx, '090°', 290, 0);
  orbitText(ctx, '180°', 0, 282);
  orbitText(ctx, '270°', -290, 0);
  ctx.restore();

  for (const x of [26, WIDTH - 26]) {
    for (const y of [42, HEIGHT - 26]) {
      ctx.fillStyle = '#708ca6';
      ctx.fillRect(x - 8, y, 16, 1);
      ctx.fillRect(x, y - 8, 1, 16);
    }
  }
}

function drawBeacon(ctx, time, lives, impact) {
  const alive = lives > 0;
  const tint = impact > 0 || !alive ? '#ff8875' : '#80ffd4';
  ctx.save();
  ctx.rotate(time * .29);
  for (let i = 0; i < 6; i++) {
    arc(ctx, 46, i * TAU / 6, i * TAU / 6 + .52, tint + '70', 2);
  }
  ctx.rotate(-time * .71);
  const hull = Array.from({ length: 6 }, (_, i) => [
    Math.cos(i * TAU / 6) * 33, Math.sin(i * TAU / 6) * 33,
  ]);
  ctx.shadowBlur = 20;
  ctx.shadowColor = tint;
  path(ctx, hull, '#16283a', tint, 2);
  ctx.shadowBlur = 0;
  if (alive) {
    path(ctx, [[0, -20], [13, 0], [0, 20], [-13, 0]], tint, PAPER, 1.2);
    path(ctx, [[0, -9], [6, 0], [0, 9], [-6, 0]], PAPER);
  } else {
    path(ctx, [[-13, -19], [3, -9], [-6, 2], [-1, 8], [-15, 13]], tint);
    path(ctx, [[9, -8], [19, 1], [7, 18], [1, 8]], tint);
  }
  ctx.restore();
}

function drawShield(ctx, angle, phase) {
  const { color, light } = PHASES[phase];
  ctx.save();
  ctx.rotate(angle);
  const glow = ctx.createRadialGradient(0, 0, 71, 0, 0, RAIL);
  glow.addColorStop(0, color + '00');
  glow.addColorStop(1, color + '35');
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, RAIL, -.32, .32);
  ctx.closePath();
  ctx.fillStyle = glow;
  ctx.fill();
  ctx.shadowColor = color;
  ctx.shadowBlur = 19;
  arc(ctx, RAIL, -.32, .32, color, 9);
  ctx.shadowBlur = 0;
  arc(ctx, RAIL, -.32, .32, light, 2);
  arc(ctx, RAIL + 8, -.27, .27, color, 1);
  path(ctx, [[RAIL + 19, 0], [RAIL + 9, -7], [RAIL + 4, 0], [RAIL + 9, 7]], light);
  for (const edge of [-.32, .32]) {
    ctx.save();
    ctx.rotate(edge);
    ctx.fillStyle = light;
    ctx.fillRect(RAIL - 7, -1.5, 12, 3);
    ctx.restore();
  }
  ctx.restore();
}

function drawSignal(ctx, signal) {
  const { color, light } = PHASES[signal.phase];
  ctx.save();
  ctx.rotate(signal.angle);
  const r = signal.radius;
  const tail = Math.min(78, 286 - r);
  const gradient = ctx.createLinearGradient(r, 0, r + tail, 0);
  gradient.addColorStop(0, color + 'cc');
  gradient.addColorStop(1, color + '00');
  path(ctx, [[r, -5], [r + tail, -1], [r + tail, 1], [r, 5]], gradient);
  if (!signal.tested) {
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(RAIL + 8, 0);
    ctx.lineTo(Math.max(RAIL + 8, r - 13), 0);
    ctx.strokeStyle = color + '80';
    ctx.stroke();
    ctx.setLineDash([]);
    arc(ctx, RAIL + 10, -.068, .068, color, 2);
  }
  ctx.translate(r, 0);
  ctx.shadowColor = color;
  ctx.shadowBlur = 17;
  if (signal.phase) {
    path(ctx, [[-12, 0], [9, -10], [9, 10]], color, light, 1.4);
    path(ctx, [[-5, 0], [5, -4], [5, 4]], INK);
  } else {
    path(ctx, [[-12, 0], [0, -10], [12, 0], [0, 10]], color, light, 1.4);
    path(ctx, [[-5, 0], [0, -4], [5, 0], [0, 4]], INK);
  }
  ctx.restore();
}

function drawBurst(ctx, burst, time) {
  const age = time - burst.start;
  const color = PHASES[burst.phase].color;
  ctx.save();
  ctx.translate(burst.x, burst.y);
  ctx.globalAlpha = Math.max(0, 1 - age / .88);
  circle(ctx, 6 + age * 91, color, burst.style === 'hit' ? 3 : 1.5);
  for (const ray of burst.rays) {
    const travel = 4 + ray.speed * Math.sqrt(age);
    const x = Math.cos(ray.angle) * travel;
    const y = Math.sin(ray.angle) * travel;
    ctx.strokeStyle = color;
    ctx.lineWidth = ray.size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ray.angle) * 7, y + Math.sin(ray.angle) * 7);
    ctx.stroke();
  }
  if (burst.points) orbitText(ctx, burst.points, 0, -15 - age * 46, PAPER, 18);
  if (burst.style === 'center') orbitText(ctx, 'DEAD CENTER', 0, 12 - age * 46, color, 10);
  ctx.restore();
}

function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const backdrop = document.createElement('canvas');
  let scale = 0;

  return (world, mode, clock) => {
    const ratio = Math.max(1, Math.min(3, canvas.clientWidth / WIDTH * window.devicePixelRatio));
    if (Math.abs(ratio - scale) > .015 || !scale) {
      scale = ratio;
      canvas.width = backdrop.width = Math.round(WIDTH * scale);
      canvas.height = backdrop.height = Math.round(HEIGHT * scale);
      const bg = backdrop.getContext('2d');
      bg.scale(backdrop.width / WIDTH, backdrop.height / HEIGHT);
      drawGrid(bg);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(backdrop, 0, 0);
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    ctx.save();
    ctx.translate(CX, CY);

    const title = mode === 'title';
    const time = title ? clock : world.time;
    const scanAngle = time * .55 - Math.PI / 2;
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 266, scanAngle - i * .022, scanAngle + .024 - i * .022);
      ctx.closePath();
      ctx.fillStyle = 'rgba(128,255,212,' + (.039 * (1 - i / 20)) + ')';
      ctx.fill();
    }
    arc(ctx, 267, scanAngle - .30, scanAngle, '#80ffd4a0', 2);

    drawBeacon(ctx, time, world.lives, mode === 'over' ? .2 : world.impact);
    if (mode !== 'over') drawShield(ctx, title ? -.92 : world.angle, world.phase);
    const signals = title ? [
      { angle: -.92, radius: 193 + 8 * Math.sin(clock * 1.8), phase: 0 },
      { angle: 2.49, radius: 219 + 8 * Math.cos(clock), phase: 1 },
      { angle: .65, radius: 244 + 5 * Math.sin(clock * 1.3), phase: 1 },
      { angle: -2.8, radius: 206 + 7 * Math.cos(clock * 1.5), phase: 0 },
    ] : world.signals;
    for (const signal of signals) drawSignal(ctx, signal);

    if (world.pulse > 0) {
      const alpha = world.pulse / .65;
      const radius = 35 + 246 * (1 - alpha);
      ctx.globalAlpha = alpha;
      circle(ctx, radius, '#f1ffe3', 5);
      circle(ctx, radius + 13, '#80ffd4', 2);
      circle(ctx, Math.max(10, radius - 22), '#80ffd4', 2);
      ctx.globalAlpha = 1;
    }
    for (const burst of world.bursts) drawBurst(ctx, burst, world.time);
    ctx.restore();

    if (world.impact > 0 && mode !== 'over') {
      ctx.strokeStyle = 'rgba(255,104,88,' + world.impact + ')';
      ctx.lineWidth = 9;
      ctx.strokeRect(4.5, 4.5, WIDTH - 9, HEIGHT - 9);
    }

    if (mode === 'paused' || mode === 'over') {
      ctx.fillStyle = mode === 'over' ? '#160f2370' : '#070f20b0';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      if (mode === 'paused') orbitText(ctx, 'Ⅱ', CX, CY, PAPER, 44);
    }
  };
}
