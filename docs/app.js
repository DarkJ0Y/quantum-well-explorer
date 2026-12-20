import { solveWell } from './physics.js';

const byId = id => document.getElementById(id);
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const canvas = byId('plot');
const ctx = canvas.getContext('2d');
const modes = ['x', 'y', 'z'].map(axis => byId('mode-' + axis));
const bias = byId('bias');
const biasSlider = byId('bias-slider');
const width = byId('width');
const barrier = byId('barrier');
const walls = byId('walls');
const animate = byId('animate');
const angle = byId('angle');
let dimensions = 1;
let view = 'density';
let well;
let field;
let started = null;
let frame = 0;
let pendingSolve = 0;

for (const select of modes) {
  for (let mode = 1; mode <= 4; mode++) select.add(new Option(mode, mode));
  select.addEventListener('change', refresh);
}

function activateTab(index) {
  dimensions = index + 1;
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', i === index);
    tab.tabIndex = i === index ? 0 : -1;
  });
  byId('simulation').setAttribute('aria-labelledby', tabs[index].id);
  byId('mode-y-control').hidden = dimensions < 2;
  byId('mode-z-control').hidden = dimensions < 3;
  byId('rotation').hidden = dimensions < 3;
  refresh();
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => activateTab(i));
  tab.addEventListener('keydown', event => {
    const next = { ArrowLeft: (i + 2) % 3, ArrowRight: (i + 1) % 3, Home: 0, End: 2 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabs[next].focus();
    activateTab(next);
  });
});

function recalculate() {
  pendingSolve = 0;
  const finite = walls.value === 'finite';
  byId('barrier-control').hidden = !finite;
  if ([bias, width, ...(finite ? [barrier] : [])].some(input => !input.checkValidity() || input.value === '')) {
    byId('energy').textContent = 'Enter values within the control limits.';
    return;
  }
  biasSlider.value = bias.value;
  try {
    well = solveWell({ bias: bias.valueAsNumber, width: width.valueAsNumber,
      barrier: finite ? barrier.valueAsNumber : Infinity });
    refresh();
  } catch (error) {
    byId('energy').textContent = error.message;
  }
}

function scheduleSolve() {
  cancelAnimationFrame(pendingSolve);
  pendingSolve = requestAnimationFrame(recalculate);
}

[bias, width, barrier, walls].forEach(input => input.addEventListener('input', scheduleSolve));
biasSlider.addEventListener('input', () => {
  bias.value = biasSlider.value;
  scheduleSolve();
});
angle.addEventListener('input', () => draw(performance.now()));

function selectView(quantity) {
  view = quantity;
  byId('show-density').setAttribute('aria-pressed', view === 'density');
  byId('show-potential').setAttribute('aria-pressed', view === 'potential');
  if (view === 'potential') stopAnimation();
  refresh();
}

byId('show-density').addEventListener('click', () => selectView('density'));
byId('show-potential').addEventListener('click', () => selectView('potential'));
animate.addEventListener('click', () => {
  if (started === null) {
    started = performance.now();
    selectView('density');
  } else {
    stopAnimation();
    refresh();
  }
});

function stopAnimation() {
  started = null;
  cancelAnimationFrame(frame);
}

function refresh() {
  if (!well) return;
  const indices = modes.slice(0, dimensions).map(select => Number(select.value) - 1);
  const states = indices.map((index, axis) => well.axes[Math.min(axis, 1)][index]);
  const partner = well.axes[0][indices[0] + 1];
  const energy = states.reduce((total, state) => total + state.energy, 0);
  const secondEnergy = energy - states[0].energy + partner.energy;
  const playing = started !== null;
  const potential = view === 'potential';
  const unit = potential ? 'eV' : ['nm⁻¹', 'nm⁻²', 'nm⁻³'][dimensions - 1];
  const title = potential ? 'Potential energy' : 'Probability density';
  byId('plot-title').textContent = title;
  canvas.setAttribute('aria-label', dimensions + 'D ' + title.toLowerCase() + ' plot');
  byId('energy').textContent = playing
    ? `State energies ${energy.toFixed(4)} and ${secondEnergy.toFixed(4)} eV`
    : `State energy ${energy.toFixed(4)} eV`;
  animate.textContent = playing ? 'Stop superposition' : 'Play superposition';
  animate.setAttribute('aria-pressed', playing);
  byId('plot-note').textContent = playing
    ? `Equal mix of x states ${indices[0] + 1} and ${indices[0] + 2}. Relative phase is slowed for display.`
    : dimensions === 3
      ? 'Sampled volume. Use the rotation slider to change the viewing angle.'
      : walls.value === 'hard' && potential
        ? 'The plot shows the interior potential. The grid ends at the hard walls.'
        : potential ? 'Bias tilts the potential along x.' : 'A single eigenstate has a stationary probability density.';

  const points = [];
  const n = well.x.length;
  const step = dimensions === 3 ? 4 : 1;
  let low = potential ? Infinity : 0;
  let high = -Infinity;
  for (let i = 0; i < n; i += step) {
    for (let j = 0; j < (dimensions > 1 ? n : 1); j += step) {
      for (let k = 0; k < (dimensions > 2 ? n : 1); k += step) {
        let value = well.profiles[0][i];
        let interference = 0;
        if (potential) {
          if (dimensions > 1) value += well.profiles[1][j];
          if (dimensions > 2) value += well.profiles[1][k];
        } else {
          const transverse = (states[1]?.wave[j] ?? 1) ** 2 * (states[2]?.wave[k] ?? 1) ** 2;
          const a = states[0].wave[i];
          const b = partner.wave[i];
          value = (playing ? (a * a + b * b) / 2 : a * a) * transverse;
          if (playing) interference = a * b * transverse;
        }
        points.push({ i, j, k, value, interference });
        if (potential) low = Math.min(low, value);
        high = Math.max(high, value + Math.abs(interference));
      }
    }
  }
  field = { points, low, high, unit, potential };
  byId('legend').hidden = dimensions === 1;
  byId('scale-low').textContent = format(low) + ' ' + unit;
  byId('scale-high').textContent = format(high) + ' ' + unit;
  cancelAnimationFrame(frame);
  tick(performance.now());
}

