// Twin Lanterns — a spot-the-difference game.
//
// Two pictures hang side by side: the original and its twin, identical but
// for seven small changes. Click or tap either picture where they differ;
// a gold ring marks the spot on both. Wrong guesses cost five seconds and
// a strike. Find every difference before the timer runs out to earn up to
// three stars per scene; hints are limited and cost score.
//
// Controls: mouse / touch to mark, arrow keys (or WASD) to move a crosshair
// and Enter/Space to mark, H for a hint, P or Esc to pause, M to mute,
// number keys 1-5 to pick a scene on the title screen.
//
// Everything is procedural: scenes are painted on canvas from the shared
// descriptions in scenes.js, sound is synthesized in audio.js, and there
// are no assets, no build step and no network requests. Screenshot states
// for the store page are available as ?shot=cover|play|win|title.

import { LEVELS } from './scenes.js';
import { SCENE_W, SCENE_H, makeRng, rr, circle, ellipse, glow, sparkle, lantern, clamp, lerp } from './art.js';
import { sound } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';
const GOLD = '#f5c542';
const CREAM = '#f7ead0';
const INK = '#241b38';

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

// ---------------------------------------------------------------------------
// Progress (unlocked scenes, stars, best scores, mute) in localStorage.
// ---------------------------------------------------------------------------
const SAVE_KEY = 'twin-lanterns-progress-v1';
const progress = { unlocked: 1, stars: {}, best: {}, muted: false };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) Object.assign(progress, JSON.parse(raw));
} catch {
  // Private browsing and friends: play on without saving.
}
function saveProgress() {
  if (shotMode) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch {
    // Saving is best-effort only.
  }
}
sound.setMuted(progress.muted);

// ---------------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------------
const S = {
  screen: 'title', // 'title' | 'play' | 'win' | 'lose'
  paused: false,
  levelIndex: 0,
  found: new Set(),
  foundAt: new Map(),
  score: 0,
  combo: 0,
  lastFindAt: -Infinity,
  strikes: 0,
  timeLeft: 0,
  hintsLeft: 0,
  hint: null, // { index, until }
  shake: 0,
  wrongMarks: [], // { x, y, panel, at }
  alreadyMarks: [], // { x, y, panel, at }
  particles: [], // { x, y, vx, vy, at, life, color, size, panel } scene coords; panel -1 = screen
  floaters: [], // { x, y, panel, at, text, color }
  crosshair: { x: SCENE_W / 2, y: SCENE_H / 2, visible: false },
  pointer: { x: -100, y: -100, panel: -1, sceneX: 0, sceneY: 0 },
  buttons: [],
  hoverButton: null,
  winAt: 0,
  starsEarned: 0,
  starsAnnounced: 0,
  timeBonus: 0,
  isNewBest: false,
  lastTickSecond: -1,
  t: 0, // global clock, always running (title ambience)
  sceneT: 0, // scene clock, frozen while paused
};

let viewW = 0;
let viewH = 0;
let layoutCache = null;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  layoutCache = null;
}
window.addEventListener('resize', resize);
resize();

// Panel geometry: HUD on top, control bar at the bottom, two pictures
// between. Portrait windows stack the pictures instead of pairing them.
function layout() {
  if (layoutCache) return layoutCache;
  const hudH = viewW < 640 ? 58 : 66;
  const barH = 54;
  const pad = viewW < 640 ? 8 : 16;
  const gap = viewW < 640 ? 8 : 16;
  const availW = viewW - pad * 2;
  const availH = viewH - hudH - barH - pad * 1.4;
  let panelW;
  let panelH;
  let panels;
  if (viewW >= viewH * 0.92) {
    panelW = Math.min((availW - gap) / 2, availH * (SCENE_W / SCENE_H));
    panelH = panelW * (SCENE_H / SCENE_W);
    const totalW = panelW * 2 + gap;
    const x0 = (viewW - totalW) / 2;
    const y0 = hudH + (availH - panelH) / 2;
    panels = [
      { x: x0, y: y0, w: panelW, h: panelH },
      { x: x0 + panelW + gap, y: y0, w: panelW, h: panelH },
    ];
  } else {
    panelW = Math.min(availW, ((availH - gap) / 2) * (SCENE_W / SCENE_H));
    panelH = panelW * (SCENE_H / SCENE_W);
    const x0 = (viewW - panelW) / 2;
    const y0 = hudH + (availH - panelH * 2 - gap) / 2;
    panels = [
      { x: x0, y: y0, w: panelW, h: panelH },
      { x: x0, y: y0 + panelH + gap, w: panelW, h: panelH },
    ];
  }
  layoutCache = { hudH, barH, pad, panels, scale: panelW / SCENE_W };
  return layoutCache;
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function level() {
  return LEVELS[S.levelIndex];
}

function remaining() {
  return level().diffs.length - S.found.size;
}

// ---------------------------------------------------------------------------
// Flow
// ---------------------------------------------------------------------------
function startLevel(index) {
  S.levelIndex = clamp(index, 0, LEVELS.length - 1);
  S.screen = 'play';
  S.paused = false;
  S.found = new Set();
  S.foundAt = new Map();
  S.score = 0;
  S.combo = 0;
  S.lastFindAt = -Infinity;
  S.strikes = 0;
  S.timeLeft = level().time;
  S.hintsLeft = level().hints;
  S.hint = null;
  S.shake = 0;
  S.wrongMarks = [];
  S.alreadyMarks = [];
  S.particles = [];
  S.floaters = [];
  S.crosshair.visible = false;
  S.lastTickSecond = -1;
  announce(`${level().name}. Find ${level().diffs.length} differences in ${formatTime(level().time)}.`);
  sound.levelStart();
}

function goTitle() {
  S.screen = 'title';
  S.paused = false;
  S.hint = null;
}

function winLevel() {
  S.timeBonus = Math.ceil(S.timeLeft) * 10;
  S.score += S.timeBonus;
  const timeFrac = S.timeLeft / level().time;
  S.starsEarned = 1 + (S.strikes <= 2 ? 1 : 0) + (S.strikes === 0 && timeFrac > 0.32 ? 1 : 0);
  S.screen = 'win';
  S.winAt = S.t;
  S.starsAnnounced = 0;
  const prevBest = progress.best[S.levelIndex] || 0;
  S.isNewBest = S.score > prevBest;
  progress.best[S.levelIndex] = Math.max(prevBest, S.score);
  progress.stars[S.levelIndex] = Math.max(progress.stars[S.levelIndex] || 0, S.starsEarned);
  progress.unlocked = Math.max(progress.unlocked, Math.min(LEVELS.length, S.levelIndex + 2));
  saveProgress();
  announce(`Level complete. Score ${S.score}. ${S.starsEarned} of 3 stars.`);
  sound.win();
  // Confetti of drifting lantern sparks across the whole screen.
  const colors = ['#e8452c', '#f5c542', '#f28c28', '#e85d8a', '#7ac74f', '#4fb3c7'];
  for (let i = 0; i < 130; i++) {
    S.particles.push({
      x: Math.random() * viewW,
      y: -20 - Math.random() * viewH * 0.45,
      vx: (Math.random() - 0.5) * 46,
      vy: 66 + Math.random() * 110,
      at: S.t,
      life: 3.4 + Math.random() * 1.6,
      color: colors[i % colors.length],
      size: 3 + Math.random() * 4.5,
      panel: -1,
      sway: Math.random() * Math.PI * 2,
    });
  }
}

function loseLevel() {
  S.timeLeft = 0;
  S.screen = 'lose';
  S.combo = 0;
  announce(`Time is up. ${remaining()} difference${remaining() === 1 ? '' : 's'} remained.`);
  sound.lose();
}

function burst(sceneX, sceneY, panel) {
  const colors = ['#f5c542', '#ffe9b0', '#f28c28', '#ffffff'];
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 42 + Math.random() * 96;
    S.particles.push({
      x: sceneX,
      y: sceneY,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 26,
      at: S.sceneT,
      life: 0.65 + Math.random() * 0.4,
      color: colors[i % colors.length],
      size: 2 + Math.random() * 2.6,
      panel,
      sway: 0,
    });
  }
}

