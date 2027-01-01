// 开场动画使用内置 Canvas 2D 花瓣模型；不依赖镜像中缺失的外部场景模块。
import {curve3D, transformPetal, project} from './petal-model.js';

const root = document.documentElement;
const hero = document.querySelector('.hero');
const canvas = document.querySelector('#bloom-canvas');
const ctx = canvas.getContext('2d');
const nameStage = hero.querySelector('.hero-name-stage');
const skip = hero.querySelector('#bloom-skip');
const replay = hero.querySelector('.name-replay');
const status = hero.querySelector('#bloom-status');
const progress = hero.querySelector('#bloom-progress');
const loader = hero.querySelector('#bloom-flower-loader');
const actions = hero.querySelector('.hero-actions');
const primary = actions.querySelector('.primary');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#b6a5ff', '#acbaff', '#8bd3ef', '#a9e3f6', '#bca9f4'];
const duration = 10.5;
const phases = [
  ['gather', '01 / 星尘聚名', 1.5],
  ['flower', '02 / 菊花绽放', 3.5],
  ['fall', '03 / 花瓣凋零', 5.5],
  ['dust', '04 / 化为星尘', 7.5],
  ['rebirth', '05 / 凋零重生', 9.01],
];
const clamp = value => Math.max(0, Math.min(1, value));
function smooth(from, to, value) {
  const x = clamp((value - from) / (to - from));
  return x * x * (3 - 2 * x);
}

let frame = 0, elapsed = 0, start = null, lastPaint = -Infinity;
let playing = false, visible = true, needsPaint = false;
let width, height, cx, cy, radius, compact;
let ink, particles = [], petals = [], stars = [];
let atlasPaint = null, flowerPaint = null;
const sampleImage = new Image();
sampleImage.src = new URL('./assets/bloom-name.png', import.meta.url);

function buildGeometry() {
  width = hero.clientWidth;
  height = hero.clientHeight;
  compact = width < 700;
  const dpr = Math.min(devicePixelRatio || 1, compact ? 1.25 : 1.6);
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const bounds = hero.getBoundingClientRect();
  const stage = nameStage.getBoundingClientRect();
  const scale = bounds.width / width || 1;
  cx = (stage.left - bounds.left + stage.width / 2) / scale;
  cy = (stage.top - bounds.top + stage.height / 2) / scale;
  const fit = Math.min(width * (compact ? .81 : .72) / sampleImage.width,
    nameStage.clientHeight * .76 / sampleImage.height, 1.48);
  const nameWidth = sampleImage.width * fit;
  const nameHeight = sampleImage.height * fit;
  radius = Math.min(width * .44, height * .31, 310);
  let seed = 82419;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const counts = compact ? [13, 15, 16, 14, 11, 9, 7] : [21, 23, 21, 18, 15, 12, 9];
  petals = counts.flatMap((count, ring) => Array.from({length: count}, (_, index) => ({
    a: index / count * Math.PI * 2 + ring * 2.39996 + (rand() - .5) * .075,
    len: radius * (1 - ring * .105) * (.94 + rand() * .12),
    width: radius * (.079 - ring * .006) * (.85 + rand() * .28),
    bend: (rand() - .5) * radius * .15,
    ring, seed: rand(), drop: 3.66 + ring * .16 + rand() * .52,
    base: radius * (.016 + ring * .003), lift: radius * ring * .017,
    color: colors[(index + ring) % colors.length],
    edges: [],
  })));
  stars = Array.from({length: compact ? 90 : 200}, () => ({
    x: rand() * width, y: rand() * height, radius: .35 + rand() * 1.05, opacity: rand(),
  }));
  const count = compact ? 6200 : 13500;
  particles = Array.from({length: count}, (_, index) => {
    const [x, y] = ink[Math.floor(index * ink.length / count)];
    const angle = rand() * Math.PI * 2;
    const depth = 1 + rand() * .38;
    return {
      x: cx - nameWidth / 2 + x * fit + (rand() - .5) * 1.9,
      y: cy - nameHeight / 2 + y * fit + (rand() - .5) * 1.9,
      sx: cx + Math.cos(angle) * width * .65 * depth,
      sy: cy + Math.sin(angle) * height * .64 * depth,
      petal: petals[index % petals.length],
      edge: Math.floor(rand() * 42),
      seed: rand(), angle, size: (compact ? .8 : 1) + rand() * 1.2,
      color: Math.min(colors.length - 1, Math.floor(x / sampleImage.width * colors.length)),
    };
  });
  hero.dataset.nameParticles = String(count);
}

