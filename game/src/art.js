// Twin Lanterns — procedural art helpers. Every picture in the game is drawn
// with canvas paths at runtime; there are no image assets. Scenes are painted
// in a fixed 480x360 logical space and scaled into their panel, so a helper
// only ever thinks in scene coordinates.
//
// Determinism rule: painters receive a freshly seeded rng on every call and
// must consume it identically for both pictures, otherwise the background
// decoration itself would drift between the twins. Difference elements are
// therefore drawn from hard-coded coordinates, never from the shared rng.

export const SCENE_W = 480;
export const SCENE_H = 360;

// Small fast seeded PRNG (mulberry32) for stars, speckles, cobbles and grass.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Rounded-rectangle path (not filled/stroked — caller decides).
export function rr(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.lineTo(x + w - rad, y);
  g.arcTo(x + w, y, x + w, y + rad, rad);
  g.lineTo(x + w, y + h - rad);
  g.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  g.lineTo(x + rad, y + h);
  g.arcTo(x, y + h, x, y + h - rad, rad);
  g.lineTo(x, y + rad);
  g.arcTo(x, y, x + rad, y, rad);
  g.closePath();
}

export function circle(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
}

export function ellipse(g, x, y, rx, ry, fill, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
}

// Vertical gradient fill over a rect; stops are [offset, color] pairs.
export function vgrad(g, x, y, w, h, stops) {
  const grad = g.createLinearGradient(x, y, x, y + h);
  for (const [off, color] of stops) grad.addColorStop(off, color);
  g.fillStyle = grad;
  g.fillRect(x, y, w, h);
  return grad;
}

// Radial glow centred on a point — lantern light, lamp halos, sun bloom.
export function glow(g, x, y, r, color, alpha = 0.35) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = grad;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// Soft contact shadow under an object standing on the ground.
export function groundShadow(g, x, y, rx, alpha = 0.22) {
  ellipse(g, x, y, rx, rx * 0.22, `rgba(10,6,20,${alpha})`);
}

// A four-point sparkle star (the twinkling kind), sized by radius.
export function sparkle(g, x, y, r, color, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y);
  g.quadraticCurveTo(x, y, x, y - r);
  g.fill();
  g.restore();
}

// Scattered star field. Consumes the rng in a fixed pattern: x, y, r, phase.
export function starField(g, rng, count, { x0 = 0, y0 = 0, x1 = SCENE_W, y1 = 200, t = 0, color = '#fff6dd' } = {}) {
  for (let i = 0; i < count; i++) {
    const x = lerp(x0, x1, rng());
    const y = lerp(y0, y1, rng());
    const r = 0.7 + rng() * 1.5;
    const phase = rng() * Math.PI * 2;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + phase);
    g.globalAlpha = 0.35 + 0.6 * tw;
    circle(g, x, y, r, color);
    if (r > 1.9) sparkle(g, x, y, r * 3.2, color, 0.5 * tw);
  }
  g.globalAlpha = 1;
}

// The moon. `crescent` bites a shadow disc out of the lit face.
export function moon(g, x, y, r, { crescent = false, color = '#f7ead0', shadow = '#2a2350' } = {}) {
  glow(g, x, y, r * 3.1, 'rgba(247,234,208,0.55)', 0.5);
  circle(g, x, y, r, color);
  // Craters, fixed offsets so both twins match exactly.
  const craters = [[-0.34, -0.2, 0.16], [0.22, 0.3, 0.2], [0.4, -0.34, 0.11], [-0.08, 0.52, 0.12]];
  g.fillStyle = 'rgba(190,168,128,0.5)';
  for (const [cx, cy, cr] of craters) {
    g.beginPath();
    g.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2);
    g.fill();
  }
  if (crescent) {
    circle(g, x + r * 0.52, y - r * 0.18, r * 0.88, shadow);
  }
  g.strokeStyle = 'rgba(120,96,60,0.35)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}