// The heart of the game: a mark attempt at scene coordinates, from either
// picture (panel 0/1) or the keyboard crosshair (panel -2, marks both).
function attemptMark(sceneX, sceneY, panel) {
  if (S.screen !== 'play' || S.paused) return;
  const diffs = level().diffs;
  let best = -1;
  let bestDist = Infinity;
  diffs.forEach((d, i) => {
    if (S.found.has(i)) return;
    const spots = d.x2 !== undefined ? [[d.x, d.y], [d.x2, d.y2]] : [[d.x, d.y]];
    for (const [sx, sy] of spots) {
      const dist = Math.hypot(sceneX - sx, sceneY - sy);
      if (dist <= d.r && dist < bestDist) {
        best = i;
        bestDist = dist;
      }
    }
  });

  if (best >= 0) {
    const d = diffs[best];
    S.found.add(best);
    S.foundAt.set(best, S.sceneT);
    S.combo = S.sceneT - S.lastFindAt <= 6 ? S.combo + 1 : 1;
    S.lastFindAt = S.sceneT;
    const points = 100 + (S.combo - 1) * 25;
    S.score += points;
    if (S.hint && S.hint.index === best) S.hint = null;
    burst(d.x, d.y, 0);
    burst(d.x, d.y, 1);
    if (d.x2 !== undefined) {
      burst(d.x2, d.y2, 0);
      burst(d.x2, d.y2, 1);
    }
    S.floaters.push({ x: d.x, y: d.y - 14, panel: panel === 1 ? 1 : 0, at: S.sceneT, text: `+${points}`, color: GOLD });
    sound.find(S.combo - 1);
    announce(`Found: ${d.label}. ${remaining()} to go.`);
    if (remaining() === 0) winLevel();
    return;
  }

  // Clicking an already-found difference is forgiven, just acknowledged.
  const already = diffs.some((d, i) => {
    if (!S.found.has(i)) return false;
    const spots = d.x2 !== undefined ? [[d.x, d.y], [d.x2, d.y2]] : [[d.x, d.y]];
    return spots.some(([sx, sy]) => Math.hypot(sceneX - sx, sceneY - sy) <= d.r);
  });
  if (already) {
    S.alreadyMarks.push({ x: sceneX, y: sceneY, panel: panel === 1 ? 1 : 0, at: S.sceneT });
    sound.already();
    return;
  }

  // A genuine miss: five seconds and a strike.
  S.strikes += 1;
  S.combo = 0;
  S.timeLeft -= 5;
  S.shake = 1;
  S.wrongMarks.push({ x: sceneX, y: sceneY, panel: panel === 1 ? 1 : 0, at: S.sceneT });
  S.floaters.push({ x: sceneX, y: sceneY - 14, panel: panel === 1 ? 1 : 0, at: S.sceneT, text: '-5s', color: '#ff7a6b' });
  sound.wrong();
  announce(`Not a difference. Five seconds lost, ${Math.max(0, Math.ceil(S.timeLeft))} seconds left.`);
  if (S.timeLeft <= 0) loseLevel();
}

function useHint() {
  if (S.screen !== 'play' || S.paused) return;
  const unfound = level().diffs.map((d, i) => i).filter((i) => !S.found.has(i));
  if (S.hintsLeft <= 0 || unfound.length === 0) {
    sound.already();
    return;
  }
  S.hintsLeft -= 1;
  S.score = Math.max(0, S.score - 150);
  const index = unfound[Math.floor(Math.random() * unfound.length)];
  S.hint = { index, until: S.sceneT + 1.9 };
  sound.hint();
  announce(`Hint used. Watch the pulsing ring. ${S.hintsLeft} hints left.`);
}