function format(value) {
  return Number(value.toPrecision(3)).toString();
}

function tick(time) {
  draw(time);
  if (started !== null) frame = requestAnimationFrame(tick);
}

function draw(time) {
  if (!field) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.font = '13px system-ui';
  ctx.fillStyle = '#bacce1';
  const phase = started === null ? 0 : Math.cos((time - started) / 420);
  if (dimensions === 3) drawVolume(w, h, phase);
  else drawPlane(w, h, phase);
}

const palette = Array.from({ length: 256 }, (_, i) => {
  const t = i / 255;
  const from = t < 0.5 ? [16, 34, 71] : [33, 155, 155];
  const to = t < 0.5 ? [33, 155, 155] : [248, 225, 138];
  const fraction = t < 0.5 ? t * 2 : t * 2 - 1;
  return 'rgb(' + from.map((channel, k) => Math.round(channel + (to[k] - channel) * fraction)).join(',') + ')';
});

function colorLevel(value) {
  return Math.max(0, Math.min(1, (value - field.low) / (field.high - field.low || 1)));
}

function drawPlane(w, h, phase) {
  const left = 63;
  const right = w - 17;
  const top = 24;
  const bottom = h - 52;
  const xPixel = position => left + (position / well.extent + 0.5) * (right - left);
  const yPixel = ratio => bottom - ratio * (bottom - top);
  ctx.strokeStyle = '#273b56';
  ctx.textAlign = 'center';
  for (let i = 0; i <= 4; i++) {
    const position = (i / 4 - 0.5) * well.extent;
    const x = xPixel(position);
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
    ctx.fillText(format(position), x, bottom + 19);
  }
  ctx.fillText('x (nm)', (left + right) / 2, h - 11);
  ctx.textAlign = 'right';
  const min = dimensions === 1 ? field.low : -well.extent / 2;
  const max = dimensions === 1 ? field.high : well.extent / 2;
  for (let i = 0; i <= 4; i++) {
    const y = yPixel(i / 4);
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
    ctx.fillText(format(min + (max - min) * i / 4), left - 7, y + 4);
  }
  ctx.save();
  ctx.translate(12, (top + bottom) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText(dimensions === 1 ? field.unit : 'y (nm)', 0, 0);
  ctx.restore();
  if (dimensions === 2) {
    const dx = (right - left) / (well.x.length + 1);
    const dy = (bottom - top) / (well.x.length + 1);
    for (const { i, j, value, interference } of field.points) {
      ctx.fillStyle = palette[Math.round(colorLevel(value + phase * interference) * 255)];
      ctx.fillRect(xPixel(well.x[i]) - dx / 2, yPixel(well.x[j] / well.extent + 0.5) - dy / 2, dx + 0.5, dy + 0.5);
    }
  } else {
    ctx.strokeStyle = field.potential ? '#f8e18a' : '#65e6d0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    field.points.forEach(({ i, value, interference }) => {
      const x = xPixel(well.x[i]);
      const y = yPixel(colorLevel(value + phase * interference));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawVolume(w, h, phase) {
  const rotation = angle.valueAsNumber * Math.PI / 180;
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  const size = Math.min(w, h) * 0.61;
  function project(x, y, z) {
    const depth = s * x + c * y;
    return { x: w / 2 + size * (c * x - s * y),
      y: h / 2 - size * (0.87 * z - 0.48 * depth), depth: depth + 0.35 * z };
  }
  const corners = [-0.5, 0.5].flatMap(x => [-0.5, 0.5].flatMap(y => [-0.5, 0.5].map(z => project(x, y, z))));
  ctx.strokeStyle = '#385475';
  corners.forEach((a, i) => {
    for (const bit of [1, 2, 4]) {
      if (i & bit) continue;
      const b = corners[i | bit];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  });
  const points = field.points.map(({ i, j, k, value, interference }) => ({
    ...project(well.x[i] / well.extent, well.x[j] / well.extent, well.x[k] / well.extent),
    level: colorLevel(value + phase * interference)
  })).sort((a, b) => a.depth - b.depth);
  for (const point of points) {
    if (!field.potential && point.level < 0.015) continue;
    ctx.fillStyle = palette[Math.round(point.level * 255)];
    ctx.globalAlpha = field.potential ? 0.20 : 0.12 + 0.7 * point.level;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 1.25 + 2.75 * point.level, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#bacce1';
  ctx.textAlign = 'center';
  [[0.62, -0.5, -0.5, 'x'], [-0.5, 0.62, -0.5, 'y'], [-0.5, -0.5, 0.6, 'z']]
    .forEach(([x, y, z, label]) => {
      const point = project(x, y, z);
      ctx.fillText(label, point.x, point.y);
    });
  ctx.fillText(`Domain ${format(well.extent)} nm per side`, w / 2, h - 16);
}

new ResizeObserver(() => draw(performance.now())).observe(canvas);
recalculate();