// A puffy cartoon cloud built from overlapping ellipses.
export function cloud(g, x, y, s, color, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = color;
  const puffs = [[0, 0, 30, 15], [-26, 4, 22, 12], [26, 4, 24, 13], [-8, -9, 22, 14], [14, -7, 18, 12]];
  for (const [px, py, rx, ry] of puffs) {
    g.beginPath();
    g.ellipse(x + px * s, y + py * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

// A ribbed paper lantern: glowing body, meridian ribs, caps and a tassel.
// `sway` tilts it a touch; both pictures share the same clock, so the sway
// is identical on each side and never reads as a difference.
export function lantern(g, x, y, r, color, { t = 0, sway = 0, lit = true, rib = 'rgba(90,20,10,0.35)' } = {}) {
  const tilt = Math.sin(t * 1.3 + x * 0.05) * sway;
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  if (lit) glow(g, 0, 0, r * 2.6, color, 0.4);
  const body = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r * 1.25);
  body.addColorStop(0, '#fff3d6');
  body.addColorStop(0.35, color);
  body.addColorStop(1, shade(color, -42));
  g.fillStyle = body;
  g.beginPath();
  g.ellipse(0, 0, r, r * 0.86, 0, 0, Math.PI * 2);
  g.fill();
  // Meridian ribs.
  g.strokeStyle = rib;
  g.lineWidth = Math.max(1, r * 0.045);
  for (const f of [-0.72, -0.38, 0, 0.38, 0.72]) {
    g.beginPath();
    g.ellipse(0, 0, Math.abs(f) * r + 0.01, r * 0.86, 0, 0, Math.PI * 2);
    if (f !== 0) g.stroke();
  }
  g.beginPath();
  g.moveTo(0, -r * 0.86);
  g.lineTo(0, r * 0.86);
  g.stroke();
  // Top and bottom caps.
  g.fillStyle = '#8a5a2b';
  rr(g, -r * 0.34, -r * 0.98, r * 0.68, r * 0.2, r * 0.07);
  g.fill();
  rr(g, -r * 0.34, r * 0.8, r * 0.68, r * 0.2, r * 0.07);
  g.fill();
  // Tassel threads.
  g.strokeStyle = '#d9a441';
  g.lineWidth = Math.max(1, r * 0.05);
  for (const f of [-0.16, -0.05, 0.05, 0.16]) {
    g.beginPath();
    g.moveTo(f * r, r * 0.98);
    g.quadraticCurveTo(f * r * 1.6, r * 1.22, f * r * 2.1, r * 1.42);
    g.stroke();
  }
  g.restore();
}

// A small star-shaped festival lantern, the kind hung for luck.
export function starLantern(g, x, y, r, color, t = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(Math.sin(t * 1.1 + x) * 0.06);
  glow(g, 0, 0, r * 2.4, color, 0.45);
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.48;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(90,50,0,0.4)';
  g.lineWidth = 1.2;
  g.stroke();
  circle(g, 0, 0, r * 0.2, '#fff3d6');
  g.restore();
}

// Darken (negative amt) or lighten a #rrggbb colour.
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255);
  const gg = clamp(((n >> 8) & 0xff) + amt, 0, 255);
  const b = clamp((n & 0xff) + amt, 0, 255);
  return `rgb(${r},${gg},${b})`;
}

// A lit (or dark) window with frame and cross muntins.
export function windowPane(g, x, y, w, h, { lit = true, frame = '#2c2138', glass = '#ffd98a' } = {}) {
  g.fillStyle = frame;
  rr(g, x - 2, y - 2, w + 4, h + 4, 3);
  g.fill();
  if (lit) {
    const grad = g.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#fff0c0');
    grad.addColorStop(1, glass);
    g.fillStyle = grad;
  } else {
    g.fillStyle = '#232a42';
  }
  g.fillRect(x, y, w, h);
  g.strokeStyle = frame;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x + w / 2, y);
  g.lineTo(x + w / 2, y + h);
  g.moveTo(x, y + h / 2);
  g.lineTo(x + w, y + h / 2);
  g.stroke();
}

// Striped market awning with a scalloped front edge.
export function awning(g, x, y, w, h, c1, c2, stripes = 7) {
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? c1 : c2;
    g.beginPath();
    g.moveTo(x + i * sw, y);
    g.lineTo(x + (i + 1) * sw, y);
    g.lineTo(x + (i + 1) * sw + 5, y + h);
    g.lineTo(x + i * sw + 5, y + h);
    g.closePath();
    g.fill();
    // Scallop along the lower edge.
    g.beginPath();
    g.arc(x + i * sw + sw / 2 + 5, y + h, sw / 2, 0, Math.PI);
    g.fill();
  }
  g.strokeStyle = 'rgba(40,20,10,0.25)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w, y);
  g.stroke();
}