function toggleMute() {
  progress.muted = !progress.muted;
  sound.setMuted(progress.muted);
  saveProgress();
  if (!progress.muted) sound.click();
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------
function pointerScene(px, py) {
  const { panels, scale } = layout();
  for (let i = 0; i < 2; i++) {
    const p = panels[i];
    if (px >= p.x && px <= p.x + p.w && py >= p.y && py <= p.y + p.h) {
      return { panel: i, x: (px - p.x) / scale, y: (py - p.y) / scale };
    }
  }
  return null;
}

function buttonAt(px, py) {
  for (let i = S.buttons.length - 1; i >= 0; i--) {
    const b = S.buttons[i];
    if (!b.disabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
  }
  return null;
}

canvas.addEventListener('pointermove', (e) => {
  S.pointer.x = e.clientX;
  S.pointer.y = e.clientY;
  const hit = pointerScene(e.clientX, e.clientY);
  S.pointer.panel = hit ? hit.panel : -1;
  if (hit) {
    S.pointer.sceneX = hit.x;
    S.pointer.sceneY = hit.y;
  }
  const b = buttonAt(e.clientX, e.clientY);
  const key = b ? buttonKey(b) : null;
  if (key !== S.hoverKey) {
    S.hoverKey = key;
    if (b) sound.hover();
  }
  canvas.style.cursor = b ? 'pointer' : S.screen === 'play' && !S.paused ? 'crosshair' : 'default';
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sound.unlock();
  S.pointer.x = e.clientX;
  S.pointer.y = e.clientY;
  const b = buttonAt(e.clientX, e.clientY);
  if (b) {
    sound.click();
    b.action();
    return;
  }
  if (S.screen === 'play' && !S.paused) {
    const hit = pointerScene(e.clientX, e.clientY);
    if (hit) {
      S.crosshair.visible = false;
      attemptMark(hit.x, hit.y, hit.panel);
    }
  }
});

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  sound.unlock();

  if (key === 'm') {
    toggleMute();
    return;
  }

  if (S.screen === 'title') {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= LEVELS.length && n <= progress.unlocked) {
      sound.click();
      startLevel(n - 1);
    }
    return;
  }

  if (S.screen === 'win') {
    if (key === 'enter' || key === ' ') {
      if (S.levelIndex < LEVELS.length - 1) startLevel(S.levelIndex + 1);
      else goTitle();
    } else if (key === 'r') startLevel(S.levelIndex);
    else if (key === 'escape') goTitle();
    return;
  }

  if (S.screen === 'lose') {
    if (key === 'enter' || key === ' ' || key === 'r') startLevel(S.levelIndex);
    else if (key === 'escape') goTitle();
    return;
  }

  // In play.
  if (key === 'p' || key === 'escape') {
    S.paused = !S.paused;
    sound.click();
    return;
  }
  if (S.paused) return;
  if (key === 'h') {
    useHint();
    return;
  }
  const step = e.shiftKey ? 26 : 9;
  const moves = {
    arrowleft: [-step, 0], a: [-step, 0],
    arrowright: [step, 0], d: [step, 0],
    arrowup: [0, -step], w: [0, -step],
    arrowdown: [0, step], s: [0, step],
  };
  if (moves[key]) {
    S.crosshair.visible = true;
    S.crosshair.x = clamp(S.crosshair.x + moves[key][0], 6, SCENE_W - 6);
    S.crosshair.y = clamp(S.crosshair.y + moves[key][1], 6, SCENE_H - 6);
    return;
  }
  if (key === 'enter' || key === ' ') {
    S.crosshair.visible = true;
    attemptMark(S.crosshair.x, S.crosshair.y, -2);
  }
});

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------
function text(str, x, y, { size = 16, font = SANS, weight = 400, color = CREAM, align = 'left', alpha = 1, shadow = false } = {}) {
  g.save();
  g.globalAlpha = alpha;
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  if (shadow) {
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = 6;
    g.shadowOffsetY = 2;
  }
  g.fillStyle = color;
  g.fillText(str, x, y);
  g.restore();
}

function drawStar(cx, cy, r, filled, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.48;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  if (filled) {
    g.fillStyle = GOLD;
    g.fill();
    g.strokeStyle = '#b8860b';
    g.lineWidth = 1.4;
    g.stroke();
  } else {
    g.fillStyle = 'rgba(247,234,208,0.14)';
    g.fill();
    g.strokeStyle = 'rgba(247,234,208,0.4)';
    g.lineWidth = 1.4;
    g.stroke();
  }
  g.restore();
}

// Buttons are registered as they are drawn each frame; pointer events hit
// test against the previous frame's list. Hover is tracked by a geometry
// key because the button objects themselves are rebuilt every frame.
function buttonKey(b) {
  return `${b.label}|${Math.round(b.x)},${Math.round(b.y)}`;
}

function addButton(x, y, w, h, label, action, opts = {}) {
  const b = {
    x, y, w, h, label, action,
    disabled: !!opts.disabled,
    style: opts.style || 'normal',
    fontSize: opts.fontSize || 15,
  };
  S.buttons.push(b);
  if (!opts.invisible) drawButton(b);
  return b;
}

function drawButton(b) {
  const hover = !b.disabled && S.hoverKey === buttonKey(b);
  g.save();
  if (b.disabled) g.globalAlpha = 0.45;
  g.shadowColor = 'rgba(0,0,0,0.4)';
  g.shadowBlur = hover ? 12 : 6;
  g.shadowOffsetY = hover ? 3 : 2;
  if (b.style === 'primary') {
    const grad = g.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    grad.addColorStop(0, hover ? '#ffd970' : '#f5c542');
    grad.addColorStop(1, hover ? '#f0b93a' : '#dd9f26');
    g.fillStyle = grad;
  } else if (b.style === 'ghost') {
    g.fillStyle = hover ? 'rgba(247,234,208,0.16)' : 'rgba(247,234,208,0.05)';
  } else {
    g.fillStyle = hover ? '#4c3d78' : '#3a2f5c';
  }
  rr(g, b.x, b.y, b.w, b.h, 10);
  g.fill();
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
  g.strokeStyle = b.style === 'primary' ? 'rgba(140,90,10,0.65)' : 'rgba(245,197,66,0.45)';
  g.lineWidth = 1.4;
  rr(g, b.x, b.y, b.w, b.h, 10);
  g.stroke();
  text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, {
    size: b.fontSize,
    weight: 700,
    color: b.style === 'primary' ? INK : CREAM,
    align: 'center',
  });
  g.restore();
}

function drawBackground() {
  const grad = g.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, '#17122c');
  grad.addColorStop(0.55, '#201840');
  grad.addColorStop(1, '#2a1e42');
  g.fillStyle = grad;
  g.fillRect(0, 0, viewW, viewH);
  // A quiet starfield behind everything.
  const rng = makeRng(987654);
  for (let i = 0; i < 110; i++) {
    const x = rng() * viewW;
    const y = rng() * viewH * 0.75;
    const r = 0.6 + rng() * 1.3;
    const phase = rng() * Math.PI * 2;
    g.globalAlpha = 0.14 + 0.3 * (0.5 + 0.5 * Math.sin(S.t * 1.4 + phase));
    circle(g, x, y, r, '#ffeecf');
  }
  g.globalAlpha = 1;
  // Vignette.
  const vig = g.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.42, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,3,14,0.5)');
  g.fillStyle = vig;
  g.fillRect(0, 0, viewW, viewH);
}

// ---------------------------------------------------------------------------
// The two pictures
// ---------------------------------------------------------------------------
const EMPTY_SET = new Set();
let allDiffsCache = { level: -1, set: EMPTY_SET };
function allDiffs() {
  if (allDiffsCache.level !== S.levelIndex) {
    allDiffsCache = { level: S.levelIndex, set: new Set(level().diffs.map((d, i) => i)) };
  }
  return allDiffsCache.set;
}

