// Twin Lanterns — the five hand-designed scenes.
//
// Each level is one painter function plus a list of differences. The painter
// receives `v`, the set of difference indices that are "active": the left
// picture is painted with an empty set, the right picture with every index
// active, so the two are identical except exactly where a difference says
// otherwise. Difference entries carry the click target (x, y, r in scene
// coordinates); a moved item also carries x2/y2, its other resting place,
// and clicking either spot counts.
//
// Painters also receive `t` (seconds, shared by both pictures so idle motion
// matches) and a freshly seeded `rng` for background decoration. The rng
// must be consumed identically whether or not a difference is active —
// difference elements are drawn from hard-coded coordinates only.

import {
  SCENE_W, SCENE_H, lerp, rr, circle, ellipse, vgrad, glow, groundShadow,
  sparkle, starField, moon, cloud, lantern, starLantern, shade, windowPane,
  awning, fruitPile, crate, barrel, cat, leafyTree, pine, flower, butterfly,
  gull, lampPost, signBoard, bunting, lanternString, picketFence, grassTufts,
  rabbit, owl, comet,
} from './art.js';

// ---------------------------------------------------------------------------
// Level 1 — Lantern Festival Street
// ---------------------------------------------------------------------------
function paintLanternStreet(g, v, t, rng) {
  // Night sky deepening to plum at the rooftops.
  vgrad(g, 0, 0, SCENE_W, 264, [[0, '#171236'], [0.55, '#33245e'], [1, '#6b3560']]);
  starField(g, rng, 90, { y1: 168, t });
  moon(g, 402, 56, 26, { crescent: v.has(0), shadow: '#2c2154' });

  // Distant rooftops with a few tiny lit windows.
  g.fillStyle = '#2a2148';
  g.beginPath();
  g.moveTo(96, 264);
  g.lineTo(96, 196); g.lineTo(140, 172); g.lineTo(188, 196);
  g.lineTo(188, 210); g.lineTo(232, 186); g.lineTo(278, 210);
  g.lineTo(278, 198); g.lineTo(322, 176); g.lineTo(368, 198);
  g.lineTo(368, 264);
  g.closePath();
  g.fill();
  for (const [wx, wy] of [[150, 214], [206, 226], [252, 216], [306, 222], [338, 210], [176, 240], [288, 240]]) {
    g.fillStyle = 'rgba(255,205,120,0.85)';
    g.fillRect(wx, wy, 7, 10);
  }

  // Street surface, cobbles and puddles (buildings and stalls sit over it).
  vgrad(g, 0, 248, SCENE_W, SCENE_H - 248, [[0, '#453058'], [1, '#221836']]);
  g.strokeStyle = 'rgba(190,160,220,0.16)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 46; i++) {
    const x = rng() * SCENE_W;
    const y = 258 + rng() * 96;
    const w = 14 + rng() * 30;
    g.beginPath();
    g.ellipse(x, y, w, w * 0.24, 0, Math.PI * 0.08, Math.PI * 0.92);
    g.stroke();
  }
  ellipse(g, 240, 342, 88, 13, 'rgba(130,150,230,0.20)');
  ellipse(g, 108, 326, 42, 8, 'rgba(130,150,230,0.16)');
  ellipse(g, 396, 334, 50, 9, 'rgba(130,150,230,0.16)');
  // Lantern light shimmering in the big puddle.
  for (const [rx, color] of [[168, 'rgba(255,120,80,'], [240, 'rgba(255,190,90,'], [312, 'rgba(255,170,70,']]) {
    for (let i = 0; i < 5; i++) {
      const wob = Math.sin(t * 2.4 + i * 1.7 + rx) * 3;
      g.strokeStyle = `${color}${0.34 - i * 0.055})`;
      g.lineWidth = 3.2 - i * 0.4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(rx - 13 + wob, 334 + i * 4.2);
      g.lineTo(rx + 13 + wob, 334 + i * 4.2);
      g.stroke();
    }
  }

  // Left building with tiled roof cap.
  vgrad(g, -6, 118, 124, 218, [[0, '#503457'], [1, '#38223e']]);
  g.fillStyle = '#2c1e3e';
  g.beginPath();
  g.moveTo(-12, 122); g.lineTo(56, 96); g.lineTo(124, 122); g.lineTo(114, 132); g.lineTo(-2, 132);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(200,160,220,0.25)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(2 + i * 20, 126 - Math.abs(i - 2.5) * 3);
    g.lineTo(8 + i * 20, 114 - Math.abs(i - 2.5) * 4.4);
    g.stroke();
  }
  windowPane(g, 18, 142, 28, 36);
  windowPane(g, 64, 142, 28, 36);
  windowPane(g, 18, 196, 28, 36);
  // Arched doorway with warm light spilling out.
  g.fillStyle = '#241631';
  g.beginPath();
  g.moveTo(28, 336); g.lineTo(28, 292); g.arc(49, 292, 21, Math.PI, 0); g.lineTo(70, 336);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,190,100,0.9)';
  g.beginPath();
  g.moveTo(34, 336); g.lineTo(34, 294); g.arc(49, 294, 15, Math.PI, 0); g.lineTo(64, 336);
  g.closePath();
  g.fill();
  glow(g, 49, 318, 52, 'rgba(255,180,90,0.7)', 0.35);
  // Hanging shop sign; its emblem is difference 4.
  g.strokeStyle = '#1d1428';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(82, 168); g.lineTo(82, 184);
  g.stroke();
  signBoard(g, 82, 214, 44, 62, v.has(4) ? 'diamond' : 'sun');

  // Right building.
  vgrad(g, 364, 104, 122, 232, [[0, '#4a3152'], [1, '#33203c']]);
  g.fillStyle = '#281c3a';
  g.beginPath();
  g.moveTo(358, 108); g.lineTo(425, 80); g.lineTo(492, 108); g.lineTo(482, 118); g.lineTo(368, 118);
  g.closePath();
  g.fill();
  windowPane(g, 384, 138, 28, 36);
  windowPane(g, 428, 138, 28, 36);
  windowPane(g, 384, 192, 28, 36);
  windowPane(g, 428, 192, 28, 36, { lit: false });

  // Two strings of small lanterns across the street.
  const palette = ['#e8452c', '#f28c28', '#f5c542', '#e85d8a', '#f28c28'];
  lanternString(g, 6, 64, 474, 48, 34, palette, { count: 7, r: 11, t });
  // Difference 3: an extra star lantern joins the top string.
  if (v.has(3)) {
    g.strokeStyle = 'rgba(30,20,40,0.8)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(340, 79); g.lineTo(340, 90);
    g.stroke();
    starLantern(g, 340, 104, 15, '#ffd94d', t);
  }
  lanternString(g, 20, 132, 460, 120, 40, palette, { count: 5, r: 12.5, t });

  // Left market stall; canopy stripes are difference 5.
  g.fillStyle = '#3a2745';
  g.fillRect(126, 282, 7, 54);
  g.fillRect(222, 282, 7, 54);
  awning(g, 118, 256, 124, 26, v.has(5) ? '#1f8a8c' : '#c93b3b', '#f3e5cf', 8);
  g.fillStyle = '#6b4630';
  rr(g, 126, 302, 108, 34, 3);
  g.fill();
  g.fillStyle = '#825a3a';
  g.fillRect(122, 296, 116, 9);
  // Jars and bowls of festival sweets on the counter.
  const jarColors = ['#e85d8a', '#f5c542', '#7ac74f', '#4fb3c7', '#e8452c'];
  jarColors.forEach((color, i) => {
    const jx = 142 + i * 20;
    g.fillStyle = 'rgba(230,240,255,0.28)';
    rr(g, jx - 7, 276, 14, 20, 4);
    g.fill();
    circle(g, jx, 288, 5.4, color);
    circle(g, jx - 3, 282, 3.6, shade(color, 30));
    g.fillStyle = '#8a5a2b';
    g.fillRect(jx - 7.5, 272, 15, 5);
  });
  lantern(g, 130, 300, 8, '#f5c542', { t });
  lantern(g, 226, 300, 8, '#e85d8a', { t });

  // Right stall under a big paper umbrella.
  g.fillStyle = '#5d3b26';
  g.fillRect(307, 248, 5, 58);
  for (let i = 0; i < 8; i++) {
    const a0 = Math.PI + (i / 8) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 8) * Math.PI;
    g.fillStyle = i % 2 === 0 ? '#b83a5e' : '#f3e5cf';
    g.beginPath();
    g.moveTo(310, 252);
    g.ellipse(310, 252, 74, 32, 0, a0, a1);
    g.closePath();
    g.fill();
  }
  g.strokeStyle = 'rgba(70,30,40,0.4)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.ellipse(310, 252, 74, 32, 0, Math.PI, Math.PI * 2);
  g.stroke();
  circle(g, 310, 216, 4, '#d9a441');
  g.fillStyle = '#6b4630';
  rr(g, 258, 304, 104, 32, 3);
  g.fill();
  g.fillStyle = '#825a3a';
  g.fillRect(254, 298, 112, 9);
  fruitPile(g, 284, 292, 15, '#f28c28');
  fruitPile(g, 330, 292, 15, '#c22f4e');
  crate(g, 366, 312, 34, 26);

  // The two hero lanterns. The left one's colour is difference 1.
  g.strokeStyle = 'rgba(20,14,34,0.85)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(150, 148); g.lineTo(150, 186);
  g.moveTo(330, 140); g.lineTo(330, 186);
  g.stroke();
  lantern(g, 150, 214, 30, v.has(1) ? '#1fa8a0' : '#e8452c', { t, sway: 0.035 });
  lantern(g, 330, 214, 30, '#f28c28', { t, sway: 0.035 });

  // Difference 6: the barrel rests by the left door, or over by the wall.
  if (v.has(6)) barrel(g, 364, 298, 32, 42);
  else barrel(g, 100, 294, 32, 42);

  // Brick wall in the right foreground; the cat on top is difference 2.
  g.fillStyle = '#4c3550';
  g.fillRect(398, 308, 84, 52);
  g.strokeStyle = 'rgba(20,12,30,0.45)';
  g.lineWidth = 1.6;
  for (let row = 0; row < 4; row++) {
    const y = 308 + row * 13;
    g.beginPath();
    g.moveTo(398, y); g.lineTo(482, y);
    g.stroke();
    for (let x = 398 + (row % 2) * 14; x < 482; x += 28) {
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x, y + 13);
      g.stroke();
    }
  }
  g.fillStyle = '#5d4262';
  g.fillRect(394, 300, 90, 10);
  if (!v.has(2)) cat(g, 440, 300, 0.92, '#7a6a86', { flip: -1, t });

  // Two festival-goers silhouetted against the puddle light.
  for (const [fx, fy, s, robe] of [[208, 344, 1, '#2e2145'], [274, 348, 0.82, '#38264e']]) {
    g.fillStyle = robe;
    g.beginPath();
    g.moveTo(fx - 11 * s, fy);
    g.quadraticCurveTo(fx - 8 * s, fy - 34 * s, fx, fy - 38 * s);
    g.quadraticCurveTo(fx + 8 * s, fy - 34 * s, fx + 11 * s, fy);
    g.closePath();
    g.fill();
    circle(g, fx, fy - 44 * s, 7.5 * s, robe);
    g.fillStyle = 'rgba(255,190,110,0.5)';
    g.beginPath();
    g.ellipse(fx + 6 * s, fy - 44 * s, 2.4 * s, 6 * s, 0.2, 0, Math.PI * 2);
    g.fill();
  }
  lantern(g, 228, 322, 9, '#f5c542', { t, sway: 0.06 });

  // Drifting fireflies (fixed count, shared rng, identical on both sides).
  for (let i = 0; i < 14; i++) {
    const x = 30 + rng() * 420;
    const y = 190 + rng() * 130;
    const phase = rng() * Math.PI * 2;
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.9 + phase));
    glow(g, x + Math.sin(t + phase) * 5, y + Math.cos(t * 0.8 + phase) * 4, 9, 'rgba(255,230,140,0.9)', a * 0.5);
    circle(g, x + Math.sin(t + phase) * 5, y + Math.cos(t * 0.8 + phase) * 4, 1.7, `rgba(255,240,170,${a})`);
  }
}

