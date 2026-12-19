// plane.js — the courier aircraft, drawn from a chase camera behind and
// slightly above it: wings, fuselage, canopy, tail, propeller blur,
// navigation lights and landing gear, banked with the flight model.

export function drawCourierPlane(ctx, view, plane, timeSeconds, options = {}) {
  const gearDown = options.gearDown ?? plane.altitudeM < 170;
  const cx = view.cx + plane.roll * view.width * 0.028;
  const cy = view.height * 0.695 + plane.pitch * view.height * 0.05
    + Math.sin(timeSeconds * 2.1) * 2.2;
  const unit = (Math.min(view.width, view.height) / 720) * 0.80; // design unit at 720p
  const wingSpan = 470 * unit;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.82);

  drawPropellerBlur(ctx, unit, timeSeconds, plane.throttle);
  drawMainWing(ctx, wingSpan, unit);
  drawFuselage(ctx, unit);
  drawCanopyGlass(ctx, unit, timeSeconds);
  drawTailAssembly(ctx, unit);
  if (gearDown) drawLandingGear(ctx, unit);
  drawNavigationLights(ctx, wingSpan, unit, timeSeconds);
  drawExhaustGlow(ctx, unit, plane.throttle, timeSeconds);

  ctx.restore();
}

function drawPropellerBlur(ctx, unit, timeSeconds, throttle) {
  // The spinning prop peeks out around the cowling as a translucent disc.
  const radius = 118 * unit;
  const disc = ctx.createRadialGradient(0, -118 * unit, radius * 0.2, 0, -118 * unit, radius);
  disc.addColorStop(0, "rgba(30,34,52,0.05)");
  disc.addColorStop(0.82, "rgba(30,34,52,0.10)");
  disc.addColorStop(0.97, `rgba(240,230,210,${0.16 + throttle * 0.16})`);
  disc.addColorStop(1, "rgba(240,230,210,0)");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(0, -118 * unit, radius, radius * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(24,28,46,0.34)";
  ctx.lineWidth = 7 * unit;
  ctx.lineCap = "round";
  const spin = timeSeconds * (14 + throttle * 46);
  for (let blade = 0; blade < 3; blade++) {
    const angle = spin + (blade * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 26 * unit, -118 * unit + Math.sin(angle) * 26 * unit);
    ctx.lineTo(Math.cos(angle) * 112 * unit, -118 * unit + Math.sin(angle) * 106 * unit);
    ctx.stroke();
  }
}

function drawMainWing(ctx, wingSpan, unit) {
  const half = wingSpan / 2;
  const rootY = -34 * unit;
  const tipY = -6 * unit;

  // Wing shadow side (underside) first, slightly lower.
  ctx.fillStyle = "#8c3b34";
  wingShapePath(ctx, half, rootY + 13 * unit, tipY + 13 * unit, unit);
  ctx.fill();

  // Sunlit top surface with a cream-to-coral courier livery.
  const wingPaint = ctx.createLinearGradient(-half, 0, half, 0);
  wingPaint.addColorStop(0, "#d95f4b");
  wingPaint.addColorStop(0.28, "#f2e3c2");
  wingPaint.addColorStop(0.5, "#f7ecd2");
  wingPaint.addColorStop(0.72, "#f2e3c2");
  wingPaint.addColorStop(1, "#d95f4b");
  ctx.fillStyle = wingPaint;
  wingShapePath(ctx, half, rootY, tipY, unit);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,44,36,0.55)";
  ctx.lineWidth = 1.6 * unit;
  ctx.stroke();

  // Coral tip bands and aileron hinge lines.
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#c94f43";
    ctx.beginPath();
    ctx.moveTo(side * half * 0.80, rootY + 16 * unit);
    ctx.lineTo(side * half * 0.985, tipY + 2 * unit);
    ctx.lineTo(side * half * 0.985, tipY + 17 * unit);
    ctx.lineTo(side * half * 0.80, rootY + 34 * unit);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(120,70,50,0.5)";
    ctx.lineWidth = 1.4 * unit;
    ctx.beginPath();
    ctx.moveTo(side * half * 0.34, rootY + 30 * unit);
    ctx.lineTo(side * half * 0.78, tipY + 24 * unit);
    ctx.stroke();

    // Roundel-style courier sun badge on each wing.
    const badgeX = side * half * 0.56;
    const badgeY = rootY + 22 * unit;
    ctx.fillStyle = "#2e5f86";
    ctx.beginPath();
    ctx.ellipse(badgeX, badgeY, 21 * unit, 10.5 * unit, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffcf5c";
    ctx.beginPath();
    ctx.ellipse(badgeX, badgeY, 11 * unit, 5.5 * unit, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function wingShapePath(ctx, half, rootY, tipY, unit) {
  ctx.beginPath();
  ctx.moveTo(-half, tipY);
  ctx.quadraticCurveTo(-half * 0.55, rootY - 6 * unit, -52 * unit, rootY - 4 * unit);
  ctx.lineTo(52 * unit, rootY - 4 * unit);
  ctx.quadraticCurveTo(half * 0.55, rootY - 6 * unit, half, tipY);
  ctx.lineTo(half * 0.985, tipY + 17 * unit);
  ctx.quadraticCurveTo(half * 0.5, rootY + 40 * unit, 54 * unit, rootY + 42 * unit);
  ctx.lineTo(-54 * unit, rootY + 42 * unit);
  ctx.quadraticCurveTo(-half * 0.5, rootY + 40 * unit, -half * 0.985, tipY + 17 * unit);
  ctx.closePath();
}

function drawFuselage(ctx, unit) {
  // Tapered body from engine cowling (top) to tail (bottom of frame).
  const body = ctx.createLinearGradient(-58 * unit, 0, 58 * unit, 0);
  body.addColorStop(0, "#b84a3e");
  body.addColorStop(0.30, "#f0dfbc");
  body.addColorStop(0.52, "#fbf3dc");
  body.addColorStop(0.74, "#e8d3ac");
  body.addColorStop(1, "#a83f35");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -172 * unit);
  ctx.bezierCurveTo(46 * unit, -168 * unit, 60 * unit, -128 * unit, 56 * unit, -84 * unit);
  ctx.bezierCurveTo(52 * unit, -30 * unit, 40 * unit, 44 * unit, 26 * unit, 104 * unit);
  ctx.bezierCurveTo(18 * unit, 140 * unit, 8 * unit, 158 * unit, 0, 162 * unit);
  ctx.bezierCurveTo(-8 * unit, 158 * unit, -18 * unit, 140 * unit, -26 * unit, 104 * unit);
  ctx.bezierCurveTo(-40 * unit, 44 * unit, -52 * unit, -30 * unit, -56 * unit, -84 * unit);
  ctx.bezierCurveTo(-60 * unit, -128 * unit, -46 * unit, -168 * unit, 0, -172 * unit);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(96,48,38,0.6)";
  ctx.lineWidth = 1.8 * unit;
  ctx.stroke();

  // Engine cowling ring and cooling slots.
  ctx.fillStyle = "#c94f43";
  ctx.beginPath();
  ctx.ellipse(0, -150 * unit, 47 * unit, 30 * unit, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8c332b";
  ctx.beginPath();
  ctx.ellipse(0, -154 * unit, 34 * unit, 20 * unit, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f7ecd2";
  ctx.beginPath();
  ctx.arc(0, -158 * unit, 11 * unit, 0, Math.PI * 2);
  ctx.fill();

  // Coral cheatline along the spine.
  ctx.strokeStyle = "rgba(201,79,67,0.85)";
  ctx.lineWidth = 5 * unit;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -118 * unit);
  ctx.quadraticCurveTo(3 * unit, -20 * unit, 0, 128 * unit);
  ctx.stroke();
}

function drawCanopyGlass(ctx, unit, timeSeconds) {
  const glass = ctx.createLinearGradient(-30 * unit, -120 * unit, 34 * unit, -30 * unit);
  glass.addColorStop(0, "#9fd8ef");
  glass.addColorStop(0.45, "#2e6d96");
  glass.addColorStop(0.72, "#173d5c");
  glass.addColorStop(1, "#7fc4e4");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -126 * unit);
  ctx.bezierCurveTo(30 * unit, -122 * unit, 38 * unit, -92 * unit, 34 * unit, -58 * unit);
  ctx.bezierCurveTo(30 * unit, -28 * unit, 16 * unit, -12 * unit, 0, -10 * unit);
  ctx.bezierCurveTo(-16 * unit, -12 * unit, -30 * unit, -28 * unit, -34 * unit, -58 * unit);
  ctx.bezierCurveTo(-38 * unit, -92 * unit, -30 * unit, -122 * unit, 0, -126 * unit);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(20,44,66,0.85)";
  ctx.lineWidth = 2.4 * unit;
  ctx.stroke();

  // Dawn reflection streak that shimmers with the engine.
  ctx.strokeStyle = `rgba(255,226,170,${0.55 + Math.sin(timeSeconds * 3) * 0.12})`;
  ctx.lineWidth = 5 * unit;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-16 * unit, -112 * unit);
  ctx.quadraticCurveTo(-22 * unit, -74 * unit, -12 * unit, -38 * unit);
  ctx.stroke();

  // Canopy frame bars.
  ctx.strokeStyle = "rgba(24,36,54,0.9)";
  ctx.lineWidth = 3 * unit;
  ctx.beginPath();
  ctx.moveTo(-33 * unit, -72 * unit);
  ctx.quadraticCurveTo(0, -62 * unit, 33 * unit, -72 * unit);
  ctx.stroke();
}

function drawTailAssembly(ctx, unit) {
  // Horizontal stabiliser.
  const tailPaint = ctx.createLinearGradient(-120 * unit, 0, 120 * unit, 0);
  tailPaint.addColorStop(0, "#c94f43");
  tailPaint.addColorStop(0.5, "#f2e3c2");
  tailPaint.addColorStop(1, "#c94f43");
  ctx.fillStyle = tailPaint;
  ctx.beginPath();
  ctx.moveTo(-124 * unit, 118 * unit);
  ctx.quadraticCurveTo(-60 * unit, 102 * unit, -18 * unit, 104 * unit);
  ctx.lineTo(18 * unit, 104 * unit);
  ctx.quadraticCurveTo(60 * unit, 102 * unit, 124 * unit, 118 * unit);
  ctx.lineTo(118 * unit, 136 * unit);
  ctx.quadraticCurveTo(50 * unit, 128 * unit, 0, 130 * unit);
  ctx.quadraticCurveTo(-50 * unit, 128 * unit, -118 * unit, 136 * unit);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(96,48,38,0.55)";
  ctx.lineWidth = 1.5 * unit;
  ctx.stroke();

  // Vertical fin rising toward the camera with a sun badge.
  const finPaint = ctx.createLinearGradient(0, 30 * unit, 0, 150 * unit);
  finPaint.addColorStop(0, "#e06a52");
  finPaint.addColorStop(1, "#a83f35");
  ctx.fillStyle = finPaint;
  ctx.beginPath();
  ctx.moveTo(0, 34 * unit);
  ctx.quadraticCurveTo(16 * unit, 78 * unit, 15 * unit, 128 * unit);
  ctx.quadraticCurveTo(8 * unit, 148 * unit, 0, 150 * unit);
  ctx.quadraticCurveTo(-8 * unit, 148 * unit, -15 * unit, 128 * unit);
  ctx.quadraticCurveTo(-16 * unit, 78 * unit, 0, 34 * unit);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,40,34,0.65)";
  ctx.stroke();

  ctx.fillStyle = "#ffcf5c";
  ctx.beginPath();
  ctx.arc(0, 96 * unit, 13 * unit, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2e5f86";
  ctx.beginPath();
  ctx.arc(0, 96 * unit, 6.5 * unit, 0, Math.PI * 2);
  ctx.fill();
}

function drawLandingGear(ctx, unit) {
  ctx.strokeStyle = "#3a4152";
  ctx.lineWidth = 6 * unit;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 38 * unit, 6 * unit);
    ctx.lineTo(side * 62 * unit, 52 * unit);
    ctx.stroke();
    ctx.fillStyle = "#22283a";
    ctx.beginPath();
    ctx.ellipse(side * 64 * unit, 62 * unit, 13 * unit, 17 * unit, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c8cfda";
    ctx.beginPath();
    ctx.ellipse(side * 64 * unit, 62 * unit, 5.5 * unit, 7.5 * unit, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(0, 128 * unit);
  ctx.lineTo(0, 154 * unit);
  ctx.stroke();
  ctx.fillStyle = "#22283a";
  ctx.beginPath();
  ctx.ellipse(0, 160 * unit, 8 * unit, 11 * unit, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawNavigationLights(ctx, wingSpan, unit, timeSeconds) {
  const half = wingSpan / 2;
  const strobe = (timeSeconds % 1.1) < 0.09;
  const lights = [
    { x: -half * 0.99, y: 2 * unit, color: "#ff4747", glow: "rgba(255,60,60,0.55)" },
    { x: half * 0.99, y: 2 * unit, color: "#39e07a", glow: "rgba(50,230,130,0.55)" },
    { x: 0, y: 158 * unit, color: "#ffffff", glow: "rgba(255,255,255,0.7)" },
  ];
  for (const light of lights) {
    const halo = ctx.createRadialGradient(light.x, light.y, 1, light.x, light.y, 26 * unit);
    halo.addColorStop(0, light.glow);
    halo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(light.x, light.y, 26 * unit, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light.color;
    ctx.beginPath();
    ctx.arc(light.x, light.y, (strobe ? 6.5 : 4.6) * unit, 0, Math.PI * 2);
    ctx.fill();
  }
  // Red anti-collision beacon on the fin.
  if (Math.sin(timeSeconds * 4.4) > 0.25) {
    ctx.fillStyle = "#ff5a4d";
    ctx.beginPath();
    ctx.arc(0, 40 * unit, 5 * unit, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawExhaustGlow(ctx, unit, throttle, timeSeconds) {
  if (throttle < 0.25) return;
  const flicker = 0.75 + Math.sin(timeSeconds * 31) * 0.25;
  for (const side of [-1, 1]) {
    const x = side * 44 * unit;
    const y = -104 * unit;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 30 * unit * flicker);
    glow.addColorStop(0, `rgba(255,196,110,${0.5 * throttle})`);
    glow.addColorStop(1, "rgba(255,140,70,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 30 * unit * flicker, 0, Math.PI * 2);
    ctx.fill();
  }
}