// A pyramid pile of round fruit in a shallow crate.
export function fruitPile(g, x, y, r, color, leaf = '#4d8f3a') {
  groundShadow(g, x, y + r * 0.9, r * 1.7, 0.18);
  const rows = [[-1.15, 0.55], [0, 0.62], [1.15, 0.55], [-0.58, -0.05], [0.58, -0.05], [0, -0.62]];
  for (const [fx, fy] of rows) {
    const cx = x + fx * r;
    const cy = y + fy * r;
    const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.2, cx, cy, r * 1.05);
    grad.addColorStop(0, shade(color, 52));
    grad.addColorStop(1, shade(color, -30));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    g.fill();
  }
  // One leaf on the top fruit.
  g.fillStyle = leaf;
  g.beginPath();
  g.ellipse(x + r * 0.28, y - r * 1.28, r * 0.34, r * 0.16, -0.6, 0, Math.PI * 2);
  g.fill();
}

export function crate(g, x, y, w, h, color = '#9a6b3f') {
  g.fillStyle = color;
  rr(g, x, y, w, h, 3);
  g.fill();
  g.strokeStyle = shade(color, -38);
  g.lineWidth = 2;
  g.strokeRect(x + 2, y + 2, w - 4, h - 4);
  g.beginPath();
  g.moveTo(x, y + h / 2);
  g.lineTo(x + w, y + h / 2);
  g.moveTo(x, y);
  g.lineTo(x + w, y + h);
  g.moveTo(x + w, y);
  g.lineTo(x, y + h);
  g.globalAlpha = 0.45;
  g.stroke();
  g.globalAlpha = 1;
}

export function barrel(g, x, y, w, h, color = '#8a5a33') {
  groundShadow(g, x + w / 2, y + h, w * 0.62);
  const grad = g.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, shade(color, -34));
  grad.addColorStop(0.5, shade(color, 26));
  grad.addColorStop(1, shade(color, -34));
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(x + 3, y);
  g.quadraticCurveTo(x - 3, y + h / 2, x + 3, y + h);
  g.lineTo(x + w - 3, y + h);
  g.quadraticCurveTo(x + w + 3, y + h / 2, x + w - 3, y);
  g.closePath();
  g.fill();
  g.fillStyle = '#4c3a28';
  g.fillRect(x - 1, y + h * 0.16, w + 2, 4);
  g.fillRect(x - 1, y + h * 0.78, w + 2, 4);
  ellipse(g, x + w / 2, y, w / 2 - 3, 5, shade(color, 40));
}

// A sitting cat, side-on, tail curled round its paws. `flip` mirrors it.
export function cat(g, x, y, s, color, { flip = 1, t = 0 } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(flip * s, s);
  groundShadow(g, 0, 2, 26, 0.25);
  g.fillStyle = color;
  // Haunch and chest.
  g.beginPath();
  g.ellipse(-4, -16, 17, 17, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(9, -24, 11, 19, -0.25, 0, Math.PI * 2);
  g.fill();
  // Head with ears.
  circle(g, 13, -46, 11, color);
  g.beginPath();
  g.moveTo(4, -53);
  g.lineTo(6, -64);
  g.lineTo(13, -55);
  g.closePath();
  g.moveTo(15, -55);
  g.lineTo(22, -64);
  g.lineTo(23, -52);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,180,190,0.85)';
  g.beginPath();
  g.moveTo(6.5, -54);
  g.lineTo(7.5, -60);
  g.lineTo(11, -55);
  g.closePath();
  g.moveTo(17, -55);
  g.lineTo(21, -60);
  g.lineTo(21.5, -53.5);
  g.closePath();
  g.fill();
  // Front leg and paw.
  g.fillStyle = color;
  rr(g, 12, -26, 7, 26, 3.5);
  g.fill();
  ellipse(g, 17, -1, 8, 3.6, color);
  // Tail curled around, tip flicking gently with time.
  const flick = Math.sin(t * 2.2) * 3;
  g.strokeStyle = color;
  g.lineWidth = 6.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-18, -8);
  g.quadraticCurveTo(-26, 2, -8, 3);
  g.quadraticCurveTo(8, 4, 20, 1 + flick * 0.4);
  g.stroke();
  // Closed, contented eye and nose.
  g.strokeStyle = 'rgba(20,12,8,0.75)';
  g.lineWidth = 1.8;
  g.beginPath();
  g.arc(17, -47, 3.4, Math.PI * 0.15, Math.PI * 0.85);
  g.stroke();
  g.fillStyle = '#e58aa0';
  g.beginPath();
  g.moveTo(22.5, -43);
  g.lineTo(25, -41.5);
  g.lineTo(22.5, -40);
  g.closePath();
  g.fill();
  g.restore();
}