// ---------------------------------------------------------------------------
// Level 2 — Harbor at Dusk
// ---------------------------------------------------------------------------
function paintHarbor(g, v, t, rng) {
  vgrad(g, 0, 0, SCENE_W, 214, [[0, '#2e2a5e'], [0.45, '#8a4a7a'], [0.78, '#e8805a'], [1, '#f7b267']]);
  // Difference 0: the sun itself shrinks.
  const sunR = v.has(0) ? 24 : 34;
  glow(g, 168, 198, 120, 'rgba(255,170,90,0.85)', 0.65);
  const sunGrad = g.createRadialGradient(168, 186, 6, 168, 198, sunR);
  sunGrad.addColorStop(0, '#fff3c8');
  sunGrad.addColorStop(1, '#ffb35c');
  g.fillStyle = sunGrad;
  g.beginPath();
  g.arc(168, 198, sunR, 0, Math.PI * 2);
  g.fill();

  cloud(g, 92, 58, 0.95, 'rgba(90,52,110,0.75)');
  cloud(g, 308, 42, 1.15, 'rgba(110,58,116,0.7)');
  cloud(g, 424, 92, 0.8, 'rgba(200,110,110,0.55)');
  cloud(g, 196, 104, 0.7, 'rgba(240,150,120,0.5)');
  cloud(g, 52, 128, 0.65, 'rgba(240,150,120,0.45)');

  // Gulls; the middle one is difference 5.
  gull(g, 246, 58, 1, '#33304e', t);
  if (!v.has(5)) gull(g, 296, 76, 1.15, '#33304e', t);
  gull(g, 348, 50, 0.9, '#33304e', t);
  gull(g, 176, 84, 0.75, '#453a5e', t);

  // Far headland on the left.
  g.fillStyle = '#4a3260';
  g.beginPath();
  g.moveTo(0, 214);
  g.quadraticCurveTo(30, 182, 86, 188);
  g.quadraticCurveTo(138, 194, 156, 214);
  g.closePath();
  g.fill();

  // The sea.
  vgrad(g, 0, 212, SCENE_W, SCENE_H - 212, [[0, '#7a5a7e'], [0.14, '#3d6a84'], [1, '#16303f']]);
  // Sun glitter path.
  for (let i = 0; i < 42; i++) {
    const y = 216 + rng() * 128;
    const spread = 12 + (y - 212) * 0.42;
    const x = 168 + (rng() * 2 - 1) * spread;
    const w = 6 + rng() * 20;
    const shimmer = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.93));
    g.strokeStyle = `rgba(255,190,110,${shimmer})`;
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.lineTo(x + w / 2, y);
    g.stroke();
  }
  // General wave sparkles.
  for (let i = 0; i < 52; i++) {
    const x = rng() * SCENE_W;
    const y = 220 + rng() * 132;
    const w = 8 + rng() * 22;
    g.strokeStyle = `rgba(190,225,240,${0.1 + rng() * 0.16})`;
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.quadraticCurveTo(x, y - 2.4, x + w / 2, y);
    g.stroke();
  }

  // Sailboat, left of centre; its mainsail colour is difference 2.
  const bob1 = Math.sin(t * 1.15) * 2.2;
  g.save();
  g.translate(104, 288 + bob1);
  g.rotate(Math.sin(t * 0.9) * 0.016);
  ellipse(g, 0, 16, 52, 6, 'rgba(10,20,34,0.35)');
  g.fillStyle = '#5d3b26';
  g.beginPath();
  g.moveTo(-46, 0); g.lineTo(46, 0); g.lineTo(34, 15); g.lineTo(-32, 15);
  g.closePath();
  g.fill();
  g.fillStyle = '#825a3a';
  g.fillRect(-48, -5, 96, 6);
  g.strokeStyle = '#3a2a1e';
  g.lineWidth = 3.4;
  g.beginPath();
  g.moveTo(0, -4); g.lineTo(0, -86);
  g.stroke();
  // Mainsail.
  g.fillStyle = v.has(2) ? '#e86a5a' : '#f6ecd8';
  g.beginPath();
  g.moveTo(3, -84);
  g.quadraticCurveTo(30, -46, 40, -8);
  g.lineTo(3, -8);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(120,80,50,0.35)';
  g.lineWidth = 1.6;
  g.stroke();
  // Jib.
  g.fillStyle = '#efe0c4';
  g.beginPath();
  g.moveTo(-3, -80);
  g.quadraticCurveTo(-24, -44, -38, -8);
  g.lineTo(-3, -8);
  g.closePath();
  g.fill();
  g.stroke();
  // Pennant at the masthead.
  g.fillStyle = '#c93b3b';
  g.beginPath();
  g.moveTo(0, -86); g.lineTo(17, -81.5); g.lineTo(0, -77);
  g.closePath();
  g.fill();
  g.restore();

  // Fishing boat centre-right; the mast flag is difference 3.
  const bob2 = Math.sin(t * 1.3 + 2) * 2;
  g.save();
  g.translate(272, 308 + bob2);
  g.rotate(Math.sin(t * 1.05 + 1) * 0.014);
  ellipse(g, 0, 18, 58, 6.5, 'rgba(10,20,34,0.35)');
  g.fillStyle = '#1f6a72';
  g.beginPath();
  g.moveTo(-54, -2); g.lineTo(54, -2); g.lineTo(42, 16); g.lineTo(-40, 16);
  g.closePath();
  g.fill();
  g.fillStyle = '#f3e5cf';
  g.fillRect(-56, -8, 112, 6);
  // Cabin with a lit porthole.
  g.fillStyle = '#f0e6d2';
  rr(g, -34, -36, 44, 29, 4);
  g.fill();
  g.fillStyle = '#b83a3a';
  rr(g, -38, -42, 52, 8, 3);
  g.fill();
  circle(g, -12, -22, 6, '#ffd98a');
  g.strokeStyle = '#8a5a2b';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(-12, -22, 6, 0, Math.PI * 2);
  g.stroke();
  // Mast, boom and flag.
  g.strokeStyle = '#3a2a1e';
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(14, -6); g.lineTo(14, -72);
  g.moveTo(14, -16); g.lineTo(46, -34);
  g.stroke();
  if (!v.has(3)) {
    const wave = Math.sin(t * 5) * 2.4;
    g.fillStyle = '#f5c542';
    g.beginPath();
    g.moveTo(14, -72);
    g.quadraticCurveTo(26, -70 + wave, 36, -66 + wave);
    g.quadraticCurveTo(26, -62 + wave, 14, -60);
    g.closePath();
    g.fill();
  }
  // Crates and a stern lantern.
  crate(g, 20, -24, 26, 18, '#9a6b3f');
  lantern(g, -50, -22, 8, '#ffb35c', { t });
  g.restore();

  // Rocky point and lighthouse on the right; stripe colour is difference 1.
  g.fillStyle = '#33304e';
  g.beginPath();
  g.moveTo(366, 332);
  g.lineTo(388, 282); g.lineTo(414, 266); g.lineTo(448, 276);
  g.lineTo(472, 300); g.lineTo(484, 332);
  g.closePath();
  g.fill();
  g.fillStyle = '#403a5e';
  g.beginPath();
  g.moveTo(388, 332); g.lineTo(406, 292); g.lineTo(434, 288); g.lineTo(452, 332);
  g.closePath();
  g.fill();
  ellipse(g, 424, 334, 62, 8, 'rgba(220,240,250,0.28)');
  // Tower with clipped stripes.
  g.save();
  g.beginPath();
  g.moveTo(402, 278); g.lineTo(408, 100); g.lineTo(434, 100); g.lineTo(440, 278);
  g.closePath();
  g.clip();
  g.fillStyle = '#f3ead8';
  g.fillRect(398, 96, 46, 186);
  g.fillStyle = v.has(1) ? '#2a4a8a' : '#c93b3b';
  for (const sy of [118, 162, 206, 250]) g.fillRect(398, sy, 46, 24);
  const towerShade = g.createLinearGradient(402, 0, 440, 0);
  towerShade.addColorStop(0, 'rgba(255,200,150,0.30)');
  towerShade.addColorStop(0.55, 'rgba(0,0,0,0)');
  towerShade.addColorStop(1, 'rgba(20,16,50,0.38)');
  g.fillStyle = towerShade;
  g.fillRect(398, 96, 46, 186);
  g.restore();
  windowPane(g, 415, 196, 12, 17, { frame: '#3a3049' });
  // Gallery, lamp room and roof.
  g.fillStyle = '#33304e';
  g.fillRect(402, 92, 38, 8);
  for (let x = 404; x <= 436; x += 6.4) g.fillRect(x, 82, 2.4, 11);
  glow(g, 421, 74, 54, 'rgba(255,220,140,0.9)', 0.6);
  g.fillStyle = '#ffe9b0';
  rr(g, 410, 62, 22, 24, 3);
  g.fill();
  g.strokeStyle = '#33304e';
  g.lineWidth = 2.4;
  rr(g, 410, 62, 22, 24, 3);
  g.stroke();
  g.beginPath();
  g.moveTo(421, 62); g.lineTo(421, 86);
  g.stroke();
  g.fillStyle = '#c93b3b';
  g.beginPath();
  g.moveTo(406, 62); g.lineTo(421, 44); g.lineTo(436, 62);
  g.closePath();
  g.fill();
  circle(g, 421, 42, 3.4, '#33304e');
  // Light beam sweeping gently out to sea (same phase on both sides).
  const beamSwing = Math.sin(t * 0.45) * 26;
  const beam = g.createLinearGradient(421, 74, 190, 74 + beamSwing);
  beam.addColorStop(0, 'rgba(255,230,160,0.34)');
  beam.addColorStop(1, 'rgba(255,230,160,0)');
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(416, 68);
  g.lineTo(190, 44 + beamSwing);
  g.lineTo(190, 108 + beamSwing);
  g.lineTo(416, 80);
  g.closePath();
  g.fill();

  // Pier in the left foreground; an extra crate is difference 4.
  g.fillStyle = '#4a3423';
  for (const px of [18, 78, 138, 196]) g.fillRect(px, 330, 9, 30);
  g.fillStyle = '#7a5636';
  g.beginPath();
  g.moveTo(0, 334); g.lineTo(222, 320); g.lineTo(222, 338); g.lineTo(0, 354);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(40,24,12,0.5)';
  g.lineWidth = 1.8;
  for (let i = 0; i < 7; i++) {
    const x = 8 + i * 32;
    g.beginPath();
    g.moveTo(x, 334 - i * 1.9);
    g.lineTo(x + 4, 352 - i * 1.9);
    g.stroke();
  }
  crate(g, 30, 298, 46, 32);
  crate(g, 82, 304, 42, 28, '#8a5f36');
  if (v.has(4)) crate(g, 56, 270, 44, 30, '#a5764a');
  barrel(g, 142, 292, 30, 40);
  // Coiled rope.
  g.strokeStyle = '#c9a86a';
  g.lineWidth = 3.4;
  for (const r of [13, 9, 5]) {
    g.beginPath();
    g.ellipse(196, 322, r, r * 0.42, 0, 0, Math.PI * 2);
    g.stroke();
  }
  lampPost(g, 214, 324, 58, { lit: true });

  // Difference 6: the channel buoy drifts to a new mooring.
  const buoyX = v.has(6) ? 386 : 332;
  const buoyY = (v.has(6) ? 322 : 330) + Math.sin(t * 1.4) * 2.4;
  ellipse(g, buoyX, buoyY + 15, 24, 4.6, 'rgba(220,240,250,0.3)');
  g.fillStyle = '#c93b3b';
  g.beginPath();
  g.moveTo(buoyX - 13, buoyY + 14);
  g.lineTo(buoyX - 6, buoyY - 12);
  g.lineTo(buoyX + 6, buoyY - 12);
  g.lineTo(buoyX + 13, buoyY + 14);
  g.closePath();
  g.fill();
  g.fillStyle = '#f3ead8';
  g.beginPath();
  g.moveTo(buoyX - 9.5, buoyY + 2);
  g.lineTo(buoyX + 9.5, buoyY + 2);
  g.lineTo(buoyX + 11.5, buoyY + 9);
  g.lineTo(buoyX - 11.5, buoyY + 9);
  g.closePath();
  g.fill();
  g.strokeStyle = '#7a2430';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(buoyX, buoyY - 12); g.lineTo(buoyX, buoyY - 22);
  g.stroke();
  circle(g, buoyX, buoyY - 25, 4.4, '#f5c542');
  glow(g, buoyX, buoyY - 25, 17, 'rgba(255,210,110,0.9)', 0.4 + 0.25 * Math.sin(t * 2.8));
}