function petalEdges(petal, time) {
  const age = Math.max(0, time - petal.drop);
  const bloom = smooth(1.44 + petal.ring * .065, 3.15 + petal.ring * .025, time);
  const edges = petal.edges;
  for (let i = 0; i < 42; i++) {
    const v = curve3D(petal, i < 21 ? i / 20 : (41 - i) / 20, i < 21 ? -1 : 1);
    v.x *= bloom;
    v.y *= bloom;
    v.z += (1 - bloom) * petal.len * .65;
    edges[i] = project(transformPetal(petal, v, age, time, radius), cx, cy, radius);
  }
  return edges;
}

function paintPetals(time) {
  if (time < 1.45 || time >= 7.1) return;
  for (const petal of petals) {
    const alpha = smooth(1.44, 2.25, time) * (1 - smooth(.68, 1.72, time - petal.drop));
    if (alpha < .004) continue;
    const edges = petal.edges;
    ctx.beginPath();
    ctx.moveTo(edges[0].x, edges[0].y);
    for (const point of edges.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.closePath();
    ctx.strokeStyle = petal.color;
    ctx.globalAlpha = alpha * .16;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.globalAlpha = alpha * .74;
    ctx.lineWidth = .7;
    ctx.stroke();
    const spark = edges[Math.floor((petal.seed + time * .24) % 1 * edges.length)];
    ctx.fillStyle = petal.color;
    ctx.fillRect(spark.x - .9, spark.y - .9, 1.8, 1.8);
  }
  ctx.globalAlpha = 1;
}

const dustLayers = 7;
const batches = Array.from({length: colors.length * dustLayers}, () => []);
function paintParticles(time) {
  const final = time >= 9;
  const nameAlpha = smooth(0, .34, time) * (1 - smooth(1.96, 3.55, time));
  const swirl = smooth(5.3, 7.52, time);
  const entering = time < 3.55;
  for (const batch of batches) batch.length = 0;
  for (const particle of particles) {
    const {petal, seed, size, color} = particle;
    let x = particle.x, y = particle.y, alpha = 1;
    if (!final && entering) {
      const gather = smooth(seed * .26, 1.48, time);
      x = particle.sx + (x - particle.sx) * gather;
      y = particle.sy + (y - particle.sy) * gather;
      alpha = nameAlpha;
    } else if (!final) {
      alpha = smooth(petal.drop + .33, petal.drop + 1.26, time);
      if (alpha < .06) continue;
      const launch = petal.edges[particle.edge];
      const spin = particle.angle + time * (.38 + seed * .37);
      const reach = radius * (.21 + seed * .95);
      const sx = cx + Math.cos(spin) * reach;
      const sy = cy + Math.sin(spin) * reach * .74;
      const merge = smooth(7.16 + seed * .36, 9, time);
      const dustX = launch ? launch.x + (sx - launch.x) * swirl : sx;
      const dustY = launch ? launch.y + (sy - launch.y) * swirl : sy;
      x = dustX + (x - dustX) * merge;
      y = dustY + (y - dustY) * merge;
    }
    alpha *= .54 + seed * .44;
    if (alpha < .06) continue;
    const layer = Math.min(dustLayers - 1, Math.round(alpha * (dustLayers - 1)));
    batches[color * dustLayers + layer].push(x, y, size);
  }
  for (let i = 0; i < batches.length; i++) {
    const points = batches[i];
    if (!points.length) continue;
    ctx.globalAlpha = (i % dustLayers + 1) / dustLayers;
    ctx.fillStyle = colors[Math.floor(i / dustLayers)];
    for (let j = 0; j < points.length; j += 3) {
      ctx.fillRect(points[j], points[j + 1], points[j + 2], points[j + 2]);
    }
  }
  ctx.globalAlpha = 1;
}

function paint(time, elapsed = time) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#b1bcf1';
  for (const star of stars) {
    ctx.globalAlpha = star.opacity * (.23 + .1 * Math.cos(time + star.x));
    ctx.fillRect(star.x, star.y, star.radius, star.radius);
  }
  ctx.globalAlpha = 1;
  if (time >= 1.45 && time < 7.56 && (!flowerPaint || time >= 3.55)) {
    for (const petal of petals) petalEdges(petal, time);
  }
  if (flowerPaint) flowerPaint(ctx, time, cx, cy, radius * 2.65, elapsed);
  else paintPetals(time);
  paintParticles(time);
}