// A round-canopy garden tree with optional apples at fixed spots.
export function leafyTree(g, x, y, s, { trunk = '#6b4630', leafA = '#3f7d3a', leafB = '#57a047', apples = [], skipApple = -1 } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  groundShadow(g, 0, 4, 54, 0.2);
  g.fillStyle = trunk;
  g.beginPath();
  g.moveTo(-8, 0);
  g.quadraticCurveTo(-5, -52, -14, -86);
  g.lineTo(-4, -90);
  g.quadraticCurveTo(0, -60, 3, -96);
  g.lineTo(12, -94);
  g.quadraticCurveTo(8, -50, 10, 0);
  g.closePath();
  g.fill();
  const blobs = [[0, -128, 52], [-42, -104, 36], [42, -104, 38], [-20, -148, 36], [24, -150, 34], [0, -104, 40]];
  blobs.forEach(([bx, by, br], i) => {
    const grad = g.createRadialGradient(bx - br * 0.3, by - br * 0.35, br * 0.2, bx, by, br);
    grad.addColorStop(0, leafB);
    grad.addColorStop(1, i % 2 ? leafA : shade(leafA, -16));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(bx, by, br, 0, Math.PI * 2);
    g.fill();
  });
  apples.forEach(([ax, ay, ar], i) => {
    if (i === skipApple) return;
    const grad = g.createRadialGradient(ax - ar * 0.3, ay - ar * 0.35, ar * 0.2, ax, ay, ar * 1.1);
    grad.addColorStop(0, '#ff9a8a');
    grad.addColorStop(1, '#c22f2f');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(ax, ay, ar, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#5a3a22';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(ax, ay - ar);
    g.quadraticCurveTo(ax + 2, ay - ar - 5, ax + 5, ay - ar - 6);
    g.stroke();
    g.fillStyle = '#4d8f3a';
    g.beginPath();
    g.ellipse(ax + 7, ay - ar - 4, 5.5, 2.6, -0.5, 0, Math.PI * 2);
    g.fill();
  });
  g.restore();
}

// A layered pine silhouette.
export function pine(g, x, y, s, color = '#1d3a34') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = '#4a3423';
  g.fillRect(-3, -16, 6, 16);
  g.fillStyle = color;
  const tiers = [[-30, -14, 30, -14, 0, -58], [-25, -44, 25, -44, 0, -84], [-19, -72, 19, -72, 0, -108]];
  for (const [x1, y1, x2, y2, x3, y3] of tiers) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.quadraticCurveTo(0, y1 - 8, x2, y2);
    g.lineTo(x3, y3);
    g.closePath();
    g.fill();
  }
  g.restore();
}

// A simple five-petal flower.
export function flower(g, x, y, r, petal, center = '#ffd94d') {
  g.strokeStyle = '#3e7a34';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y + r * 2.4);
  g.quadraticCurveTo(x + r * 0.3, y + r * 1.2, x, y);
  g.stroke();
  g.fillStyle = '#4d9440';
  g.beginPath();
  g.ellipse(x + r * 0.55, y + r * 1.5, r * 0.55, r * 0.24, -0.6, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ellipse(g, x + Math.cos(ang) * r * 0.72, y + Math.sin(ang) * r * 0.72, r * 0.62, r * 0.44, petal, ang);
  }
  circle(g, x, y, r * 0.42, center);
}