// ---------------------------------------------------------------------------
// Level 3 — Garden Morning
// ---------------------------------------------------------------------------
function paintGarden(g, v, t, rng) {
  vgrad(g, 0, 0, SCENE_W, 250, [[0, '#8fd4f2'], [0.6, '#c8ecf7'], [1, '#eef7dc']]);
  // Morning sun with slow-turning rays.
  glow(g, 64, 56, 92, 'rgba(255,224,130,0.9)', 0.65);
  g.save();
  g.translate(64, 56);
  g.rotate(t * 0.05);
  g.strokeStyle = 'rgba(255,196,64,0.75)';
  g.lineWidth = 4.4;
  g.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    g.beginPath();
    g.moveTo(Math.cos(ang) * 34, Math.sin(ang) * 34);
    g.lineTo(Math.cos(ang) * 46, Math.sin(ang) * 46);
    g.stroke();
  }
  g.restore();
  circle(g, 64, 56, 26, '#ffd94d');
  circle(g, 64, 56, 21, '#ffe98a');

  cloud(g, 186, 50, 0.95, 'rgba(255,255,255,0.95)');
  cloud(g, 356, 38, 0.8, 'rgba(255,255,255,0.9)');
  cloud(g, 452, 84, 0.62, 'rgba(255,255,255,0.85)');
  // Difference 6: a small extra cloud drifts in.
  if (v.has(6)) cloud(g, 268, 84, 0.66, 'rgba(255,255,255,0.95)');
  gull(g, 150, 96, 0.7, '#5a7a96', t);
  gull(g, 404, 118, 0.6, '#5a7a96', t);

  // Rolling hills and the lawn.
  g.fillStyle = '#9ed68a';
  g.beginPath();
  g.moveTo(0, 252);
  g.quadraticCurveTo(110, 182, 250, 224);
  g.quadraticCurveTo(380, 258, 480, 216);
  g.lineTo(480, 360); g.lineTo(0, 360);
  g.closePath();
  g.fill();
  vgrad(g, 0, 248, SCENE_W, SCENE_H - 248, [[0, '#79c25e'], [1, '#4d9440']]);
  // Distant hilltop trees.
  for (const [tx, ty, s] of [[52, 232, 0.5], [128, 218, 0.42], [316, 232, 0.46]]) {
    g.fillStyle = '#6b4630';
    g.fillRect(tx - 2, ty - 12 * s * 2, 4, 14 * s * 2);
    circle(g, tx, ty - 30 * s * 2, 17 * s * 2, '#5da34c');
    circle(g, tx - 12 * s * 2, ty - 20 * s * 2, 12 * s * 2, '#6db35a');
    circle(g, tx + 12 * s * 2, ty - 20 * s * 2, 12 * s * 2, '#549a45');
  }

  // Picket fence with a gate gap where the stone path comes through.
  picketFence(g, -4, 296, 240, 36);
  picketFence(g, 344, 484, 240, 36);
  g.fillStyle = '#d9c9a8';
  g.fillRect(296, 234, 9, 48);
  g.fillRect(335, 234, 9, 48);
  circle(g, 300.5, 232, 6, '#c9b48c');
  circle(g, 339.5, 232, 6, '#c9b48c');
  // Sunflowers nodding along the fence.
  for (const [sx, sy] of [[34, 238], [72, 230], [262, 234]]) {
    g.strokeStyle = '#3e7a34';
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(sx, 282);
    g.quadraticCurveTo(sx + 3, (sy + 282) / 2, sx, sy);
    g.stroke();
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      ellipse(g, sx + Math.cos(ang) * 10, sy + Math.sin(ang) * 10, 7, 4, '#f5b82e', ang);
    }
    circle(g, sx, sy, 8.5, '#6b4630');
    circle(g, sx, sy, 5.5, '#54371f');
  }

  // Stepping-stone path from the gate.
  const stones = [[320, 288, 17], [314, 308, 21], [322, 330, 26], [312, 354, 32]];
  for (const [sx, sy, sr] of stones) {
    ellipse(g, sx, sy, sr, sr * 0.34, '#cfc8b8');
    ellipse(g, sx - sr * 0.18, sy - 2, sr * 0.62, sr * 0.2, '#e2dccb');
  }

  // The big apple tree; one apple is difference 0.
  const apples = [[-46, -116, 8.5], [32, -142, 8.5], [54, -94, 8], [-10, -160, 8], [-60, -82, 7.5], [14, -104, 10.5]];
  leafyTree(g, 392, 320, 1.12, { apples, skipApple: v.has(0) ? 5 : -1 });

  // Birdhouse on its pole; roof colour is difference 2.
  g.fillStyle = '#7a5636';
  g.fillRect(145, 208, 6, 96);
  groundShadow(g, 148, 306, 22, 0.2);
  g.fillStyle = '#a5764a';
  rr(g, 126, 168, 44, 44, 4);
  g.fill();
  g.strokeStyle = 'rgba(90,58,34,0.5)';
  g.lineWidth = 1.8;
  for (const ly of [180, 192, 204]) {
    g.beginPath();
    g.moveTo(128, ly); g.lineTo(168, ly);
    g.stroke();
  }
  g.fillStyle = v.has(2) ? '#2a6ab8' : '#c93b3b';
  g.beginPath();
  g.moveTo(118, 170); g.lineTo(148, 146); g.lineTo(178, 170);
  g.closePath();
  g.fill();
  circle(g, 148, 188, 9, '#3a2a1e');
  g.strokeStyle = '#7a5636';
  g.lineWidth = 3.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(138, 204); g.lineTo(158, 204);
  g.stroke();
  // A bluebird tenant.
  ellipse(g, 148, 196, 7.5, 6, '#4a90d9');
  circle(g, 154, 190, 5, '#5ea3e8');
  g.fillStyle = '#f0a832';
  g.beginPath();
  g.moveTo(158, 189); g.lineTo(164, 191); g.lineTo(158, 193);
  g.closePath();
  g.fill();
  circle(g, 155.5, 189, 1.4, '#1c2430');

  // Flower beds. In the left bed the pink blooms are difference 1.
  ellipse(g, 96, 334, 92, 25, '#5d4230');
  ellipse(g, 96, 330, 88, 22, '#6e4f38');
  const leftBed = [
    [34, 322, '#e85d8a'], [62, 314, '#e85d8a'], [92, 320, '#f3f0e6'], [122, 313, '#e85d8a'],
    [150, 321, '#c94f7c'], [48, 338, '#f3f0e6'], [80, 340, '#e85d8a'], [112, 338, '#e85d8a'],
    [140, 338, '#f3f0e6'],
  ];
  for (const [fx, fy, color] of leftBed) {
    const shown = v.has(1) && color === '#e85d8a' ? '#ffd94d' : color;
    flower(g, fx, fy, 7.5, shown);
  }
  ellipse(g, 356, 326, 58, 19, '#5d4230');
  ellipse(g, 356, 323, 54, 16, '#6e4f38');
  const rightBed = [[322, 316, '#9a6ad9'], [348, 311, '#e86a5a'], [376, 316, '#9a6ad9'], [336, 330, '#f3f0e6'], [366, 331, '#e86a5a']];
  for (const [fx, fy, color] of rightBed) flower(g, fx, fy, 7, color);

  // Pond in the corner; an extra lily bloom is difference 4.
  ellipse(g, 432, 348, 66, 17, '#7ec8e3');
  ellipse(g, 432, 345, 58, 13.5, '#a5dcf0');
  for (const [lx, ly] of [[404, 346], [452, 352], [428, 354]]) {
    g.fillStyle = '#4d9440';
    g.beginPath();
    g.ellipse(lx, ly, 11, 4.6, 0, 0.5, Math.PI * 2 - 0.5);
    g.lineTo(lx, ly);
    g.closePath();
    g.fill();
  }
  const lily = (x, y) => {
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      ellipse(g, x + Math.cos(ang) * 4.6, y + Math.sin(ang) * 2.6, 4.6, 2.8, '#f7b8d0', ang);
    }
    circle(g, x, y, 2.6, '#ffd94d');
  };
  lily(416, 342);
  if (v.has(4)) lily(452, 346);

  // Watering can left by the bed.
  g.fillStyle = '#1f8a8c';
  rr(g, 160, 326, 30, 24, 5);
  g.fill();
  g.strokeStyle = '#17706f';
  g.lineWidth = 4.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(162, 334); g.lineTo(144, 320);
  g.stroke();
  circle(g, 142, 318, 5.5, '#17706f');
  g.beginPath();
  g.arc(175, 326, 11, Math.PI, Math.PI * 2);
  g.stroke();

  // Difference 5: the rabbit has hopped to a new patch of lawn.
  if (v.has(5)) rabbit(g, 262, 340, 0.92);
  else rabbit(g, 210, 326, 0.92);

  // Difference 3: the butterfly's wings change colour.
  const bx = 252 + Math.sin(t * 0.9) * 7;
  const by = 150 + Math.sin(t * 1.7) * 5;
  butterfly(g, bx, by, 1.05, v.has(3) ? '#9a6ad9' : '#f28c28', t);

  grassTufts(g, rng, 42, { y0: 292, y1: 356 });
  // A few drifting pollen motes in the sunshine.
  for (let i = 0; i < 12; i++) {
    const x = rng() * SCENE_W;
    const y = 120 + rng() * 200;
    const phase = rng() * Math.PI * 2;
    circle(g, x + Math.sin(t * 0.7 + phase) * 8, y + Math.cos(t * 0.5 + phase) * 6, 1.8, 'rgba(255,250,210,0.55)');
  }
}