function easeOutBack(f) {
  const c = 1.70158;
  const u = f - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

function markerRing(x, y, r, scalePop) {
  const radius = clamp(r * 0.94, 20, 42) * scalePop;
  glow(g, x, y, radius * 1.7, 'rgba(245,197,66,0.75)', 0.28);
  g.save();
  g.strokeStyle = GOLD;
  g.lineWidth = 3.4;
  g.setLineDash([11, 7]);
  g.lineDashOffset = -S.sceneT * 24;
  g.beginPath();
  g.arc(x, y, radius, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(x, y, radius - 4.5, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}

function drawPanel(panelIdx) {
  const { panels, scale } = layout();
  const p = panels[panelIdx];
  const shakeX = S.shake > 0 ? (Math.random() - 0.5) * 9 * S.shake : 0;
  const shakeY = S.shake > 0 ? (Math.random() - 0.5) * 7 * S.shake : 0;

  g.save();
  g.translate(shakeX, shakeY);
  // Frame with a soft drop shadow and a gilt inner line.
  g.shadowColor = 'rgba(0,0,0,0.55)';
  g.shadowBlur = 22;
  g.shadowOffsetY = 8;
  g.fillStyle = '#2c2145';
  rr(g, p.x - 6, p.y - 6, p.w + 12, p.h + 12, 16);
  g.fill();
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
  g.strokeStyle = 'rgba(245,197,66,0.55)';
  g.lineWidth = 1.6;
  rr(g, p.x - 6, p.y - 6, p.w + 12, p.h + 12, 16);
  g.stroke();

  g.save();
  rr(g, p.x, p.y, p.w, p.h, 11);
  g.clip();
  g.translate(p.x, p.y);
  g.scale(scale, scale);
  level().paint(g, panelIdx === 0 ? EMPTY_SET : allDiffs(), S.sceneT, makeRng(level().seed));

  // Hint pulse: expanding rings over the hiding place, on both pictures.
  if (S.hint && S.screen === 'play') {
    const d = level().diffs[S.hint.index];
    const spots = d.x2 !== undefined ? [[d.x, d.y], [d.x2, d.y2]] : [[d.x, d.y]];
    for (const [sx, sy] of spots) {
      glow(g, sx, sy, 52, 'rgba(245,197,66,0.9)', 0.3 + 0.16 * Math.sin(S.sceneT * 7));
      for (let k = 0; k < 3; k++) {
        const f = (S.sceneT * 0.85 + k / 3) % 1;
        g.strokeStyle = `rgba(245,197,66,${(1 - f) * 0.9})`;
        g.lineWidth = 3.2;
        g.beginPath();
        g.arc(sx, sy, 12 + f * 48, 0, Math.PI * 2);
        g.stroke();
      }
      sparkle(g, sx, sy, 9 + 2.5 * Math.sin(S.sceneT * 7), '#ffe9b0', 0.95);
    }
  }

  // On a loss, the ones that got away pulse in red.
  if (S.screen === 'lose') {
    level().diffs.forEach((d, i) => {
      if (S.found.has(i)) return;
      const spots = d.x2 !== undefined ? [[d.x, d.y], [d.x2, d.y2]] : [[d.x, d.y]];
      for (const [sx, sy] of spots) {
        const radius = clamp(d.r * 0.94, 20, 42) * (1 + 0.07 * Math.sin(S.t * 4.2));
        g.strokeStyle = '#ff6b5e';
        g.lineWidth = 3.4;
        g.setLineDash([9, 6]);
        g.lineDashOffset = S.t * 20;
        g.beginPath();
        g.arc(sx, sy, radius, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
    });
  }

  // Found markers, mirrored on both pictures.
  level().diffs.forEach((d, i) => {
    if (!S.found.has(i)) return;
    const age = S.sceneT - (S.foundAt.get(i) ?? 0);
    const pop = easeOutBack(clamp(age / 0.38, 0, 1));
    if (d.x2 !== undefined) {
      g.strokeStyle = 'rgba(245,197,66,0.55)';
      g.lineWidth = 2;
      g.setLineDash([4, 6]);
      g.beginPath();
      g.moveTo(d.x, d.y);
      g.lineTo(d.x2, d.y2);
      g.stroke();
      g.setLineDash([]);
      markerRing(d.x2, d.y2, d.r, pop);
    }
    markerRing(d.x, d.y, d.r, pop);
  });

  // Wrong-guess X marks and already-found acknowledgements (this panel only).
  for (const m of S.wrongMarks) {
    if (m.panel !== panelIdx) continue;
    const age = S.sceneT - m.at;
    if (age > 0.8) continue;
    const a = 1 - age / 0.8;
    g.strokeStyle = `rgba(255,81,71,${a})`;
    g.lineWidth = 4.6;
    g.lineCap = 'round';
    const s = 12;
    g.beginPath();
    g.moveTo(m.x - s, m.y - s); g.lineTo(m.x + s, m.y + s);
    g.moveTo(m.x + s, m.y - s); g.lineTo(m.x - s, m.y + s);
    g.stroke();
    g.strokeStyle = `rgba(255,81,71,${a * 0.55})`;
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(m.x, m.y, 16 + age * 26, 0, Math.PI * 2);
    g.stroke();
  }
  for (const m of S.alreadyMarks) {
    if (m.panel !== panelIdx) continue;
    const age = S.sceneT - m.at;
    if (age > 0.55) continue;
    g.strokeStyle = `rgba(245,197,66,${(1 - age / 0.55) * 0.9})`;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(m.x, m.y, 20 - age * 14, 0, Math.PI * 2);
    g.stroke();
  }

  // Hover ghost ring, mirrored faintly on the twin.
  if (S.screen === 'play' && !S.paused && S.pointer.panel >= 0 && !S.crosshair.visible) {
    const active = S.pointer.panel === panelIdx;
    g.strokeStyle = `rgba(255,240,200,${active ? 0.75 : 0.34})`;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(S.pointer.sceneX, S.pointer.sceneY, 15, 0, Math.PI * 2);
    g.stroke();
    circle(g, S.pointer.sceneX, S.pointer.sceneY, 2, `rgba(255,240,200,${active ? 0.9 : 0.45})`);
  }

  // Keyboard crosshair, shown on both pictures at once.
  if (S.screen === 'play' && !S.paused && S.crosshair.visible) {
    const { x, y } = S.crosshair;
    glow(g, x, y, 34, 'rgba(245,197,66,0.8)', 0.3);
    g.strokeStyle = GOLD;
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(x, y, 16, 0, Math.PI * 2);
    g.stroke();
    g.lineCap = 'round';
    g.beginPath();
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      g.moveTo(x + dx * 20, y + dy * 20);
      g.lineTo(x + dx * 27, y + dy * 27);
    }
    g.stroke();
    circle(g, x, y, 2.4, GOLD);
  }

  // Find-burst particles.
  for (const pt of S.particles) {
    if (pt.panel !== panelIdx) continue;
    const age = S.sceneT - pt.at;
    if (age < 0 || age > pt.life) continue;
    const px = pt.x + pt.vx * age;
    const py = pt.y + pt.vy * age + 95 * age * age;
    g.globalAlpha = 1 - age / pt.life;
    circle(g, px, py, pt.size * (1 - age / pt.life * 0.5), pt.color);
  }
  g.globalAlpha = 1;

  // Floating score text.
  for (const f of S.floaters) {
    if (f.panel !== panelIdx) continue;
    const age = S.sceneT - f.at;
    if (age < 0 || age > 1.15) continue;
    const alpha = age < 0.65 ? 1 : 1 - (age - 0.65) / 0.5;
    text(f.text, f.x, f.y - age * 36, { size: 21, weight: 800, color: f.color, align: 'center', alpha, shadow: true });
  }

  g.restore(); // un-clip scene

  // Picture label chip.
  const label = panelIdx === 0 ? 'ORIGINAL' : 'TWIN';
  g.font = `700 11px ${SANS}`;
  const labelW = g.measureText(label).width + 20;
  g.fillStyle = 'rgba(24,17,42,0.78)';
  rr(g, p.x + 10, p.y + 10, labelW, 22, 11);
  g.fill();
  g.strokeStyle = 'rgba(245,197,66,0.5)';
  g.lineWidth = 1.2;
  rr(g, p.x + 10, p.y + 10, labelW, 22, 11);
  g.stroke();
  text(label, p.x + 10 + labelW / 2, p.y + 21.5, { size: 11, weight: 700, color: GOLD, align: 'center' });
  g.restore(); // un-shake
}

// ---------------------------------------------------------------------------
// HUD and control bar
// ---------------------------------------------------------------------------
function drawHud() {
  const { hudH } = layout();
  g.fillStyle = 'rgba(20,14,38,0.72)';
  g.fillRect(0, 0, viewW, hudH);
  g.fillStyle = 'rgba(245,197,66,0.5)';
  g.fillRect(0, hudH - 1.5, viewW, 1.5);

  const narrow = viewW < 760;
  // Scene name, left.
  text(level().name, 18, narrow ? hudH / 2 : 24, { size: narrow ? 16 : 21, font: SERIF, weight: 700, color: CREAM });
  if (!narrow) text(level().place, 18, 47, { size: 12.5, color: 'rgba(247,234,208,0.62)' });

  // Found pips and remaining count, centre.
  const total = level().diffs.length;
  const pipGap = 22;
  const pipX0 = viewW / 2 - ((total - 1) * pipGap) / 2;
  for (let i = 0; i < total; i++) {
    const x = pipX0 + i * pipGap;
    if (i < S.found.size) {
      glow(g, x, 21, 13, 'rgba(245,197,66,0.9)', 0.5);
      circle(g, x, 21, 7, GOLD);
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - 3.4, 21.4);
      g.lineTo(x - 0.8, 24);
      g.lineTo(x + 3.8, 17.8);
      g.stroke();
    } else {
      g.strokeStyle = 'rgba(247,234,208,0.55)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.arc(x, 21, 7, 0, Math.PI * 2);
      g.stroke();
      circle(g, x, 21, 2, 'rgba(247,234,208,0.4)');
    }
  }
  const left = remaining();
  text(left === 0 ? 'All found!' : `${left} to find`, viewW / 2, hudH - 15, {
    size: 16, weight: 800, color: left === 0 ? '#7ac74f' : GOLD, align: 'center',
  });
  if (S.strikes > 0) {
    text('✕'.repeat(Math.min(S.strikes, 8)), viewW / 2 + ((total - 1) * pipGap) / 2 + 26, 21, {
      size: 13, weight: 700, color: '#ff7a6b',
    });
  }

  // Score, combo and timer, right.
  const rightX = viewW - 18;
  const timeDanger = S.timeLeft <= 20 && S.screen === 'play';
  const timePulse = timeDanger ? 0.72 + 0.28 * Math.sin(S.t * 7) : 1;
  text(formatTime(S.timeLeft), rightX, 22, {
    size: 25, weight: 800, color: timeDanger ? '#ff6b5e' : CREAM, align: 'right', alpha: timePulse,
  });
  const scoreText = `SCORE ${S.score.toLocaleString('en-US')}`;
  g.font = `700 13px ${SANS}`;
  const scoreW = g.measureText(scoreText).width;
  text(scoreText, rightX - (narrow ? 86 : 104), 22, { size: 13, weight: 700, color: 'rgba(247,234,208,0.85)', align: 'right' });
  if (S.combo >= 2 && S.screen === 'play') {
    const comboFrac = clamp(1 - (S.sceneT - S.lastFindAt) / 6, 0, 1);
    const comboLabel = `COMBO ×${S.combo}`;
    text(comboLabel, rightX - (narrow ? 86 : 104) - scoreW - 14, 22, {
      size: 13, weight: 800, color: '#f28c28', align: 'right',
    });
    g.font = `800 13px ${SANS}`;
    const comboW = g.measureText(comboLabel).width;
    g.fillStyle = 'rgba(242,140,40,0.35)';
    g.fillRect(rightX - (narrow ? 86 : 104) - scoreW - 14 - comboW, 32, comboW, 3);
    g.fillStyle = '#f28c28';
    g.fillRect(rightX - (narrow ? 86 : 104) - scoreW - 14 - comboW, 32, comboW * comboFrac, 3);
  }
  // Timer bar.
  const barW = narrow ? 170 : 230;
  const barX = rightX - barW;
  const frac = clamp(S.timeLeft / level().time, 0, 1);
  g.fillStyle = 'rgba(247,234,208,0.16)';
  rr(g, barX, hudH - 18, barW, 8, 4);
  g.fill();
  const barColor = frac > 0.45 ? '#7ac74f' : frac > 0.22 ? '#f5c542' : '#ff6b5e';
  if (frac > 0) {
    g.fillStyle = barColor;
    rr(g, barX, hudH - 18, Math.max(8, barW * frac), 8, 4);
    g.fill();
  }
}

function drawControlBar() {
  const { barH } = layout();
  const y = viewH - barH + 9;
  const h = 36;
  let x = 16;
  const hintLabel = `Hint ×${S.hintsLeft}`;
  addButton(x, y, 104, h, hintLabel, useHint, { disabled: S.hintsLeft <= 0 || S.screen !== 'play' });
  x += 114;
  addButton(x, y, 92, h, S.paused ? 'Resume' : 'Pause', () => { S.paused = !S.paused; });
  x += 102;
  addButton(x, y, 92, h, 'Restart', () => startLevel(S.levelIndex));
  x += 102;
  addButton(x, y, 84, h, 'Menu', goTitle);
  addButton(viewW - 16 - 118, y, 118, h, progress.muted ? 'Sound: Off' : 'Sound: On', toggleMute);
  if (viewW >= 900) {
    text('Click a difference · H hint · P pause · M mute · Arrow keys + Enter to mark', viewW / 2 + 60, y + h / 2 + 1, {
      size: 12.5, color: 'rgba(247,234,208,0.5)', align: 'center',
    });
  }
}

// ---------------------------------------------------------------------------
// Title screen with scene-select cards (live-painted previews, cached)
// ---------------------------------------------------------------------------
const previewCache = [];
function scenePreview(index) {
  if (!previewCache[index]) {
    const c = document.createElement('canvas');
    c.width = SCENE_W;
    c.height = SCENE_H;
    const cg = c.getContext('2d');
    LEVELS[index].paint(cg, EMPTY_SET, 2.4, makeRng(LEVELS[index].seed));
    previewCache[index] = c;
  }
  return previewCache[index];
}

function drawTitle() {
  // A string of festival lanterns across the top, two heroes at the corners.
  const palette = ['#e8452c', '#f28c28', '#f5c542', '#e85d8a'];
  g.strokeStyle = 'rgba(20,14,34,0.8)';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const f = i / 40;
    const x = lerp(-10, viewW + 10, f);
    const y = 6 + Math.sin(f * Math.PI) * 44;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  const lanternCount = Math.max(5, Math.floor(viewW / 150));
  for (let i = 0; i < lanternCount; i++) {
    const f = (i + 0.5) / lanternCount;
    const x = lerp(-10, viewW + 10, f);
    const y = 6 + Math.sin(f * Math.PI) * 44;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + 14);
    g.stroke();
    lantern(g, x, y + 30, 15, palette[i % palette.length], { t: S.t, sway: 0.05 });
  }
  lantern(g, 64, 128, 34, '#e8452c', { t: S.t, sway: 0.04 });
  lantern(g, viewW - 64, 128, 34, '#f28c28', { t: S.t, sway: 0.04 });
  g.strokeStyle = 'rgba(20,14,34,0.85)';
  g.beginPath();
  g.moveTo(64, 40); g.lineTo(64, 96);
  g.moveTo(viewW - 64, 40); g.lineTo(viewW - 64, 96);
  g.stroke();

  const titleSize = clamp(viewW * 0.072, 36, 70);
  glow(g, viewW / 2, 118, 240, 'rgba(245,197,66,0.55)', 0.22);
  text('Twin Lanterns', viewW / 2, 116, {
    size: titleSize, font: SERIF, weight: 700, color: GOLD, align: 'center', shadow: true,
  });
  text('A spot-the-difference festival', viewW / 2, 116 + titleSize * 0.62, {
    size: clamp(viewW * 0.02, 14, 20), font: SERIF, color: CREAM, align: 'center', alpha: 0.92,
  });
  text('Two pictures, seven small changes. Click either picture where they differ — find them all before time runs out.', viewW / 2, 116 + titleSize * 0.62 + 30, {
    size: 13.5, color: 'rgba(247,234,208,0.68)', align: 'center',
  });

  // Scene cards.
  const cols = viewW >= 1020 ? 5 : viewW >= 640 ? 3 : 2;
  const rows = Math.ceil(LEVELS.length / cols);
  const gapX = 16;
  const cardW = Math.min(224, (viewW - 48 - gapX * (cols - 1)) / cols);
  const previewH = cardW * (SCENE_H / SCENE_W);
  const cardH = previewH + 82;
  const gridW = cols * cardW + (cols - 1) * gapX;
  const gridX = (viewW - gridW) / 2;
  const gridY = Math.min(viewH - rows * cardH - (rows - 1) * 16 - 64, 252);
  LEVELS.forEach((lv, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = gridX + col * (cardW + gapX);
    const y = gridY + row * (cardH + 16);
    const unlocked = i < progress.unlocked;
    const b = addButton(x, y, cardW, cardH, lv.name, () => startLevel(i), { invisible: true, disabled: !unlocked });
    const hover = unlocked && S.hoverKey === buttonKey(b);
    const lift = hover ? -5 : 0;
    g.save();
    g.translate(0, lift);
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = hover ? 20 : 12;
    g.shadowOffsetY = hover ? 10 : 6;
    g.fillStyle = '#2c2145';
    rr(g, x, y, cardW, cardH, 14);
    g.fill();
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.strokeStyle = hover ? GOLD : 'rgba(245,197,66,0.4)';
    g.lineWidth = hover ? 2.4 : 1.4;
    rr(g, x, y, cardW, cardH, 14);
    g.stroke();
    // Preview picture.
    g.save();
    rr(g, x + 7, y + 7, cardW - 14, previewH - 4, 9);
    g.clip();
    g.drawImage(scenePreview(i), x + 7, y + 7, cardW - 14, previewH - 4);
    if (!unlocked) {
      g.fillStyle = 'rgba(16,11,30,0.72)';
      g.fillRect(x + 7, y + 7, cardW - 14, previewH - 4);
    }
    g.restore();
    if (!unlocked) {
      // Padlock.
      const lx = x + cardW / 2;
      const ly = y + previewH / 2;
      g.strokeStyle = GOLD;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(lx, ly - 8, 11, Math.PI, 0);
      g.stroke();
      g.fillStyle = GOLD;
      rr(g, lx - 15, ly - 8, 30, 24, 5);
      g.fill();
      circle(g, lx, ly + 2, 4, INK);
      g.fillRect(lx - 1.8, ly + 2, 3.6, 8);
      text('Locked', lx, ly + 34, { size: 13, weight: 700, color: GOLD, align: 'center' });
    }
    text(`${i + 1}. ${lv.name}`, x + cardW / 2, y + previewH + 20, {
      size: cardW < 190 ? 13.5 : 15.5, font: SERIF, weight: 700, color: CREAM, align: 'center',
    });
    text(`${lv.diffs.length} differences · ${formatTime(lv.time)}`, x + cardW / 2, y + previewH + 41, {
      size: 12, color: 'rgba(247,234,208,0.62)', align: 'center',
    });
    const earned = progress.stars[i] || 0;
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      drawStar(x + cardW / 2 + (sIdx - 1) * 26, y + previewH + 63, 9.5, sIdx < earned);
    }
    if (progress.best[i]) {
      text(`Best ${progress.best[i].toLocaleString('en-US')}`, x + cardW - 10, y + previewH + 63, {
        size: 11, weight: 700, color: 'rgba(245,197,66,0.85)', align: 'right',
      });
    }
    g.restore();
  });

  // Footer: total stars, controls, sound.
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  drawStar(34, viewH - 34, 11, totalStars > 0);
  text(`${totalStars} / ${LEVELS.length * 3} stars`, 52, viewH - 33, {
    size: 15, weight: 700, color: CREAM,
  });
  if (viewW >= 860) {
    text('Mouse / touch to mark · Arrow keys + Enter · H hint · P pause · M mute · Keys 1-5 pick a scene', viewW / 2 + 70, viewH - 33, {
      size: 12.5, color: 'rgba(247,234,208,0.5)', align: 'center',
    });
  }
  addButton(viewW - 16 - 118, 64, 118, 36, progress.muted ? 'Sound: Off' : 'Sound: On', toggleMute);
}

// ---------------------------------------------------------------------------
// Overlays: pause, win, lose
// ---------------------------------------------------------------------------
function overlayCard(w, h) {
  const x = (viewW - w) / 2;
  const y = (viewH - h) / 2;
  g.shadowColor = 'rgba(0,0,0,0.6)';
  g.shadowBlur = 30;
  g.shadowOffsetY = 12;
  g.fillStyle = 'rgba(36,27,56,0.97)';
  rr(g, x, y, w, h, 20);
  g.fill();
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
  g.strokeStyle = 'rgba(245,197,66,0.65)';
  g.lineWidth = 1.8;
  rr(g, x, y, w, h, 20);
  g.stroke();
  // Little lanterns on the card corners.
  lantern(g, x + 26, y + 30, 13, '#e8452c', { t: S.t, sway: 0.05 });
  lantern(g, x + w - 26, y + 30, 13, '#f28c28', { t: S.t, sway: 0.05 });
  return { x, y, w, h };
}

function dimScreen(alpha) {
  g.fillStyle = `rgba(10,7,24,${alpha})`;
  g.fillRect(0, 0, viewW, viewH);
}

function drawPause() {
  dimScreen(0.58);
  const w = Math.min(440, viewW - 36);
  const card = overlayCard(w, 348);
  const cx = viewW / 2;
  text('Paused', cx, card.y + 52, { size: 36, font: SERIF, weight: 700, color: GOLD, align: 'center' });
  text(level().name, cx, card.y + 88, { size: 15, color: 'rgba(247,234,208,0.75)', align: 'center' });
  const lines = [
    `${S.found.size} of ${level().diffs.length} differences found · ${formatTime(S.timeLeft)} left`,
    'Click either picture where the twins differ.',
    'Wrong guesses cost 5 seconds. Hints cost 150 points.',
  ];
  lines.forEach((line, i) => {
    text(line, cx, card.y + 122 + i * 24, { size: 13.5, color: 'rgba(247,234,208,0.68)', align: 'center' });
  });
  const bw = Math.min(240, w - 80);
  addButton(cx - bw / 2, card.y + 196, bw, 44, 'Resume', () => { S.paused = false; }, { style: 'primary', fontSize: 17 });
  addButton(cx - bw / 2, card.y + 250, bw / 2 - 6, 40, 'Restart', () => startLevel(S.levelIndex));
  addButton(cx + 6, card.y + 250, bw / 2 - 6, 40, 'Menu', goTitle);
  addButton(cx - bw / 2, card.y + 298, bw, 36, progress.muted ? 'Sound: Off' : 'Sound: On', toggleMute, { style: 'ghost' });
}

function drawWin() {
  dimScreen(0.42);
  const w = Math.min(520, viewW - 36);
  const card = overlayCard(w, 404);
  const cx = viewW / 2;
  const lastLevel = S.levelIndex === LEVELS.length - 1;
  text(lastLevel ? 'Festival Complete!' : 'Scene Complete!', cx, card.y + 54, {
    size: 37, font: SERIF, weight: 700, color: GOLD, align: 'center', shadow: true,
  });
  text(lastLevel ? 'All five scenes solved — sharp eyes!' : level().name, cx, card.y + 90, {
    size: 15, color: 'rgba(247,234,208,0.78)', align: 'center',
  });
  // Stars pop in one by one.
  for (let i = 0; i < 3; i++) {
    const appearAt = S.winAt + 0.35 + i * 0.38;
    const f = clamp((S.t - appearAt) / 0.34, 0, 1);
    const scale = i < S.starsEarned ? easeOutBack(f) : 1;
    if (i < S.starsEarned && f > 0) glow(g, cx + (i - 1) * 76, card.y + 142, 44, 'rgba(245,197,66,0.85)', 0.4 * f);
    drawStar(cx + (i - 1) * 76, card.y + 142, 30 * Math.max(0.001, scale), i < S.starsEarned);
  }
  const rows = [
    ['Time bonus', `+${S.timeBonus.toLocaleString('en-US')}`],
    ['Strikes', `${S.strikes}`],
    ['Hints used', `${level().hints - S.hintsLeft}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = card.y + 196 + i * 27;
    text(label, cx - 130, y, { size: 14.5, color: 'rgba(247,234,208,0.7)' });
    text(value, cx + 130, y, { size: 14.5, weight: 700, color: CREAM, align: 'right' });
  });
  g.fillStyle = 'rgba(245,197,66,0.4)';
  g.fillRect(cx - 130, card.y + 274, 260, 1.4);
  text('Score', cx - 130, card.y + 296, { size: 17, font: SERIF, weight: 700, color: CREAM });
  text(S.score.toLocaleString('en-US'), cx + 130, card.y + 296, {
    size: 24, weight: 800, color: GOLD, align: 'right',
  });
  if (S.isNewBest) {
    text('New best!', cx, card.y + 322, { size: 13, weight: 800, color: '#7ac74f', align: 'center' });
  }
  const by = card.y + 338;
  if (!lastLevel) {
    addButton(cx - 216, by, 196, 46, 'Next Scene', () => startLevel(S.levelIndex + 1), { style: 'primary', fontSize: 17 });
    addButton(cx - 8, by, 104, 46, 'Replay', () => startLevel(S.levelIndex));
    addButton(cx + 108, by, 104, 46, 'Menu', goTitle);
  } else {
    addButton(cx - 170, by, 160, 46, 'Play Again', () => startLevel(0), { style: 'primary', fontSize: 17 });
    addButton(cx + 10, by, 160, 46, 'Menu', goTitle);
  }
}

function drawLose() {
  dimScreen(0.36);
  const w = Math.min(480, viewW - 36);
  const card = overlayCard(w, 318);
  const cx = viewW / 2;
  text('The Lanterns Dim…', cx, card.y + 54, {
    size: 35, font: SERIF, weight: 700, color: '#ffb35c', align: 'center', shadow: true,
  });
  const left = remaining();
  text(`Time ran out with ${left} difference${left === 1 ? '' : 's'} still hiding.`, cx, card.y + 96, {
    size: 15.5, color: CREAM, align: 'center',
  });
  text('They are circled in red on both pictures — take a look,', cx, card.y + 124, {
    size: 13.5, color: 'rgba(247,234,208,0.68)', align: 'center',
  });
  text('then light the lanterns and try again.', cx, card.y + 146, {
    size: 13.5, color: 'rgba(247,234,208,0.68)', align: 'center',
  });
  const missed = level().diffs.filter((d, i) => !S.found.has(i)).map((d) => d.label);
  missed.slice(0, 3).forEach((label, i) => {
    text(`· ${label}`, cx, card.y + 178 + i * 22, { size: 13, color: 'rgba(255,170,150,0.9)', align: 'center' });
  });
  const by = card.y + 248;
  addButton(cx - 196, by, 184, 46, 'Try Again', () => startLevel(S.levelIndex), { style: 'primary', fontSize: 17 });
  addButton(cx + 12, by, 184, 46, 'Menu', goTitle);
}

// Screen-space confetti (win celebration).
function drawConfetti() {
  for (const pt of S.particles) {
    if (pt.panel !== -1) continue;
    const age = S.t - pt.at;
    if (age < 0 || age > pt.life) continue;
    const px = pt.x + pt.vx * age + Math.sin(age * 2.6 + pt.sway) * 22;
    const py = pt.y + pt.vy * age;
    g.save();
    g.globalAlpha = clamp(1.15 - age / pt.life, 0, 1);
    g.translate(px, py);
    g.rotate(age * 2.2 + pt.sway);
    g.fillStyle = pt.color;
    g.beginPath();
    g.ellipse(0, 0, pt.size, pt.size * 0.62, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
}

// ---------------------------------------------------------------------------
// Update and main loop
// ---------------------------------------------------------------------------
function update(dt) {
  S.t += dt;
  S.shake = Math.max(0, S.shake - dt * 2.7);

  if (S.screen === 'play' && !S.paused) {
    S.sceneT += dt;
    if (!shotMode) {
      S.timeLeft -= dt;
      const whole = Math.ceil(S.timeLeft);
      if (whole !== S.lastTickSecond) {
        S.lastTickSecond = whole;
        if (whole <= 10 && whole > 0) sound.tick();
      }
      if (S.timeLeft <= 0) loseLevel();
    }
    if (S.combo > 0 && S.sceneT - S.lastFindAt > 6) S.combo = 0;
    if (S.hint && S.sceneT > S.hint.until) S.hint = null;
  } else if (S.screen === 'win' || S.screen === 'lose') {
    S.sceneT += dt;
    if (S.screen === 'win') {
      const shown = clamp(Math.floor((S.t - S.winAt - 0.35) / 0.38) + 1, 0, S.starsEarned);
      while (S.starsAnnounced < shown) {
        sound.star(S.starsAnnounced);
        S.starsAnnounced += 1;
      }
    }
  }

  S.particles = S.particles.filter((pt) => {
    const age = (pt.panel === -1 ? S.t : S.sceneT) - pt.at;
    return age <= pt.life;
  });
  S.floaters = S.floaters.filter((f) => S.sceneT - f.at <= 1.2);
  S.wrongMarks = S.wrongMarks.filter((m) => S.sceneT - m.at <= 0.85);
  S.alreadyMarks = S.alreadyMarks.filter((m) => S.sceneT - m.at <= 0.6);
}

function draw() {
  S.buttons = [];
  drawBackground();
  if (S.screen === 'title') {
    drawTitle();
    return;
  }
  drawPanel(0);
  drawPanel(1);
  drawHud();
  drawControlBar();
  if (S.paused && S.screen === 'play') drawPause();
  if (S.screen === 'win') {
    drawWin();
    drawConfetti();
  }
  if (S.screen === 'lose') drawLose();
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = clamp((now - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// Screenshot states (?shot=cover|play|win|title) — deterministic setups for
// the store page, also handy for a quick visual check of each screen.
// ---------------------------------------------------------------------------
function setupShot(name) {
  S.t = 3.2;
  if (name === 'title') {
    progress.unlocked = 4;
    progress.stars = { 0: 3, 1: 2, 2: 3 };
    progress.best = { 0: 1840, 1: 1325, 2: 1610 };
    goTitle();
  } else if (name === 'cover') {
    startLevel(0);
    S.sceneT = 3.2;
    for (const i of [0, 1, 4]) {
      S.found.add(i);
      S.foundAt.set(i, S.sceneT - 2);
    }
    S.score = 450;
    S.timeLeft = 97;
    S.hintsLeft = 3;
  } else if (name === 'play') {
    startLevel(1);
    S.sceneT = 3.2;
    for (const i of [1, 2]) {
      S.found.add(i);
      S.foundAt.set(i, S.sceneT - 2);
    }
    S.score = 325;
    S.strikes = 1;
    S.timeLeft = 82;
    S.hintsLeft = 2;
    S.hint = { index: 4, until: S.sceneT + 9999 };
    S.crosshair = { x: 296, y: 76, visible: true };
  } else if (name === 'win') {
    startLevel(0);
    S.sceneT = 3.2;
    level().diffs.forEach((d, i) => {
      S.found.add(i);
      S.foundAt.set(i, S.sceneT - 2);
    });
    S.score = 840;
    S.timeLeft = 62;
    S.strikes = 0;
    S.hintsLeft = 2;
    progress.best = {};
    progress.stars = {};
    winLevel();
    S.winAt = S.t - 1.9;
    S.starsAnnounced = S.starsEarned;
    for (const pt of S.particles) pt.at -= 1.15;
  }
}

if (shotMode) setupShot(shotMode);
else if (params.get('level')) startLevel(clamp(parseInt(params.get('level'), 10) - 1 || 0, 0, LEVELS.length - 1));

announce('Twin Lanterns. Choose a scene to begin.');
requestAnimationFrame(frame);

// A small handle for automated checks: state, level jump, synthetic marks.
window.__game = {
  state: S,
  levels: LEVELS,
  startLevel,
  markAt: (x, y, panel = 0) => attemptMark(x, y, panel),
  useHint,
  layout,
  progress,
};
