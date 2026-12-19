// world.js — the archipelago of Dawn Courier: sky, sea, islands, rings, runway.
// Everything is drawn with Canvas 2D shapes projected from a simple
// top-down world (x = east, z = north, metres) into a chase view.

export const SUN_AZIMUTH = 0.85; // radians, dawn in the east-north-east

export const ISLANDS = [
  { x: -2600, z: -2400, radius: 1500, kind: "forest", seed: 11 },
  { x: 2400, z: -1800, radius: 1250, kind: "palm", seed: 23 },
  { x: -2300, z: 300, radius: 1350, kind: "town", seed: 37 },
  { x: 2600, z: 900, radius: 1600, kind: "mountain", seed: 41 },
  { x: -300, z: 1500, radius: 780, kind: "palm", seed: 53 },
  { x: 3200, z: 3300, radius: 1400, kind: "forest", seed: 67 },
  { x: -2900, z: 3600, radius: 1550, kind: "mountain", seed: 71 },
  { x: 1500, z: 4700, radius: 820, kind: "lighthouse", seed: 83 },
  { x: -2400, z: 6100, radius: 1300, kind: "town", seed: 97 },
  { x: 2500, z: 6500, radius: 1500, kind: "forest", seed: 103 },
  { x: -1750, z: 7900, radius: 980, kind: "palm", seed: 113 },
  { x: 2100, z: 8400, radius: 1150, kind: "lighthouse", seed: 127 },
  { x: 300, z: 10450, radius: 1900, kind: "runway", seed: 131 },
  { x: -3300, z: 10200, radius: 1450, kind: "mountain", seed: 139 },
  { x: 3800, z: 11200, radius: 1700, kind: "mountain", seed: 149 },
  { x: -900, z: 12800, radius: 1600, kind: "forest", seed: 157 },
  { x: 2600, z: 13400, radius: 1400, kind: "palm", seed: 163 },
];

export const RINGS = [
  { x: 0, z: 0, altitudeM: 265, radiusM: 58 },
  { x: 1350, z: 1850, altitudeM: 330, radiusM: 58 },
  { x: 550, z: 3850, altitudeM: 245, radiusM: 55 },
  { x: -950, z: 5600, altitudeM: 305, radiusM: 55 },
  { x: -200, z: 7600, altitudeM: 215, radiusM: 60 },
];

export const RUNWAY = {
  x: 300, z: 9850, heading: 0.16, lengthM: 1600, widthM: 148, elevationM: 14,
};

export function seededRandom(seed) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function projectPoint(view, plane, worldX, worldZ, altitudeM) {
  const dx = worldX - plane.x;
  const dz = worldZ - plane.z;
  const sinH = Math.sin(plane.heading);
  const cosH = Math.cos(plane.heading);
  const forward = dx * sinH + dz * cosH;
  const right = dx * cosH - dz * sinH;
  if (forward < 24) return null;
  return {
    x: view.cx + (right / forward) * view.focal,
    y: view.horizonY + ((plane.altitudeM - altitudeM) / forward) * view.focalY,
    forward,
    right,
    scale: view.focal / forward,
  };
}

export function distanceTo(plane, target) {
  return Math.hypot(target.x - plane.x, target.z - plane.z);
}

export function bearingTo(plane, target) {
  return Math.atan2(target.x - plane.x, target.z - plane.z);
}

// ---------------------------------------------------------------- sky & sea

function drawDawnSky(ctx, view, plane, timeSeconds) {
  const { width, horizonY } = view;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
  sky.addColorStop(0, "#141c42");
  sky.addColorStop(0.34, "#35407a");
  sky.addColorStop(0.58, "#7c5a8f");
  sky.addColorStop(0.78, "#d97b63");
  sky.addColorStop(0.93, "#f7b267");
  sky.addColorStop(1, "#ffe3ae");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 2);

  // Fading stars high in the indigo band.
  const starRandom = seededRandom(4242);
  ctx.fillStyle = "rgba(255,246,220,0.85)";
  for (let i = 0; i < 90; i++) {
    const sx = starRandom() * width;
    const sy = starRandom() * horizonY * 0.42;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeSeconds * 0.7 + i));
    ctx.globalAlpha = twinkle * (1 - sy / (horizonY * 0.5));
    ctx.fillRect(sx, sy, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;

  drawRisingSun(ctx, view, plane);
  drawDistantRidges(ctx, view, plane);
}