// ---------------------------------------------------------------------------
// Level 4 — Market at Noon
// ---------------------------------------------------------------------------
function paintMarket(g, v, t, rng) {
  vgrad(g, 0, 0, SCENE_W, 200, [[0, '#7ec8f0'], [1, '#dff3fb']]);
  glow(g, 448, 34, 66, 'rgba(255,230,150,0.9)', 0.55);
  circle(g, 448, 34, 19, '#ffd94d');
  cloud(g, 84, 40, 0.8, 'rgba(255,255,255,0.95)');
  cloud(g, 330, 30, 0.66, 'rgba(255,255,255,0.9)');

  // Backdrop facades.
  const facades = [
    { x: -8, w: 168, top: 84, wall: '#f2c99a', roof: '#b85c48' },
    { x: 160, w: 160, top: 66, wall: '#f7ead0', roof: '#a04a3e' },
    { x: 320, w: 168, top: 88, wall: '#f2b8a0', roof: '#b85c48' },
  ];
  for (const f of facades) {
    g.fillStyle = f.wall;
    g.fillRect(f.x, f.top, f.w, 252 - f.top);
    g.fillStyle = f.roof;
    g.beginPath();
    g.moveTo(f.x - 6, f.top + 4);
    g.lineTo(f.x + f.w / 2, f.top - 30);
    g.lineTo(f.x + f.w + 6, f.top + 4);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(120,60,40,0.35)';
    g.lineWidth = 1.6;
    for (let i = 1; i < 4; i++) {
      const yy = f.top + 4 - i * 8;
      g.beginPath();
      g.moveTo(f.x + (f.w / 2) * (i / 4) * 0.92, yy);
      g.lineTo(f.x + f.w - (f.w / 2) * (i / 4) * 0.92, yy);
      g.stroke();
    }
  }
  // Windows with flower boxes.
  const wins = [[34, 112], [104, 112], [196, 96], [262, 96], [352, 116], [422, 116]];
  for (const [wx, wy] of wins) {
    windowPane(g, wx, wy, 30, 40, { lit: false, frame: '#8a5a44', glass: '#bfe3f2' });
    g.fillStyle = '#7a4a34';
    g.fillRect(wx - 3, wy + 42, 36, 8);
    for (let i = 0; i < 4; i++) circle(g, wx + 4 + i * 8, wy + 41, 4, ['#e85d8a', '#e8452c', '#f5c542', '#e85d8a'][i]);
  }
  // Difference 6: the tower clock tells a different time.
  circle(g, 240, 108, 25, '#fbf6ea');
  g.strokeStyle = '#6b4630';
  g.lineWidth = 3.4;
  g.beginPath();
  g.arc(240, 108, 25, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#6b4630';
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    circle(g, 240 + Math.cos(ang) * 19.5, 108 + Math.sin(ang) * 19.5, i % 3 === 0 ? 2.4 : 1.4, '#6b4630');
  }
  const hourAng = v.has(6) ? (4.33 / 12) * Math.PI * 2 - Math.PI / 2 : -Math.PI / 2;
  const minAng = v.has(6) ? (20 / 60) * Math.PI * 2 - Math.PI / 2 : -Math.PI / 2;
  g.strokeStyle = '#3a2a1e';
  g.lineCap = 'round';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(240, 108);
  g.lineTo(240 + Math.cos(hourAng) * 12, 108 + Math.sin(hourAng) * 12);
  g.stroke();
  g.lineWidth = 2.8;
  g.beginPath();
  g.moveTo(240, 108);
  g.lineTo(240 + Math.cos(minAng) * 18, 108 + Math.sin(minAng) * 18);
  g.stroke();
  circle(g, 240, 108, 3, '#c93b3b');

  // Plaza paving.
  vgrad(g, 0, 252, SCENE_W, SCENE_H - 252, [[0, '#e3c9a2'], [1, '#c9a878']]);
  g.strokeStyle = 'rgba(150,115,75,0.4)';
  g.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(0, 268 + i * 17);
    g.lineTo(SCENE_W, 268 + i * 17);
    g.stroke();
  }
  for (let i = 0; i < 30; i++) {
    const x = rng() * SCENE_W;
    const y = 262 + rng() * 92;
    g.strokeStyle = 'rgba(150,115,75,0.35)';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 4, y + 15);
    g.stroke();
  }

  // Stall helper: posts, counter, striped awning.
  const stall = (x, w, c1, label) => {
    g.fillStyle = '#6b4630';
    g.fillRect(x + 4, 178, 6, 112);
    g.fillRect(x + w - 10, 178, 6, 112);
    awning(g, x, 148, w, 30, c1, '#f7ead0', 8);
    g.fillStyle = '#825a3a';
    rr(g, x + 6, 248, w - 12, 42, 3);
    g.fill();
    g.fillStyle = '#9a6b3f';
    g.fillRect(x + 2, 242, w - 4, 9);
    g.strokeStyle = 'rgba(70,44,24,0.5)';
    g.lineWidth = 1.8;
    for (let i = 1; i < 4; i++) {
      g.beginPath();
      g.moveTo(x + 6 + ((w - 12) / 4) * i, 252);
      g.lineTo(x + 6 + ((w - 12) / 4) * i, 288);
      g.stroke();
    }
    if (label) signBoard(g, x + w / 2, 206, 42, 32, label, { board: '#7a4a2e' });
  };
  // Difference 0: the left stall's awning stripes change colour.
  stall(22, 152, v.has(0) ? '#2e9e5b' : '#c93b3b', null);
  stall(184, 126, '#2a6ab8', 'wave');
  stall(320, 140, '#e8a13a', null);

  // Goods on the counters.
  fruitPile(g, 58, 236, 16, '#f28c28');
  fruitPile(g, 104, 236, 16, '#c22f2f');
  fruitPile(g, 148, 236, 15, '#f5d94d');
  // Difference 1: the grape pile ripens from purple to green.
  fruitPile(g, 216, 236, 16, v.has(1) ? '#8fce5a' : '#7a4a9e');
  fruitPile(g, 262, 236, 16, '#f2a65a');
  // Bread loaves and cheese wheels on the right stall.
  for (const [bx, by] of [[348, 238], [378, 240], [363, 228]]) {
    ellipse(g, bx, by, 17, 9, '#d99a4e');
    g.strokeStyle = 'rgba(140,90,40,0.6)';
    g.lineWidth = 1.8;
    for (const dx of [-8, 0, 8]) {
      g.beginPath();
      g.moveTo(bx + dx - 3, by - 5);
      g.lineTo(bx + dx + 3, by + 2);
      g.stroke();
    }
  }
  for (const [cx, cy] of [[420, 240], [438, 232]]) {
    ellipse(g, cx, cy, 16, 8, '#f5c542');
    ellipse(g, cx, cy - 4, 16, 8, '#ffd94d');
    circle(g, cx - 5, cy - 5, 2.6, '#e0aa2e');
    circle(g, cx + 6, cy - 3, 2, '#e0aa2e');
  }
  // Jars of honey between the stalls.
  for (const jx of [168, 312]) {
    g.fillStyle = 'rgba(240,180,60,0.9)';
    rr(g, jx, 226, 13, 17, 3);
    g.fill();
    g.fillStyle = '#8a5a2b';
    g.fillRect(jx - 1, 222, 15, 5);
  }
  crate(g, 190, 296, 40, 30);
  crate(g, 330, 298, 38, 28, '#8a5f36');
  barrel(g, 288, 292, 28, 38);

  // Bunting overhead; one missing flag is difference 2.
  const flagColors = ['#e8452c', '#f5c542', '#2e9e5b', '#2a6ab8', '#e85d8a'];
  bunting(g, -6, 34, 240, 56, 26, flagColors, { count: 9 });
  bunting(g, 240, 56, 486, 34, 26, flagColors, { count: 9, skip: v.has(2) ? 5 : -1 });

  // Shoppers browsing the stalls.
  const shopper = (x, y, s, dress, hat) => {
    groundShadow(g, x, y + 2, 17 * s, 0.2);
    g.fillStyle = dress;
    g.beginPath();
    g.moveTo(x - 13 * s, y);
    g.quadraticCurveTo(x - 9 * s, y - 40 * s, x, y - 44 * s);
    g.quadraticCurveTo(x + 9 * s, y - 40 * s, x + 13 * s, y);
    g.closePath();
    g.fill();
    circle(g, x, y - 52 * s, 8.5 * s, '#f2c49b');
    g.fillStyle = hat;
    ellipse(g, x, y - 58 * s, 15 * s, 4.4 * s, hat);
    g.beginPath();
    g.ellipse(x, y - 59 * s, 9 * s, 7 * s, 0, Math.PI, Math.PI * 2);
    g.fill();
    // Shopping basket.
    g.fillStyle = '#b8894f';
    g.beginPath();
    g.moveTo(x + 12 * s, y - 26 * s);
    g.lineTo(x + 27 * s, y - 26 * s);
    g.lineTo(x + 24 * s, y - 12 * s);
    g.lineTo(x + 15 * s, y - 12 * s);
    g.closePath();
    g.fill();
    circle(g, x + 17 * s, y - 28 * s, 4.4 * s, '#c22f2f');
    circle(g, x + 23 * s, y - 28 * s, 4.4 * s, '#f28c28');
  };
  shopper(146, 340, 1, '#2a7a8c', '#f5c542');
  shopper(300, 344, 0.92, '#b83a5e', '#f7ead0');

  // Difference 4: the market cat changes its coat.
  crate(g, 28, 318, 54, 34);
  cat(g, 55, 318, 0.88, v.has(4) ? '#2b2430' : '#e88a3a', { t });

  // Bicycle leaning by the right stall; basket flowers are difference 3.
  g.strokeStyle = '#37414f';
  g.lineWidth = 3.4;
  for (const wx of [376, 434]) {
    g.beginPath();
    g.arc(wx, 330, 23, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.3;
    g.strokeStyle = 'rgba(90,105,125,0.7)';
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.4;
      g.beginPath();
      g.moveTo(wx, 330);
      g.lineTo(wx + Math.cos(ang) * 22, 330 + Math.sin(ang) * 22);
      g.stroke();
    }
    g.strokeStyle = '#37414f';
    g.lineWidth = 3.4;
    circle(g, wx, 330, 3.4, '#37414f');
  }
  g.strokeStyle = '#b83a3a';
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(376, 330); g.lineTo(402, 300); g.lineTo(428, 302); g.lineTo(434, 330);
  g.moveTo(402, 300); g.lineTo(406, 330); g.lineTo(376, 330);
  g.moveTo(406, 330); g.lineTo(428, 302);
  g.stroke();
  g.strokeStyle = '#37414f';
  g.lineWidth = 3.4;
  g.beginPath();
  g.moveTo(402, 300); g.lineTo(398, 290);
  g.moveTo(428, 302); g.lineTo(434, 288);
  g.quadraticCurveTo(442, 284, 446, 290);
  g.stroke();
  ellipse(g, 396, 288, 10, 4, '#5d3b26');
  // Front basket, with or without its flowers.
  g.fillStyle = '#b8894f';
  g.beginPath();
  g.moveTo(430, 292); g.lineTo(462, 292); g.lineTo(457, 314); g.lineTo(435, 314);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(120,80,40,0.55)';
  g.lineWidth = 1.8;
  for (const fy of [298, 305]) {
    g.beginPath();
    g.moveTo(431, fy); g.lineTo(461, fy);
    g.stroke();
  }
  if (v.has(3)) {
    flower(g, 438, 286, 6.5, '#e85d8a');
    flower(g, 450, 282, 6.5, '#f5c542');
    flower(g, 458, 288, 5.5, '#9a6ad9');
  }

  // Difference 5: the corner lamp is lit (or not) at noon.
  lampPost(g, 464, 332, 152, { lit: v.has(5), post: '#37414f' });
}