function finish() {
  const restoreFocus = document.activeElement === skip;
  playing = false;
  root.classList.remove('bloom-playing');
  root.classList.add('bloom-complete');
  hero.dataset.bloomPhase = 'complete';
  skip.hidden = status.hidden = progress.hidden = loader.hidden = true;
  actions.inert = false;
  replay.inert = false;
  if (restoreFocus) primary.focus({preventScroll: true});
  needsPaint = Boolean(ink);
  wake();
}

function play(fromButton = false) {
  playing = true;
  elapsed = 0;
  start = null;
  lastPaint = -Infinity;
  flowerPaint = atlasPaint;
  hero.dataset.flowerRenderer = flowerPaint ? 'blender-canvas' : 'canvas-contours';
  root.classList.remove('bloom-complete');
  root.classList.add('bloom-playing', 'bloom-rendered');
  skip.hidden = status.hidden = progress.hidden = loader.hidden = false;
  actions.inert = true;
  replay.inert = true;
  if (fromButton) {
    hero.parentElement.closest('.hero-scroll-stage')?.scrollIntoView({behavior: 'instant'});
    skip.focus({preventScroll: true});
  }
  wake();
}

function draw(now) {
  frame = 0;
  if (!visible || document.hidden) return;
  if (!playing) {
    if (needsPaint) paint(9);
    needsPaint = false;
    return;
  }
  if (start === null) start = now - elapsed * 1000;
  if (now - lastPaint < (compact ? 38 : 28)) {
    wake();
    return;
  }
  lastPaint = now;
  elapsed = (now - start) / 1000;
  const time = Math.min(9, elapsed - Math.min(1.5, Math.max(0, elapsed - 3.3)));
  if (!flowerPaint && time < 1.3 && atlasPaint) {
    flowerPaint = atlasPaint;
    hero.dataset.flowerRenderer = 'blender-canvas';
  }
  if (time >= 1.3) loader.hidden = true;
  paint(time, elapsed);
  const [phase, label] = phases.find(([, , end]) => time < end);
  if (hero.dataset.bloomPhase !== phase) {
    hero.dataset.bloomPhase = phase;
    status.textContent = label;
  }
  progress.style.setProperty('--intro-progress', clamp(elapsed / duration));
  if (elapsed >= duration) finish();
  else wake();
}

function wake() {
  if (!frame && visible && !document.hidden && (playing || needsPaint)) {
    frame = requestAnimationFrame(draw);
  }
}

function initialize() {
  const mask = document.createElement('canvas');
  mask.width = sampleImage.naturalWidth;
  mask.height = sampleImage.naturalHeight;
  const sampler = mask.getContext('2d', {willReadFrequently: true});
  sampler.drawImage(sampleImage, 0, 0);
  const rgba = sampler.getImageData(0, 0, mask.width, mask.height).data;
  ink = [];
  for (let y = 0; y < mask.height; y += 2) {
    for (let x = 0; x < mask.width; x += 2) {
      if (rgba[(y * mask.width + x) * 4 + 3] > 155) ink.push([x, y]);
    }
  }
  if (!ink.length) throw new Error('Empty name mask');
  buildGeometry();
  const resize = new ResizeObserver(() => {
    if (width !== hero.clientWidth || height !== hero.clientHeight) {
      buildGeometry();
      needsPaint = true;
      wake();
    }
  });
  resize.observe(hero);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible && playing) finish();
    wake();
  }, {threshold: .08}).observe(hero);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (playing && start !== null) elapsed = (performance.now() - start) / 1000;
      start = null;
      cancelAnimationFrame(frame);
      frame = 0;
    }
    wake();
  });
  motion.addEventListener('change', () => { if (motion.matches) finish(); });
  skip.addEventListener('click', finish);
  replay.addEventListener('click', () => play(true));
  replay.hidden = false;
  root.classList.add('bloom-rendered');
  // 开场动画改为按需播放：首屏直接呈现完整内容，避免 10.5 秒动画挡住访客。
  finish();
}

if (ctx) {
  sampleImage.decode().then(initialize).catch(() => {
    root.classList.remove('bloom-rendered');
    finish();
  });
} else {
  finish();
}