function drawRisingSun(ctx, view, plane) {
  const relative = wrapAngle(SUN_AZIMUTH - plane.heading);
  const sunX = view.cx + Math.tan(Math.max(-1.15, Math.min(1.15, relative))) * view.focal;
  const sunY = view.horizonY - view.height * 0.055;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, view.width * 0.34);
  glow.addColorStop(0, "rgba(255,236,190,0.95)");
  glow.addColorStop(0.16, "rgba(255,196,110,0.55)");
  glow.addColorStop(0.5, "rgba(244,140,90,0.18)");
  glow.addColorStop(1, "rgba(244,140,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, view.width, view.horizonY + 4);

  const disc = ctx.createRadialGradient(sunX, sunY - 8, 2, sunX, sunY, 46);
  disc.addColorStop(0, "#fff8e2");
  disc.addColorStop(0.75, "#ffd98c");
  disc.addColorStop(1, "#ffb35c");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();
  view.sunScreenX = sunX;
}

function drawDistantRidges(ctx, view, plane) {
  const layers = [
    { base: 6, amp: 46, color: "rgba(74,72,122,0.55)", parallax: 90, seed: 7 },
    { base: 2, amp: 30, color: "rgba(52,64,102,0.72)", parallax: 170, seed: 19 },
  ];
  for (const layer of layers) {
    const offset = -plane.heading * layer.parallax;
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, view.horizonY + 2);
    for (let x = 0; x <= view.width; x += 32) {
      const ridge =
        Math.sin((x + offset) * 0.006 + layer.seed) * 0.55 +
        Math.sin((x + offset) * 0.017 + layer.seed * 2) * 0.3 +
        Math.sin((x + offset) * 0.041 + layer.seed * 3) * 0.15;
      ctx.lineTo(x, view.horizonY - layer.base - Math.abs(ridge) * layer.amp);
    }
    ctx.lineTo(view.width, view.horizonY + 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSea(ctx, view, plane, timeSeconds) {
  const { width, height, horizonY } = view;
  const sea = ctx.createLinearGradient(0, horizonY, 0, height);
  sea.addColorStop(0, "#e8a06d");
  sea.addColorStop(0.08, "#7d7fae");
  sea.addColorStop(0.3, "#2e5f86");
  sea.addColorStop(0.65, "#17456e");
  sea.addColorStop(1, "#0d2f52");
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Golden glitter path under the sun.
  const sunX = view.sunScreenX ?? view.cx;
  const glitter = seededRandom(90210);
  for (let i = 0; i < 260; i++) {
    const depth = Math.pow(glitter(), 1.7);
    const y = horizonY + 4 + depth * (height - horizonY - 8);
    const spread = 26 + depth * width * 0.30;
    const drift = Math.sin(timeSeconds * 1.6 + i * 1.7) * (3 + depth * 14);
    const x = sunX + (glitter() - 0.5) * 2 * spread + drift;
    const len = 4 + depth * 42 * (0.4 + glitter());
    ctx.strokeStyle = `rgba(255,${196 + Math.floor(glitter() * 40)},120,${0.14 + depth * 0.5})`;
    ctx.lineWidth = 1 + depth * 2.2;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }

  // Cool wave flecks away from the glitter path.
  const flecks = seededRandom(1357);
  ctx.strokeStyle = "rgba(190,225,255,0.28)";
  for (let i = 0; i < 130; i++) {
    const depth = Math.pow(flecks(), 1.5);
    const y = horizonY + 6 + depth * (height - horizonY - 12);
    const x = flecks() * width + Math.sin(timeSeconds + i) * 6;
    const len = 5 + depth * 30;
    ctx.lineWidth = 1 + depth * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
}

function drawClouds(ctx, view, plane, timeSeconds) {
  const random = seededRandom(777);
  const clouds = [];
  for (let i = 0; i < 34; i++) {
    clouds.push({
      x: (random() - 0.5) * 26000 + plane.x * 0.15,
      z: (random() - 0.5) * 26000 + plane.z * 0.15 + 5000,
      altitudeM: 980 + random() * 560,
      size: 300 + random() * 480,
      tone: random(),
    });
  }
  clouds.sort((a, b) => distanceTo(plane, b) - distanceTo(plane, a));
  for (const cloud of clouds) {
    const driftX = cloud.x + Math.sin(timeSeconds * 0.02 + cloud.size) * 60;
    const p = projectPoint(view, plane, driftX, cloud.z, cloud.altitudeM);
    if (!p || p.forward > 22000 || p.forward < 2800) continue;
    const w = Math.min(370, cloud.size * p.scale);
    if (w < 26 || p.x < -w || p.x > view.width + w) continue;
    drawCloudPuff(ctx, p.x, p.y, w, cloud.tone);
  }
}

function drawCloudPuff(ctx, x, y, width, tone) {
  const puffs = [
    [-0.34, 0.05, 0.30], [-0.14, -0.10, 0.38], [0.08, -0.16, 0.44],
    [0.30, -0.04, 0.34], [0.44, 0.07, 0.24], [0, 0.08, 0.42],
  ];
  for (const [ox, oy, r] of puffs) {
    const grad = ctx.createRadialGradient(
      x + ox * width, y + oy * width - r * width * 0.25, r * width * 0.1,
      x + ox * width, y + oy * width, r * width);
    const warm = tone > 0.45;
    grad.addColorStop(0, warm ? "rgba(255,224,196,0.80)" : "rgba(238,232,255,0.78)");
    grad.addColorStop(0.65, warm ? "rgba(244,170,150,0.48)" : "rgba(176,168,214,0.44)");
    grad.addColorStop(1, "rgba(150,140,190,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x + ox * width, y + oy * width, r * width, r * width * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBirdFlock(ctx, view, plane, timeSeconds) {
  const random = seededRandom(5150);
  ctx.strokeStyle = "rgba(30,34,64,0.75)";
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 9; i++) {
    const bx = plane.x + 900 + i * 130 + Math.sin(timeSeconds * 0.24 + i) * 90;
    const bz = plane.z + 2400 + (i % 3) * 160;
    const p = projectPoint(view, plane, bx, bz, 430 + (i % 4) * 26);
    if (!p) continue;
    const flap = Math.sin(timeSeconds * 7 + i * 1.3) * 4;
    const s = Math.max(3, 900 * p.scale * 0.012);
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y + flap * 0.4);
    ctx.quadraticCurveTo(p.x - s * 0.4, p.y - s * 0.45 - flap, p.x, p.y);
    ctx.quadraticCurveTo(p.x + s * 0.4, p.y - s * 0.45 - flap, p.x + s, p.y + flap * 0.4);
    ctx.stroke();
    void random;
  }
}

// ------------------------------------------------------------------- islands

function islandBlobPath(ctx, cx, cy, rx, ry, seed, wobble) {
  const random = seededRandom(seed);
  const points = [];
  const steps = 26;
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const bump = 1 + (random() - 0.5) * wobble + Math.sin(angle * 3 + seed) * 0.05;
    points.push([cx + Math.cos(angle) * rx * bump, cy + Math.sin(angle) * ry * bump]);
  }
  ctx.beginPath();
  ctx.moveTo((points[0][0] + points[steps - 1][0]) / 2, (points[0][1] + points[steps - 1][1]) / 2);
  for (let i = 0; i < steps; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[(i + 1) % steps];
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  ctx.closePath();
}

function drawIsland(ctx, view, plane, island, timeSeconds) {
  const centre = projectPoint(view, plane, island.x, island.z, 0);
  const nearEdge = projectPoint(
    view, plane,
    island.x - Math.sin(plane.heading) * island.radius * 0.72,
    island.z - Math.cos(plane.heading) * island.radius * 0.72, 0);
  if (!centre && !nearEdge) return;
  const anchor = centre ?? nearEdge;
  if (anchor.forward > 24000) return;
  const rx = island.radius * anchor.scale * 0.58;
  if (rx < 7) return;
  const ry = Math.max(4, rx * 0.235);
  const cx = anchor.x;
  const cy = anchor.y;
  if (cx + rx < -80 || cx - rx > view.width + 80 || cy - ry > view.height + 160) return;

  // Foam collar and wet sand.
  islandBlobPath(ctx, cx, cy, rx * 1.07, ry * 1.16, island.seed + 1, 0.10);
  ctx.fillStyle = "rgba(240,250,255,0.55)";
  ctx.fill();
  islandBlobPath(ctx, cx, cy, rx, ry, island.seed, 0.13);
  const sand = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
  sand.addColorStop(0, "#f2d492");
  sand.addColorStop(0.55, "#e4ba76");
  sand.addColorStop(1, "#c99a5b");
  ctx.fillStyle = sand;
  ctx.fill();

  // Green interior with dawn-lit gradient.
  islandBlobPath(ctx, cx, cy - ry * 0.10, rx * 0.86, ry * 0.80, island.seed + 2, 0.16);
  const grass = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  grass.addColorStop(0, "#7fae56");
  grass.addColorStop(0.5, "#4e7f43");
  grass.addColorStop(1, "#2f5c3a");
  ctx.fillStyle = grass;
  ctx.fill();

  const random = seededRandom(island.seed * 31 + 7);

  if (island.kind === "mountain" || island.kind === "forest") {
    drawIslandHills(ctx, cx, cy, rx, ry, island, random);
  }
  if (island.kind === "mountain") drawMountainRiver(ctx, cx, cy, rx, ry, random);
  if (rx > 55) drawIslandTrees(ctx, cx, cy, rx, ry, island, random);
  if (island.kind === "town" && rx > 60) drawHarbourTown(ctx, cx, cy, rx, ry, random);
  if (island.kind === "lighthouse" && rx > 45) drawLighthouse(ctx, cx, cy, rx, ry, timeSeconds);
  if (island.kind === "palm" && rx > 70) drawPalmGrove(ctx, cx, cy, rx, ry, random);
  if (island.kind === "runway") drawAirfieldBuildings(ctx, view, plane, timeSeconds);
}

function drawIslandHills(ctx, cx, cy, rx, ry, island, random) {
  const hills = island.kind === "mountain" ? 3 : 4;
  for (let i = 0; i < hills; i++) {
    const hx = cx + (random() - 0.5) * rx * 1.05;
    const baseY = cy - ry * 0.12 + (random() - 0.5) * ry * 0.5;
    const hillW = rx * (island.kind === "mountain" ? 0.62 : 0.42) * (0.7 + random() * 0.6);
    const hillH = ry * (island.kind === "mountain" ? 2.5 : 1.25) * (0.7 + random() * 0.55);
    const peakX = hx + (random() - 0.5) * hillW * 0.24;

    // Shadow flank, then sunlit flank.
    ctx.fillStyle = island.kind === "mountain" ? "#4a5a78" : "#38603e";
    ctx.beginPath();
    ctx.moveTo(hx - hillW / 2, baseY);
    ctx.lineTo(peakX, baseY - hillH);
    ctx.lineTo(hx + hillW / 2, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = island.kind === "mountain" ? "#7d8fb0" : "#5d8a4c";
    ctx.beginPath();
    ctx.moveTo(peakX, baseY - hillH);
    ctx.lineTo(hx + hillW / 2, baseY);
    ctx.lineTo(peakX + hillW * 0.06, baseY);
    ctx.closePath();
    ctx.fill();

    if (island.kind === "mountain" && hillH > 26) {
      const capH = hillH * 0.34;
      const capW = hillW * 0.17;
      ctx.fillStyle = "#f6f2ff";
      ctx.beginPath();
      ctx.moveTo(peakX - capW, baseY - hillH + capH);
      ctx.lineTo(peakX, baseY - hillH);
      ctx.lineTo(peakX + capW, baseY - hillH + capH);
      ctx.lineTo(peakX + capW * 0.35, baseY - hillH + capH * 0.72);
      ctx.lineTo(peakX - capW * 0.2, baseY - hillH + capH * 0.9);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawMountainRiver(ctx, cx, cy, rx, ry, random) {
  ctx.strokeStyle = "rgba(150,220,255,0.85)";
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.4, rx * 0.016);
  const startX = cx + (random() - 0.5) * rx * 0.4;
  ctx.beginPath();
  ctx.moveTo(startX, cy - ry * 1.15);
  ctx.bezierCurveTo(
    startX + rx * 0.22, cy - ry * 0.6,
    startX - rx * 0.18, cy - ry * 0.1,
    startX + rx * 0.30, cy + ry * 0.78);
  ctx.stroke();
}

function drawIslandTrees(ctx, cx, cy, rx, ry, island, random) {
  const count = Math.min(64, Math.floor(rx * 0.42));
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const dist = Math.sqrt(random()) * 0.78;
    const tx = cx + Math.cos(angle) * rx * dist;
    const ty = cy - ry * 0.10 + Math.sin(angle) * ry * dist * 0.8;
    const size = Math.max(1.8, rx * 0.019 * (0.6 + random()));
    ctx.fillStyle = random() > 0.5 ? "#26513a" : "#3c7048";
    ctx.beginPath();
    ctx.moveTo(tx, ty - size * 1.7);
    ctx.lineTo(tx - size * 0.62, ty);
    ctx.lineTo(tx + size * 0.62, ty);
    ctx.closePath();
    ctx.fill();
  }
  void island;
}

function drawHarbourTown(ctx, cx, cy, rx, ry, random) {
  const houses = Math.min(46, Math.floor(rx * 0.34));
  for (let i = 0; i < houses; i++) {
    const hx = cx + (random() - 0.5) * rx * 1.25;
    const hy = cy + ry * 0.28 + (random() - 0.5) * ry * 0.55;
    const w = Math.max(3, rx * 0.035 * (0.7 + random() * 0.8));
    const h = w * (0.75 + random() * 0.9);
    ctx.fillStyle = ["#e8dcc8", "#d9c2a8", "#cbb7d9", "#e6c9b8"][Math.floor(random() * 4)];
    ctx.fillRect(hx - w / 2, hy - h, w, h);
    ctx.fillStyle = "#8a4b3d";
    ctx.beginPath();
    ctx.moveTo(hx - w * 0.62, hy - h);
    ctx.lineTo(hx, hy - h - w * 0.5);
    ctx.lineTo(hx + w * 0.62, hy - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,205,110,0.95)";
    ctx.fillRect(hx - w * 0.16, hy - h * 0.55, Math.max(1.4, w * 0.3), Math.max(1.4, h * 0.3));
  }
  // Harbour pier with moored boats.
  ctx.strokeStyle = "rgba(90,64,44,0.9)";
  ctx.lineWidth = Math.max(2, rx * 0.014);
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.2, cy + ry * 0.72);
  ctx.lineTo(cx - rx * 0.05, cy + ry * 1.28);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const bx = cx - rx * 0.16 + i * rx * 0.09;
    const by = cy + ry * (1.02 + (i % 2) * 0.16);
    ctx.fillStyle = i % 2 ? "#f2ede2" : "#c95f4a";
    ctx.beginPath();
    ctx.moveTo(bx - rx * 0.035, by);
    ctx.lineTo(bx + rx * 0.035, by);
    ctx.lineTo(bx + rx * 0.02, by + ry * 0.09);
    ctx.lineTo(bx - rx * 0.02, by + ry * 0.09);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLighthouse(ctx, cx, cy, rx, ry, timeSeconds) {
  const baseX = cx + rx * 0.52;
  const baseY = cy + ry * 0.30;
  const towerH = Math.max(22, ry * 1.55);
  const towerW = Math.max(7, rx * 0.055);

  const beamAngle = Math.sin(timeSeconds * 0.55) * 0.5 - 0.25;
  const beam = ctx.createLinearGradient(baseX, baseY - towerH, baseX + Math.cos(beamAngle) * rx * 1.7, baseY - towerH + Math.sin(beamAngle) * rx * 0.5);
  beam.addColorStop(0, "rgba(255,240,180,0.5)");
  beam.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY - towerH);
  ctx.lineTo(baseX + Math.cos(beamAngle - 0.07) * rx * 1.7, baseY - towerH + Math.sin(beamAngle - 0.07) * rx * 0.55);
  ctx.lineTo(baseX + Math.cos(beamAngle + 0.07) * rx * 1.7, baseY - towerH + Math.sin(beamAngle + 0.07) * rx * 0.55);
  ctx.closePath();
  ctx.fill();

  for (let band = 0; band < 5; band++) {
    ctx.fillStyle = band % 2 ? "#f4efe4" : "#c94f43";
    const y0 = baseY - (towerH / 5) * (band + 1);
    const inset = (band / 5) * towerW * 0.22;
    ctx.fillRect(baseX - towerW / 2 + inset, y0, towerW - inset * 2, towerH / 5 + 1);
  }
  ctx.fillStyle = "#2c3550";
  ctx.fillRect(baseX - towerW * 0.62, baseY - towerH - towerW * 0.55, towerW * 1.24, towerW * 0.6);
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(baseX, baseY - towerH - towerW * 0.25, towerW * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function drawPalmGrove(ctx, cx, cy, rx, ry, random) {
  const palms = Math.min(16, Math.floor(rx * 0.12));
  ctx.lineCap = "round";
  for (let i = 0; i < palms; i++) {
    const px = cx + (random() - 0.5) * rx * 1.45;
    const py = cy + ry * 0.45 + (random() - 0.5) * ry * 0.7;
    const h = Math.max(12, ry * 0.55 * (0.7 + random() * 0.7));
    const lean = (random() - 0.5) * h * 0.5;
    ctx.strokeStyle = "#7a5a3d";
    ctx.lineWidth = Math.max(1.6, h * 0.07);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + lean * 0.4, py - h * 0.6, px + lean, py - h);
    ctx.stroke();
    ctx.strokeStyle = "#3f7d46";
    ctx.lineWidth = Math.max(1.3, h * 0.05);
    for (let frond = 0; frond < 6; frond++) {
      const angle = (frond / 6) * Math.PI - Math.PI * 0.05;
      const fx = px + lean + Math.cos(angle) * h * 0.52;
      const fy = py - h - Math.sin(angle) * h * 0.26 + h * 0.12;
      ctx.beginPath();
      ctx.moveTo(px + lean, py - h);
      ctx.quadraticCurveTo(px + lean + Math.cos(angle) * h * 0.3, py - h - h * 0.22, fx, fy);
      ctx.stroke();
    }
  }
}

function drawAirfieldBuildings(ctx, view, plane, timeSeconds) {
  const towerBase = projectPoint(view, plane, RUNWAY.x + 260, RUNWAY.z + 420, 0);
  if (!towerBase || towerBase.forward > 9000) return;
  const s = towerBase.scale;
  const towerH = 34 * s;
  if (towerH < 6) return;
  const x = towerBase.x;
  const y = towerBase.y;
  ctx.fillStyle = "#e7dfd2";
  ctx.fillRect(x - 5 * s, y - towerH, 10 * s, towerH);
  ctx.fillStyle = "#33506e";
  ctx.fillRect(x - 9 * s, y - towerH - 9 * s, 18 * s, 10 * s);
  ctx.fillStyle = "rgba(160,225,255,0.9)";
  ctx.fillRect(x - 7 * s, y - towerH - 7 * s, 14 * s, 5 * s);
  if (Math.sin(timeSeconds * 2.4) > 0) {
    ctx.fillStyle = "#7dff9a";
    ctx.beginPath();
    ctx.arc(x, y - towerH - 13 * s, Math.max(1.6, 2.4 * s), 0, Math.PI * 2);
    ctx.fill();
  }
  // Hangar beside the tower.
  ctx.fillStyle = "#9db3c4";
  ctx.beginPath();
  ctx.moveTo(x + 16 * s, y);
  ctx.lineTo(x + 16 * s, y - 13 * s);
  ctx.quadraticCurveTo(x + 38 * s, y - 24 * s, x + 60 * s, y - 13 * s);
  ctx.lineTo(x + 60 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5d768c";
  ctx.fillRect(x + 24 * s, y - 12 * s, 28 * s, 12 * s);
}

// -------------------------------------------------------------- runway & rings

function runwayCorner(alongM, sideM) {
  const sinH = Math.sin(RUNWAY.heading);
  const cosH = Math.cos(RUNWAY.heading);
  return {
    x: RUNWAY.x + sinH * alongM + cosH * sideM,
    z: RUNWAY.z + cosH * alongM - sinH * sideM,
  };
}

function drawRunway(ctx, view, plane, timeSeconds, isFinalTarget) {
  const halfL = RUNWAY.lengthM / 2;
  const halfW = RUNWAY.widthM / 2;
  const corners = [
    runwayCorner(-halfL, -halfW), runwayCorner(-halfL, halfW),
    runwayCorner(halfL, halfW), runwayCorner(halfL, -halfW),
  ].map((c) => projectPoint(view, plane, c.x, c.z, RUNWAY.elevationM));
  if (corners.some((c) => !c)) return;
  const near = corners[0].forward;
  if (near > 16000) return;

  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath();
  const asphalt = ctx.createLinearGradient(corners[0].x, corners[0].y, corners[2].x, corners[2].y);
  asphalt.addColorStop(0, "#3c4356");
  asphalt.addColorStop(1, "#59637c");
  ctx.fillStyle = asphalt;
  ctx.fill();
  ctx.strokeStyle = "rgba(245,248,255,0.95)";
  ctx.lineWidth = Math.max(1.2, corners[0].scale * 1.6);
  ctx.stroke();

  // Threshold piano keys.
  ctx.fillStyle = "rgba(250,252,255,0.96)";
  for (let i = 0; i < 6; i++) {
    const side = -halfW + (i + 0.5) * (RUNWAY.widthM / 6);
    const a = runwayCorner(-halfL + 14, side - 3.4);
    const b = runwayCorner(-halfL + 62, side + 3.4);
    const pa = projectPoint(view, plane, a.x, a.z, RUNWAY.elevationM);
    const pb = projectPoint(view, plane, b.x, b.z, RUNWAY.elevationM);
    if (pa && pb) ctx.fillRect(Math.min(pa.x, pb.x), Math.min(pa.y, pb.y),
      Math.max(1.5, Math.abs(pb.x - pa.x)), Math.max(1.5, Math.abs(pb.y - pa.y)));
  }

  // Centreline dashes.
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (let along = -halfL + 110; along < halfL - 60; along += 92) {
    const a = runwayCorner(along, -1.7);
    const b = runwayCorner(along + 44, 1.7);
    const pa = projectPoint(view, plane, a.x, a.z, RUNWAY.elevationM);
    const pb = projectPoint(view, plane, b.x, b.z, RUNWAY.elevationM);
    if (!pa || !pb) continue;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.lineTo(pa.x, pb.y);
    ctx.closePath();
    ctx.fill();
  }

  // Edge lights and sequenced approach flashers.
  for (let along = -halfL; along <= halfL; along += 82) {
    for (const side of [-halfW - 5, halfW + 5]) {
      const c = runwayCorner(along, side);
      const p = projectPoint(view, plane, c.x, c.z, RUNWAY.elevationM + 1);
      if (!p) continue;
      ctx.fillStyle = along > halfL - 170 ? "#ffb84d" : "#fff3c4";
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.3, p.scale * 2.1), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 1; i <= 7; i++) {
    const c = runwayCorner(-halfL - i * 86, 0);
    const p = projectPoint(view, plane, c.x, c.z, 2);
    if (!p) continue;
    const flash = Math.floor(timeSeconds * 2.2 + i) % 7 === 0;
    ctx.fillStyle = flash ? "#ffffff" : "rgba(190,255,205,0.85)";
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.5, p.scale * (flash ? 4.2 : 2.4)), 0, Math.PI * 2);
    ctx.fill();
  }

  // PAPI glide-slope lights: two white, two red when on slope.
  for (let i = 0; i < 4; i++) {
    const c = runwayCorner(-halfL + 150, -halfW - 22 - i * 9);
    const p = projectPoint(view, plane, c.x, c.z, RUNWAY.elevationM + 2);
    if (!p) continue;
    ctx.fillStyle = i < 2 ? "#ffffff" : "#ff5148";
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 2.6), 0, Math.PI * 2);
    ctx.fill();
  }

  if (isFinalTarget && near < 7000) {
    const label = projectPoint(view, plane, RUNWAY.x, RUNWAY.z - halfL - 130, 60);
    if (label) {
      ctx.fillStyle = "rgba(10,18,38,0.66)";
      const text = "LAND HERE";
      ctx.font = "700 13px system-ui, sans-serif";
      const w = ctx.measureText(text).width + 18;
      roundRectPath(ctx, label.x - w / 2, label.y - 13, w, 24, 8);
      ctx.fill();
      ctx.fillStyle = "#a9ffc0";
      ctx.textAlign = "center";
      ctx.fillText(text, label.x, label.y + 4);
    }
  }
}

function drawCourseRings(ctx, view, plane, nextRingIndex, timeSeconds) {
  const order = RINGS.map((ring, index) => ({ ring, index, dist: distanceTo(plane, ring) }))
    .sort((a, b) => b.dist - a.dist);
  for (const { ring, index } of order) {
    const p = projectPoint(view, plane, ring.x, ring.z, ring.altitudeM);
    if (!p || p.forward > 15000) continue;
    const radiusPx = ring.radiusM * p.scale;
    if (radiusPx < 4) continue;
    const isNext = index === nextRingIndex;
    const isPassed = index < nextRingIndex;
    const pulse = isNext ? 1 + Math.sin(timeSeconds * 3.2) * 0.035 : 1;
    const r = radiusPx * pulse;

    if (isNext) {
      const halo = ctx.createRadialGradient(p.x, p.y, r * 0.55, p.x, p.y, r * 1.45);
      halo.addColorStop(0, "rgba(255,205,90,0)");
      halo.addColorStop(0.72, "rgba(255,205,90,0.30)");
      halo.addColorStop(1, "rgba(255,205,90,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.lineWidth = Math.max(2.2, r * 0.085);
    ctx.strokeStyle = isPassed ? "rgba(110,255,160,0.55)"
      : isNext ? "#ffcf5c" : "rgba(130,220,255,0.72)";
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = Math.max(1.2, r * 0.032);
    ctx.strokeStyle = isNext ? "#fff6da" : "rgba(255,255,255,0.65)";
    ctx.setLineDash([Math.max(4, r * 0.16), Math.max(3, r * 0.10)]);
    ctx.lineDashOffset = -timeSeconds * 26;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Marker lights around the hoop.
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + timeSeconds * (isNext ? 0.7 : 0.15);
      ctx.fillStyle = isNext ? "#ffe9a8" : "rgba(200,240,255,0.8)";
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(angle) * r, p.y + Math.sin(angle) * r,
        Math.max(1.4, r * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }

    if (r > 26) {
      ctx.font = `800 ${Math.min(30, Math.max(13, r * 0.30))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isPassed ? "rgba(160,255,190,0.9)" : "rgba(255,244,205,0.96)";
      ctx.fillText(isPassed ? "✓" : String(index + 1), p.x, p.y - r - 10);
    }
  }
}

export function roundRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ------------------------------------------------------------------ assembly

export function drawWorld(ctx, view, plane, mission, timeSeconds) {
  drawDawnSky(ctx, view, plane, timeSeconds);
  drawSea(ctx, view, plane, timeSeconds);

  const visibleIslands = ISLANDS
    .map((island) => ({ island, dist: distanceTo(plane, island) }))
    .sort((a, b) => b.dist - a.dist);
  for (const { island } of visibleIslands) drawIsland(ctx, view, plane, island, timeSeconds);

  drawRunway(ctx, view, plane, timeSeconds, mission.nextRingIndex >= RINGS.length);
  drawClouds(ctx, view, plane, timeSeconds);
  drawCourseRings(ctx, view, plane, mission.nextRingIndex, timeSeconds);
  drawBirdFlock(ctx, view, plane, timeSeconds);
}