// ---------------------------------------------------------------------------
// Level 5 — Observatory Night
// ---------------------------------------------------------------------------
function paintObservatory(g, v, t, rng) {
  vgrad(g, 0, 0, SCENE_W, 292, [[0, '#0a0f2c'], [0.6, '#1c2a52'], [1, '#2e4070']]);
  // Milky way: a soft band plus denser stars along the diagonal.
  g.save();
  g.translate(240, 118);
  g.rotate(0.62);
  const mw = g.createLinearGradient(0, -46, 0, 46);
  mw.addColorStop(0, 'rgba(200,215,255,0)');
  mw.addColorStop(0.5, 'rgba(200,215,255,0.16)');
  mw.addColorStop(1, 'rgba(200,215,255,0)');
  g.fillStyle = mw;
  g.fillRect(-330, -46, 660, 92);
  g.restore();
  for (let i = 0; i < 110; i++) {
    const along = rng();
    const spread = (rng() * 2 - 1) * 40 * (1 - Math.abs(along - 0.5));
    const x = lerp(30, 450, along) + spread * 0.58;
    const y = lerp(-16, 252, along) - spread * 0.81;
    g.globalAlpha = 0.3 + rng() * 0.7;
    circle(g, x, y, 0.6 + rng() * 1.2, '#e8efff');
  }
  g.globalAlpha = 1;
  starField(g, rng, 120, { y1: 250, t });

  moon(g, 66, 60, 22, { crescent: true, shadow: '#141c42' });
  // Difference 0: the comet streaks by, or doesn't.
  if (!v.has(0)) comet(g, 378, 64, 118, 2.62);

  // A dipper constellation; one extra star is difference 6.
  const dipper = [[196, 52], [224, 44], [252, 50], [276, 66], [300, 60], [322, 76], [344, 70]];
  g.strokeStyle = 'rgba(170,200,255,0.4)';
  g.lineWidth = 1.4;
  g.beginPath();
  dipper.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.stroke();
  for (const [x, y] of dipper) {
    sparkle(g, x, y, 6.5, '#dfeaff', 0.9);
    circle(g, x, y, 2, '#ffffff');
  }
  if (v.has(6)) {
    sparkle(g, 288, 36, 8.5, '#ffe9b0', 0.95);
    circle(g, 288, 36, 2.4, '#ffffff');
  }

  // Snowy mountain ridge and pine forest band.
  g.fillStyle = '#232f57';
  g.beginPath();
  g.moveTo(0, 292);
  g.lineTo(58, 232); g.lineTo(112, 268); g.lineTo(176, 224);
  g.lineTo(248, 266); g.lineTo(322, 230); g.lineTo(398, 268);
  g.lineTo(448, 240); g.lineTo(480, 264); g.lineTo(480, 292);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(230,240,255,0.85)';
  for (const [px, py] of [[58, 232], [176, 224], [322, 230], [448, 240]]) {
    g.beginPath();
    g.moveTo(px - 15, py + 17);
    g.lineTo(px, py);
    g.lineTo(px + 15, py + 17);
    g.lineTo(px + 6, py + 12);
    g.lineTo(px, py + 18);
    g.lineTo(px - 7, py + 12);
    g.closePath();
    g.fill();
  }
  for (const [px, s] of [[16, 0.62], [44, 0.78], [330, 0.7], [358, 0.58], [452, 0.8], [474, 0.64], [96, 0.55], [300, 0.5]]) {
    pine(g, px, 300, s, '#16283e');
  }

  // Snowfield.
  vgrad(g, 0, 286, SCENE_W, SCENE_H - 286, [[0, '#e6eefb'], [1, '#b4c6e4']]);
  for (let i = 0; i < 60; i++) {
    const x = rng() * SCENE_W;
    const y = 292 + rng() * 62;
    sparkle(g, x, y, 2.6, '#ffffff', 0.35 + rng() * 0.5);
  }
  // Packed-snow path to the observatory door.
  g.fillStyle = 'rgba(150,175,215,0.55)';
  g.beginPath();
  g.moveTo(198, 322); g.lineTo(226, 322); g.lineTo(252, 360); g.lineTo(196, 360);
  g.closePath();
  g.fill();

  // Main observatory building.
  vgrad(g, 118, 224, 184, 98, [[0, '#46557c'], [1, '#323f63']]);
  g.strokeStyle = 'rgba(20,28,52,0.45)';
  g.lineWidth = 1.6;
  for (let y = 244; y < 322; y += 18) {
    g.beginPath();
    g.moveTo(118, y); g.lineTo(302, y);
    g.stroke();
  }
  g.fillStyle = '#2c3a5e';
  g.fillRect(112, 216, 196, 10);
  windowPane(g, 140, 254, 24, 32, { frame: '#232f4e' });
  windowPane(g, 256, 254, 24, 32, { frame: '#232f4e' });
  // Difference 2: the round window above the door goes dark.
  if (v.has(2)) {
    circle(g, 210, 242, 11, '#232a42');
  } else {
    glow(g, 210, 242, 30, 'rgba(255,214,130,0.85)', 0.5);
    circle(g, 210, 242, 11, '#ffd98a');
  }
  g.strokeStyle = '#232f4e';
  g.lineWidth = 2.6;
  g.beginPath();
  g.arc(210, 242, 11, 0, Math.PI * 2);
  g.moveTo(199, 242); g.lineTo(221, 242);
  g.moveTo(210, 231); g.lineTo(210, 253);
  g.stroke();
  // Door with lamplight in the crack.
  g.fillStyle = '#2a3352';
  g.beginPath();
  g.moveTo(194, 322); g.lineTo(194, 284); g.arc(210, 284, 16, Math.PI, 0); g.lineTo(226, 322);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,200,110,0.9)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(210, 270); g.lineTo(210, 322);
  g.stroke();
  circle(g, 204, 300, 2.4, '#d9a441');
  circle(g, 216, 300, 2.4, '#d9a441');
  glow(g, 210, 306, 40, 'rgba(255,190,100,0.7)', 0.3);

  // The great dome. Difference 1: the shutter opens and the telescope
  // swings out to look at the sky.
  const domeGrad = g.createLinearGradient(126, 140, 294, 224);
  domeGrad.addColorStop(0, '#9db2d4');
  domeGrad.addColorStop(0.55, '#6d84b2');
  domeGrad.addColorStop(1, '#4a5f8c');
  g.fillStyle = domeGrad;
  g.beginPath();
  g.arc(210, 224, 84, Math.PI, 0);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(34,46,78,0.5)';
  g.lineWidth = 1.8;
  for (const f of [-0.62, -0.3, 0.3, 0.62]) {
    g.beginPath();
    g.ellipse(210, 224, Math.abs(f) * 84, 84, 0, Math.PI, Math.PI * 2);
    g.stroke();
  }
  g.beginPath();
  g.ellipse(210, 224, 84, 30, 0, Math.PI, Math.PI * 2);
  g.stroke();
  // Snow settled on the dome's shoulder.
  g.fillStyle = 'rgba(240,247,255,0.9)';
  g.beginPath();
  g.ellipse(158, 168, 30, 10, -0.62, 0, Math.PI * 2);
  g.fill();
  if (v.has(1)) {
    // Open slit: dark interior, telescope tube angled up to the stars.
    g.fillStyle = '#0a0f24';
    g.beginPath();
    g.moveTo(196, 224);
    g.lineTo(200, 148);
    g.quadraticCurveTo(210, 138, 222, 148);
    g.lineTo(226, 224);
    g.closePath();
    g.fill();
    g.save();
    g.translate(212, 212);
    g.rotate(-0.72);
    const tube = g.createLinearGradient(0, -9, 0, 9);
    tube.addColorStop(0, '#e8eef8');
    tube.addColorStop(0.5, '#aebdd6');
    tube.addColorStop(1, '#6d7fa3');
    g.fillStyle = tube;
    rr(g, -14, -9, 96, 18, 7);
    g.fill();
    g.fillStyle = '#37466a';
    rr(g, 66, -11, 16, 22, 5);
    g.fill();
    ellipse(g, 82, 0, 4, 9, '#bfe3ff');
    g.fillStyle = '#c93b3b';
    g.fillRect(18, -9, 7, 18);
    g.restore();
    circle(g, 212, 214, 9, '#37466a');
  } else {
    // Closed shutter band over the slit.
    g.fillStyle = '#54688f';
    g.beginPath();
    g.moveTo(194, 224);
    g.lineTo(198, 146);
    g.quadraticCurveTo(210, 136, 224, 146);
    g.lineTo(228, 224);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(34,46,78,0.65)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(194, 224); g.lineTo(198, 146);
    g.moveTo(228, 224); g.lineTo(224, 146);
    g.stroke();
    for (let y = 168; y < 220; y += 16) {
      g.beginPath();
      g.moveTo(196 + (220 - y) * 0.03, y);
      g.lineTo(226 - (220 - y) * 0.03, y);
      g.stroke();
    }
  }

  // Smaller copper dome to the right.
  vgrad(g, 330, 262, 100, 60, [[0, '#3d4a6e'], [1, '#2c3857']]);
  g.fillStyle = '#263354';
  g.fillRect(326, 256, 108, 8);
  const copper = g.createLinearGradient(332, 214, 428, 262);
  copper.addColorStop(0, '#d99a68');
  copper.addColorStop(0.55, '#b0764a');
  copper.addColorStop(1, '#7d5233');
  g.fillStyle = copper;
  g.beginPath();
  g.arc(380, 262, 50, Math.PI, 0);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(90,54,30,0.55)';
  g.lineWidth = 1.8;
  for (const f of [-0.5, 0, 0.5]) {
    g.beginPath();
    g.ellipse(380, 262, Math.max(2, Math.abs(f) * 50), 50, 0, Math.PI, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = 'rgba(240,247,255,0.85)';
  g.beginPath();
  g.ellipse(352, 232, 18, 6.5, -0.6, 0, Math.PI * 2);
  g.fill();
  windowPane(g, 368, 282, 22, 28, { frame: '#232f4e' });
  circle(g, 380, 208, 3.6, '#d9a441');

  // Foreground pine with a branch; the owl on it is difference 4.
  pine(g, 58, 336, 1.3, '#1d3a44');
  g.strokeStyle = '#3a2a1e';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(66, 262);
  g.quadraticCurveTo(92, 254, 116, 258);
  g.stroke();
  if (!v.has(4)) owl(g, 94, 256, 0.95);

  // A snowman keeping watch by the path.
  groundShadow(g, 108, 340, 26, 0.18);
  circle(g, 108, 326, 17, '#f4f9ff');
  circle(g, 108, 300, 12.5, '#fbfdff');
  circle(g, 104, 297, 1.8, '#26304a');
  circle(g, 112, 297, 1.8, '#26304a');
  g.fillStyle = '#f28c28';
  g.beginPath();
  g.moveTo(108, 300); g.lineTo(122, 303); g.lineTo(108, 305);
  g.closePath();
  g.fill();
  g.strokeStyle = '#c93b3b';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(108, 308, 10, Math.PI * 0.15, Math.PI * 0.9);
  g.stroke();
  g.beginPath();
  g.moveTo(116, 314); g.lineTo(120, 328);
  g.stroke();
  circle(g, 108, 322, 2.2, '#26304a');
  circle(g, 108, 331, 2.2, '#26304a');
  g.strokeStyle = '#5d4230';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(93, 318); g.lineTo(76, 306);
  g.moveTo(80, 310); g.lineTo(74, 300);
  g.stroke();

  // Path lanterns; one burns cyan instead of amber (difference 3).
  const pathLantern = (x, y, color) => {
    g.fillStyle = '#2c3857';
    g.fillRect(x - 2, y - 16, 4, 18);
    lantern(g, x, y - 24, 8.5, color, { t, sway: 0.04 });
  };
  pathLantern(176, 338, '#ffb35c');
  pathLantern(264, 344, v.has(3) ? '#3fd2e0' : '#ffb35c');
  pathLantern(188, 358, '#ffb35c');

  // Difference 5: the radio dish has swung to listen elsewhere.
  g.fillStyle = '#37466a';
  g.beginPath();
  g.moveTo(428, 344); g.lineTo(444, 344); g.lineTo(439, 316); g.lineTo(433, 316);
  g.closePath();
  g.fill();
  g.save();
  g.translate(436, 308);
  g.rotate(v.has(5) ? 0.42 : -0.55);
  const dishGrad = g.createRadialGradient(-8, -8, 4, 0, 0, 34);
  dishGrad.addColorStop(0, '#eef3fb');
  dishGrad.addColorStop(1, '#93a6c4');
  g.fillStyle = dishGrad;
  g.beginPath();
  g.ellipse(0, 0, 34, 15, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#5a6f9e';
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.ellipse(0, -3, 24, 9.5, 0, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(90,111,158,0.6)';
  g.stroke();
  g.strokeStyle = '#37466a';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(0, 0); g.lineTo(0, -20);
  g.stroke();
  circle(g, 0, -22, 4, '#c93b3b');
  g.restore();

  // Falling snow, identical flakes on both sides.
  for (let i = 0; i < 46; i++) {
    const x0 = rng() * SCENE_W;
    const y0 = rng() * SCENE_H;
    const speed = 12 + rng() * 20;
    const swayPhase = rng() * Math.PI * 2;
    const y = (y0 + t * speed) % SCENE_H;
    const x = x0 + Math.sin(t * 0.9 + swayPhase) * 7;
    g.globalAlpha = 0.35 + 0.5 * ((y0 % 10) / 10);
    circle(g, x, y, 1.5 + (y0 % 3) * 0.55, '#ffffff');
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Level catalogue
// ---------------------------------------------------------------------------
export const LEVELS = [
  {
    name: 'Lantern Festival Street',
    place: 'Two festival streets, hung with twin lanterns',
    time: 150,
    hints: 3,
    seed: 1201,
    accent: '#e8452c',
    paint: paintLanternStreet,
    diffs: [
      { x: 402, y: 56, r: 36, label: 'The moon became a crescent' },
      { x: 150, y: 214, r: 40, label: 'The big lantern changed colour' },
      { x: 440, y: 272, r: 32, label: 'The cat on the wall vanished' },
      { x: 340, y: 104, r: 25, label: 'An extra star lantern appeared' },
      { x: 82, y: 214, r: 34, label: 'The shop sign emblem changed' },
      { x: 180, y: 272, r: 36, label: 'The stall canopy changed colour' },
      { x: 116, y: 315, r: 32, x2: 380, y2: 319, label: 'The barrel moved across the street' },
    ],
  },
  {
    name: 'Harbor at Dusk',
    place: 'The last light over the water, twice',
    time: 150,
    hints: 3,
    seed: 2202,
    accent: '#f28c28',
    paint: paintHarbor,
    diffs: [
      { x: 168, y: 198, r: 42, label: 'The sun shrank' },
      { x: 421, y: 182, r: 38, label: 'The lighthouse stripes changed colour' },
      { x: 128, y: 244, r: 36, label: 'The sail changed colour' },
      { x: 296, y: 242, r: 25, label: 'The fishing boat lost its flag' },
      { x: 78, y: 285, r: 30, label: 'An extra crate was stacked on the pier' },
      { x: 296, y: 76, r: 26, label: 'A gull flew away' },
      { x: 332, y: 322, r: 27, x2: 386, y2: 314, label: 'The buoy drifted to a new mooring' },
    ],
  },
  {
    name: 'Garden Morning',
    place: 'Sunshine, apples and one restless rabbit',
    time: 160,
    hints: 3,
    seed: 3303,
    accent: '#57a047',
    paint: paintGarden,
    diffs: [
      { x: 408, y: 204, r: 26, label: 'An apple is missing from the tree' },
      { x: 96, y: 322, r: 38, label: 'The pink flowers turned yellow' },
      { x: 148, y: 182, r: 32, label: 'The birdhouse roof changed colour' },
      { x: 252, y: 150, r: 28, label: "The butterfly's wings changed colour" },
      { x: 452, y: 346, r: 24, label: 'An extra lily bloomed on the pond' },
      { x: 210, y: 310, r: 30, x2: 262, y2: 324, label: 'The rabbit hopped to a new spot' },
      { x: 268, y: 84, r: 30, label: 'A small extra cloud drifted in' },
    ],
  },
  {
    name: 'Market at Noon',
    place: 'Stalls, bunting and a very patient cat',
    time: 160,
    hints: 3,
    seed: 4404,
    accent: '#2a6ab8',
    paint: paintMarket,
    diffs: [
      { x: 98, y: 164, r: 38, label: "The left stall's awning changed colour" },
      { x: 216, y: 232, r: 30, label: 'The grapes ripened from purple to green' },
      { x: 386, y: 76, r: 26, label: 'A bunting flag is missing' },
      { x: 446, y: 286, r: 27, label: 'Flowers appeared in the bicycle basket' },
      { x: 55, y: 286, r: 30, label: 'The market cat changed its coat' },
      { x: 464, y: 168, r: 27, label: 'The corner lamp is lit at noon' },
      { x: 240, y: 108, r: 31, label: 'The tower clock tells a different time' },
    ],
  },
  {
    name: 'Observatory Night',
    place: 'Snow, starlight and a listening dish',
    time: 170,
    hints: 3,
    seed: 5505,
    accent: '#7a9ad9',
    paint: paintObservatory,
    diffs: [
      { x: 378, y: 64, r: 34, label: 'The comet never came' },
      { x: 234, y: 176, r: 47, label: 'The dome opened and the telescope swung out' },
      { x: 210, y: 242, r: 24, label: 'The round window went dark' },
      { x: 264, y: 320, r: 24, label: 'A path lantern burns cyan' },
      { x: 94, y: 230, r: 30, label: 'The owl left its branch' },
      { x: 436, y: 306, r: 33, label: 'The radio dish swung round' },
      { x: 288, y: 36, r: 24, label: 'An extra star joined the constellation' },
    ],
  },
];