// A butterfly with gently beating wings; position bob is the caller's job.
export function butterfly(g, x, y, s, wing, t = 0) {
  const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 7));
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = wing;
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side * flap, 1);
    g.beginPath();
    g.ellipse(11, -7, 12, 8, -0.55, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(9, 6, 9.5, 6.5, 0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    circle(g, 14, -9, 3, 'rgba(255,255,255,0.55)');
    circle(g, 11, 6, 2.2, 'rgba(255,255,255,0.45)');
    g.restore();
    g.fillStyle = wing;
  }
  ellipse(g, 0, 0, 3.2, 11, '#33241a');
  circle(g, 0, -12, 3.6, '#33241a');
  g.strokeStyle = '#33241a';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(0, -14);
  g.quadraticCurveTo(-7, -22, -11, -21);
  g.moveTo(0, -14);
  g.quadraticCurveTo(7, -22, 11, -21);
  g.stroke();
  g.restore();
}

// A distant gull: two arcs and a body dot.
export function gull(g, x, y, s, color = '#3a3f55', t = 0) {
  const flap = Math.sin(t * 3 + x * 0.1) * 3 * s;
  g.strokeStyle = color;
  g.lineWidth = 2.4 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - 13 * s, y + flap);
  g.quadraticCurveTo(x - 5 * s, y - 6 * s, x, y);
  g.quadraticCurveTo(x + 5 * s, y - 6 * s, x + 13 * s, y + flap);
  g.stroke();
}

// A street lamp post with a glowing (or dark) globe.
export function lampPost(g, x, y, h, { lit = true, post = '#2e2a3a' } = {}) {
  g.fillStyle = post;
  g.fillRect(x - 2.5, y - h, 5, h);
  g.beginPath();
  g.moveTo(x - 9, y);
  g.lineTo(x + 9, y);
  g.lineTo(x + 5, y - 12);
  g.lineTo(x - 5, y - 12);
  g.closePath();
  g.fill();
  if (lit) glow(g, x, y - h - 12, 46, 'rgba(255,214,130,0.8)', 0.55);
  circle(g, x, y - h - 12, 11, lit ? '#ffe9b0' : '#5a6076');
  g.strokeStyle = post;
  g.lineWidth = 2.4;
  g.beginPath();
  g.arc(x, y - h - 12, 11, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(x - 13, y - h - 20);
  g.quadraticCurveTo(x, y - h - 34, x + 13, y - h - 20);
  g.stroke();
  circle(g, x, y - h - 30, 3, post);
}

// A wooden sign board with a painted emblem: 'sun', 'diamond', 'wave', 'star'.
export function signBoard(g, x, y, w, h, emblem, { board = '#5d3b26', trim = '#d9a441' } = {}) {
  groundShadow(g, x, y + h / 2 + 4, w * 0.7, 0.2);
  g.fillStyle = board;
  rr(g, x - w / 2, y - h / 2, w, h, 6);
  g.fill();
  g.strokeStyle = trim;
  g.lineWidth = 2.4;
  rr(g, x - w / 2 + 4, y - h / 2 + 4, w - 8, h - 8, 4);
  g.stroke();
  g.fillStyle = trim;
  g.strokeStyle = trim;
  if (emblem === 'sun') {
    circle(g, x, y, w * 0.2, trim);
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(x + Math.cos(ang) * w * 0.27, y + Math.sin(ang) * w * 0.27);
      g.lineTo(x + Math.cos(ang) * w * 0.38, y + Math.sin(ang) * w * 0.38);
      g.stroke();
    }
  } else if (emblem === 'diamond') {
    g.beginPath();
    g.moveTo(x, y - h * 0.3);
    g.lineTo(x + w * 0.3, y);
    g.lineTo(x, y + h * 0.3);
    g.lineTo(x - w * 0.3, y);
    g.closePath();
    g.fill();
    circle(g, x, y, w * 0.1, board);
  } else if (emblem === 'wave') {
    g.lineWidth = 3.4;
    g.lineCap = 'round';
    for (const dy of [-h * 0.16, 0, h * 0.16]) {
      g.beginPath();
      g.moveTo(x - w * 0.32, y + dy);
      g.quadraticCurveTo(x - w * 0.16, y + dy - 7, x, y + dy);
      g.quadraticCurveTo(x + w * 0.16, y + dy + 7, x + w * 0.32, y + dy);
      g.stroke();
    }
  } else {
    starLantern(g, x, y, w * 0.34, trim);
  }
}

