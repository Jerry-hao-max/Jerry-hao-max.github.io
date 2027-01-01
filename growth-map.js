import {growthNodes} from './growth-data.js';
import {orbitConfig, positionAt, SimulationClock} from './orbital-math.js';

const root = document.querySelector('[data-growth-map]');
const nodes = growthNodes.filter(node => node.id !== 'home');
const view = root.querySelector('.solar-view');
const atlas = view.querySelector('.solar-atlas');
const tracks = atlas.querySelector('.solar-orbits');
const list = root.querySelector('.solar-projects');
const panel = root.querySelector('.solar-detail');
const title = panel.querySelector('h3');
const description = panel.querySelector('p');
const link = panel.querySelector('a');
const controls = root.querySelector('.solar-controls');
const pause = controls.querySelector('[data-pause]');
const speed = controls.querySelector('select');
const status = root.querySelector('.solar-status');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const clock = new SimulationClock();
const position = {x: 0, y: 0, z: 0};
let visible = false;
let frame = 0, last = 0, selected = -1, hovered = -1, focused = -1;
let returnTo, followLink = false;

const orbits = nodes.map((_, index) => orbitConfig(index));
const dotRadii = [14, 19, 24, 29, 34, 39, 44];

function makeButton(node, index, onMap) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = onMap ? 'solar-dot' : 'solar-project';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', 'solar-detail');

  const thumb = document.createElement('span');
  thumb.className = 'solar-thumb planet-' + index;
  thumb.setAttribute('aria-hidden', 'true');
  button.append(thumb);
  if (onMap) {
    button.tabIndex = -1;
    button.setAttribute('aria-label', node.label);
  } else {
    const text = document.createElement('span');
    const name = document.createElement('strong');
    const subtitle = document.createElement('small');
    name.textContent = node.label;
    subtitle.textContent = node.subtitle;
    text.append(name, subtitle);
    button.append(text);
  }
  button.addEventListener('click', () => open(index, button));
  button.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hover(index); });
  button.addEventListener('pointerleave', () => { if (hovered === index) hover(-1); });
  button.addEventListener('focus', () => focus(index));
  button.addEventListener('blur', () => { if (focused === index) focus(-1); });
  return button;
}

const cards = nodes.map((node, index) => {
  const button = makeButton(node, index, false);
  list.append(button);
  return button;
});
const dots = nodes.map((node, index) => {
  const track = document.createElement('span');
  track.style.setProperty('--orbit-radius', dotRadii[index] + '%');
  tracks.append(track);
  const button = makeButton(node, index, true);
  atlas.append(button);
  return button;
});

function showState() {
  const current = selected >= 0 ? selected : focused >= 0 ? focused : hovered;
  for (const [i, card] of cards.entries()) {
    card.classList.toggle('is-active', i === current);
    dots[i].classList.toggle('is-active', i === current);
  }
  const paused = clock.reasons.has('userPaused') || motion.matches && clock.reasons.has('reduced');
  pause.textContent = paused ? '继续公转' : '暂停公转';
  const message = current >= 0 ? nodes[current].label + ' · ' + nodes[current].subtitle
    : paused ? '公转已暂停。' : '点选行星查看详情。';
  if (status.textContent !== message) status.textContent = message;
  wake();
}

function hover(index) {
  if (hovered === index) return;
  hovered = index;
  clock.set('hovered', index >= 0);
  showState();
}

function focus(index) {
  focused = index;
  clock.set('focused', index >= 0);
  showState();
}

function open(index, origin) {
  const node = nodes[index];
  selected = index;
  returnTo = origin || cards[index];
  title.textContent = node.title;
  description.textContent = node.body;
  link.hidden = !node.href;
  if (node.href) {
    link.href = node.href;
    link.textContent = '探索 ' + node.label + ' ↗';
  }
  followLink = false;
  clock.set('detailOpen', true);
  panel.showModal();
  showState();
}

panel.querySelector('[data-close]').addEventListener('click', () => panel.close());
link.addEventListener('click', event => {
  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    followLink = true;
    panel.close();
  }
});
panel.addEventListener('close', () => {
  selected = -1;
  clock.set('detailOpen', false);
  hover(-1);
  if (!followLink && returnTo?.isConnected && returnTo.getClientRects().length) {
    returnTo.focus({preventScroll: true});
  }
  showState();
});
list.addEventListener('keydown', event => {
  const index = cards.indexOf(event.target);
  if (index < 0) return;
  const columns = getComputedStyle(list).gridTemplateColumns.split(' ').length;
  const offset = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns}[event.key];
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? cards.length - 1
    : (index + offset + cards.length) % cards.length;
  if (!Number.isInteger(next)) return;
  event.preventDefault();
  cards[next].focus();
});

function paintAtlas() {
  dots.forEach((button, index) => {
    const orbit = orbits[index];
    positionAt(orbit, clock.time, position);
    const radius = dotRadii[index] / orbit.semiMajorAxis;
    button.style.left = 50 + position.x * radius + '%';
    button.style.top = 54 + position.z * radius * .88 + '%';
  });
}

function paint(now) {
  frame = 0;
  const dt = last ? Math.min((now - last) / 1000, .10) : 0;
  last = now;
  clock.advance(dt);
  // 轨道渲染器为轻量 SVG/DOM 星图；不加载镜像中缺失的 WebGL 模块。
  paintAtlas();
  if (!clock.reasons.size) wake();
  else last = 0;
}

function wake() {
  if (visible && !document.hidden && !frame) frame = requestAnimationFrame(paint);
}

function suspend() {
  cancelAnimationFrame(frame);
  frame = 0;
  last = 0;
}

function showAtlas() {
  atlas.hidden = false;
  view.dataset.renderer = 'orbits';
  paintAtlas();
  wake();
}

pause.addEventListener('click', () => {
  const paused = clock.reasons.has('userPaused') || clock.reasons.has('reduced');
  clock.set('reduced', false);
  clock.set('userPaused', !paused);
  showState();
});
speed.addEventListener('change', () => {
  if ([.5, 1, 2, 4].includes(Number(speed.value))) clock.speed = Number(speed.value);
  wake();
});
controls.querySelector('[data-reset]').addEventListener('click', () => {
  clock.time = 0;
  last = 0;
  hover(-1);
  wake();
});
motion.addEventListener('change', () => {
  clock.set('reduced', motion.matches);
  showState();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend();
  else wake();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) wake();
  else suspend();
}).observe(view);

clock.set('reduced', motion.matches);
paintAtlas();
showState();
controls.hidden = status.hidden = false;