// Bunting: a sagging string with triangle flags. `skip` omits one flag index.
export function bunting(g, x0, y0, x1, y1, sag, colors, { skip = -1, count = 11 } = {}) {
  const pointAt = (f) => ({
    x: lerp(x0, x1, f),
    y: lerp(y0, y1, f) + Math.sin(f * Math.PI) * sag,
  });
  g.strokeStyle = 'rgba(60,40,30,0.7)';
  g.lineWidth = 1.8;
  g.beginPath();
  for (let i = 0; i <= 24; i++) {
    const p = pointAt(i / 24);
    if (i === 0) g.moveTo(p.x, p.y);
    else g.lineTo(p.x, p.y);
  }
  g.stroke();
  for (let i = 0; i < count; i++) {
    if (i === skip) continue;
    const f0 = (i + 0.12) / count;
    const f1 = (i + 0.88) / count;
    const a = pointAt(f0);
    const b = pointAt(f1);
    const mid = pointAt((f0 + f1) / 2);
    g.fillStyle = colors[i % colors.length];
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.lineTo(mid.x, mid.y + 17);
    g.closePath();
    g.fill();
  }
  return pointAt;
}

// A string of small lanterns along a sagging line. `extraAt` adds one more
// lantern at that fraction along the string (used for an "extra item" diff).
export function lanternString(g, x0, y0, x1, y1, sag, palette, { count = 7, r = 12, t = 0, extraAt = -1 } = {}) {
  const pointAt = (f) => ({
    x: lerp(x0, x1, f),
    y: lerp(y0, y1, f) + Math.sin(f * Math.PI) * sag,
  });
  g.strokeStyle = 'rgba(30,20,40,0.75)';
  g.lineWidth = 1.8;
  g.beginPath();
  for (let i = 0; i <= 28; i++) {
    const p = pointAt(i / 28);
    if (i === 0) g.moveTo(p.x, p.y);
    else g.lineTo(p.x, p.y);
  }
  g.stroke();
  const drops = [];
  for (let i = 0; i < count; i++) drops.push((i + 0.5) / count);
  if (extraAt >= 0) drops.push(extraAt);
  drops.sort((a, b) => a - b);
  drops.forEach((f, i) => {
    const p = pointAt(f);
    const dropLen = r * 0.9;
    g.strokeStyle = 'rgba(30,20,40,0.8)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(p.x, p.y + dropLen);
    g.stroke();
    lantern(g, p.x, p.y + dropLen + r * 0.86, r, palette[i % palette.length], { t, sway: 0.05 });
  });
  return pointAt;
}

// A picket fence run with two rails.
export function picketFence(g, x0, x1, y, h, color = '#e8dcc4') {
  g.fillStyle = shade(color, -26);
  g.fillRect(x0, y + h * 0.28, x1 - x0, 5);
  g.fillRect(x0, y + h * 0.68, x1 - x0, 5);
  for (let x = x0; x < x1; x += 17) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + 7);
    g.lineTo(x + 5.5, y);
    g.lineTo(x + 11, y + 7);
    g.lineTo(x + 11, y + h);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(120,90,50,0.25)';
    g.fillRect(x + 8.5, y + 7, 2.5, h - 7);
  }
}

// Tufts of grass scattered by the shared rng (identical on both twins).
export function grassTufts(g, rng, count, { x0 = 0, x1 = SCENE_W, y0 = 300, y1 = 356, color = '#4d9440' } = {}) {
  g.strokeStyle = color;
  g.lineWidth = 1.8;
  g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = lerp(x0, x1, rng());
    const y = lerp(y0, y1, rng());
    const h = 6 + rng() * 8;
    for (const dx of [-3.5, 0, 3.5]) {
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + dx * 0.6, y - h * 0.6, x + dx, y - h);
      g.stroke();
    }
  }
}

// A white rabbit sitting in profile, ears up.
export function rabbit(g, x, y, s, color = '#f2ede4') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  groundShadow(g, 0, 3, 24, 0.2);
  g.fillStyle = color;
  ellipse(g, -2, -13, 19, 14, color, -0.15);
  circle(g, 15, -26, 10.5, color);
  // Ears with pink inners.
  for (const [ex, tilt] of [[11, -0.24], [18, 0.1]]) {
    g.save();
    g.translate(ex, -34);
    g.rotate(tilt);
    ellipse(g, 0, -11, 4.6, 13, color);
    ellipse(g, 0, -11, 2.2, 9.5, '#f4b8c4');
    g.restore();
  }
  circle(g, -20, -16, 6.5, '#ffffff');
  ellipse(g, 10, -2, 11, 4, color);
  ellipse(g, -12, -1.5, 9, 3.6, shade(color, -14));
  circle(g, 18.5, -28, 1.9, '#2c2222');
  g.fillStyle = '#e58aa0';
  g.beginPath();
  g.moveTo(24.5, -24);
  g.lineTo(27, -22.6);
  g.lineTo(24.5, -21.2);
  g.closePath();
  g.fill();
  g.restore();
}

// An owl perched facing the viewer, big amber eyes.
export function owl(g, x, y, s, color = '#7a5a3d') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = color;
  ellipse(g, 0, -16, 14, 18, color);
  // Ear tufts.
  g.beginPath();
  g.moveTo(-12, -28);
  g.lineTo(-15, -40);
  g.lineTo(-5, -33);
  g.closePath();
  g.moveTo(12, -28);
  g.lineTo(15, -40);
  g.lineTo(5, -33);
  g.closePath();
  g.fill();
  // Wings.
  ellipse(g, -13, -14, 5.5, 13, shade(color, -30), 0.25);
  ellipse(g, 13, -14, 5.5, 13, shade(color, -30), -0.25);
  // Belly.
  ellipse(g, 0, -9, 8.5, 11, '#e8d9bd');
  g.strokeStyle = 'rgba(122,90,61,0.6)';
  g.lineWidth = 1.4;
  for (const dy of [-14, -9, -4]) {
    g.beginPath();
    g.arc(0, dy - 3, 5.5, Math.PI * 0.2, Math.PI * 0.8);
    g.stroke();
  }
  // Face discs and eyes.
  circle(g, -6, -26, 6.4, '#e8d9bd');
  circle(g, 6, -26, 6.4, '#e8d9bd');
  circle(g, -6, -26, 3.1, '#f0a832');
  circle(g, 6, -26, 3.1, '#f0a832');
  circle(g, -6, -26, 1.6, '#1c1410');
  circle(g, 6, -26, 1.6, '#1c1410');
  circle(g, -7, -27.4, 0.8, '#ffffff');
  circle(g, 5, -27.4, 0.8, '#ffffff');
  g.fillStyle = '#d98a2b';
  g.beginPath();
  g.moveTo(-2.6, -21.5);
  g.lineTo(2.6, -21.5);
  g.lineTo(0, -17.5);
  g.closePath();
  g.fill();
  // Feet gripping the branch.
  g.strokeStyle = '#d98a2b';
  g.lineWidth = 2;
  for (const fx of [-6, 6]) {
    g.beginPath();
    g.moveTo(fx - 3.5, 2.5);
    g.quadraticCurveTo(fx, 0, fx + 3.5, 2.5);
    g.stroke();
  }
  g.restore();
}

// A comet: bright head with a tapered, slightly curved tail.
export function comet(g, x, y, len, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  const grad = g.createLinearGradient(0, 0, -len, 0);
  grad.addColorStop(0, 'rgba(200,235,255,0.95)');
  grad.addColorStop(0.4, 'rgba(140,200,255,0.45)');
  grad.addColorStop(1, 'rgba(140,200,255,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, -5);
  g.quadraticCurveTo(-len * 0.55, -9, -len, -2);
  g.quadraticCurveTo(-len * 0.55, 4, 0, 5);
  g.closePath();
  g.fill();
  glow(g, 0, 0, 26, 'rgba(200,235,255,0.9)', 0.7);
  circle(g, 0, 0, 5.5, '#eaf7ff');
  circle(g, 0, 0, 3, '#ffffff');
  g.restore();
}
