// hud.js — flight instruments and overlays for Dawn Courier.
// Altitude / speed tapes, compass, minimap, cockpit gauges, mission
// panel, target cue, warnings, and the title / pause / debrief screens.

import { ISLANDS, RINGS, RUNWAY, roundRectPath, wrapAngle } from "./world.js";

const PANEL_FILL = "rgba(9,16,34,0.72)";
const PANEL_EDGE = "rgba(255,205,130,0.45)";
const INK = "#f4ecd8";
const AMBER = "#ffcf5c";
const CYAN = "#8fe3ff";

export function drawHud(ctx, view, plane, mission, timeSeconds, options = {}) {
  drawMissionPanel(ctx, view, mission);
  drawCompassTape(ctx, view, plane);
  drawMinimap(ctx, view, plane, mission);
  drawAltitudeTape(ctx, view, plane);
  drawSpeedTape(ctx, view, plane);
  if (!options.hideTargetCue) drawTargetCue(ctx, view, plane, mission, timeSeconds);
  drawFlightPathMarker(ctx, view, plane);
  drawCockpitPanel(ctx, view, plane, timeSeconds);
  drawControlsHint(ctx, view);
  drawWarnings(ctx, view, plane, mission, timeSeconds);
}

function panel(ctx, x, y, width, height, radius = 12) {
  roundRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = PANEL_FILL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawMissionPanel(ctx, view, mission) {
  const x = 16, y = 14, w = 308, h = 92;
  panel(ctx, x, y, w, h);
  label(ctx, "DAWN COURIER", x + 16, y + 27, 19, AMBER);
  label(ctx, "ARCHIPELAGO RUN", x + 16, y + 46, 11, CYAN, "left", 600);
  label(ctx, `SCORE ${mission.score}`, x + w - 16, y + 28, 17, INK, "right", 800);

  const ringText = mission.nextRingIndex < RINGS.length
    ? `RING ${mission.nextRingIndex + 1} OF ${RINGS.length}`
    : "FINAL — LAND!";
  label(ctx, ringText, x + 16, y + 70, 13, INK);

  // Ring progress pips.
  for (let i = 0; i < RINGS.length; i++) {
    const px = x + w - 118 + i * 24;
    ctx.beginPath();
    ctx.arc(px, y + 65, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < mission.nextRingIndex ? "#54e08a"
      : i === mission.nextRingIndex ? AMBER : "rgba(160,190,220,0.35)";
    ctx.fill();
    label(ctx, String(i + 1), px, y + 69, 10, "#14203c", "center", 800);
  }
  void view;
}

function drawCompassTape(ctx, view, plane) {
  const w = 380, h = 46;
  const x = view.cx - w / 2, y = 14;
  panel(ctx, x, y, w, h, 10);
  const headingDeg = ((plane.heading * 180) / Math.PI % 360 + 360) % 360;
  const pxPerDeg = w / 110;

  ctx.save();
  roundRectPath(ctx, x + 4, y + 4, w - 8, h - 8, 8);
  ctx.clip();
  for (let deg = -60; deg <= 60; deg += 5) {
    const value = Math.round((headingDeg + deg) / 5) * 5;
    const offset = wrapDegrees(value - headingDeg);
    const tx = view.cx + offset * pxPerDeg;
    const normalised = ((value % 360) + 360) % 360;
    const major = normalised % 30 === 0;
    ctx.strokeStyle = major ? INK : "rgba(220,230,245,0.55)";
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(tx, y + h - 8);
    ctx.lineTo(tx, y + h - (major ? 20 : 14));
    ctx.stroke();
    if (major) {
      const names = { 0: "N", 90: "E", 180: "S", 270: "W" };
      label(ctx, names[normalised] ?? String(normalised / 10).padStart(2, "0"),
        tx, y + 20, 13, names[normalised] ? AMBER : INK, "center", 800);
    }
  }
  ctx.restore();

  // Lubber line and digital heading.
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(view.cx - 7, y + 2);
  ctx.lineTo(view.cx + 7, y + 2);
  ctx.lineTo(view.cx, y + 12);
  ctx.closePath();
  ctx.fill();
  panel(ctx, view.cx - 52, y + h + 5, 104, 24, 8);
  label(ctx, `HDG ${String(Math.round(headingDeg)).padStart(3, "0")}°`,
    view.cx, y + h + 21, 14, INK, "center", 800);
}

function wrapDegrees(degrees) {
  let d = degrees;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

function drawMinimap(ctx, view, plane, mission) {
  const w = 184, h = 158;
  const x = view.width - w - 16, y = 14;
  panel(ctx, x, y, w, h);
  label(ctx, "ARCHIPELAGO", x + 12, y + 20, 11, CYAN, "left", 700);
  label(ctx, "NORTH", x + w - 12, y + 20, 10, AMBER, "right", 800);

  const mapX = (worldX) => x + 14 + ((worldX + 4600) / 9200) * (w - 28);
  const mapY = (worldZ) => y + h - 14 - ((worldZ + 3400) / 17800) * (h - 48);

  ctx.save();
  roundRectPath(ctx, x + 6, y + 26, w - 12, h - 34, 8);
  ctx.clip();
  ctx.fillStyle = "rgba(24,70,110,0.85)";
  ctx.fillRect(x + 6, y + 26, w - 12, h - 34);
  for (const island of ISLANDS) {
    ctx.fillStyle = island.kind === "runway" ? "#7fae56" : "#4e7f5c";
    ctx.beginPath();
    ctx.ellipse(mapX(island.x), mapY(island.z),
      Math.max(2.6, island.radius / 9200 * (w - 28) * 0.55),
      Math.max(2.1, island.radius / 17800 * (h - 48) * 0.55), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Runway strip.
  ctx.strokeStyle = "#f4ecd8";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(mapX(RUNWAY.x - Math.sin(RUNWAY.heading) * 490), mapY(RUNWAY.z - Math.cos(RUNWAY.heading) * 490));
  ctx.lineTo(mapX(RUNWAY.x + Math.sin(RUNWAY.heading) * 490), mapY(RUNWAY.z + Math.cos(RUNWAY.heading) * 490));
  ctx.stroke();
  // Rings.
  RINGS.forEach((ring, i) => {
    ctx.strokeStyle = i < mission.nextRingIndex ? "#54e08a"
      : i === mission.nextRingIndex ? AMBER : CYAN;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(mapX(ring.x), mapY(ring.z), i === mission.nextRingIndex ? 6 : 4.4, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Own-ship arrow.
  const px = mapX(plane.x), py = mapY(plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.heading);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#14203c";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 3.4);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTape(ctx, x, y, w, h, title, value, unit, step, format) {
  panel(ctx, x, y, w, h);
  label(ctx, title, x + w / 2, y + 20, 11, CYAN, "center", 700);
  const centreY = y + h / 2 + 8;
  const pxPerUnit = (h - 78) / (step * 6);
  ctx.save();
  roundRectPath(ctx, x + 3, y + 26, w - 6, h - 34, 8);
  ctx.clip();
  const firstTick = Math.floor((value - step * 3.4) / step) * step;
  for (let tick = firstTick; tick <= value + step * 3.4; tick += step) {
    const ty = centreY - (tick - value) * pxPerUnit;
    ctx.strokeStyle = "rgba(230,238,250,0.75)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + w - 16, ty);
    ctx.lineTo(x + w - 6, ty);
    ctx.stroke();
    label(ctx, format(tick), x + 8, ty + 4, 11, INK, "left", 600);
  }
  ctx.restore();
  // Digital readout box.
  roundRectPath(ctx, x + 5, centreY - 15, w - 10, 30, 7);
  ctx.fillStyle = "#0d2c46";
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  label(ctx, `${format(value)}`, x + w / 2, centreY + 1, 16, "#ffffff", "center", 800);
  label(ctx, unit, x + w / 2, centreY + 12, 8, CYAN, "center", 700);
}

function drawAltitudeTape(ctx, view, plane) {
  const altitudeFt = Math.max(0, plane.altitudeM * 3.28084);
  drawTape(ctx, 16, view.height * 0.30, 82, 252, "ALT", altitudeFt, "FEET", 200,
    (v) => (v < 0 ? "" : String(Math.round(v))));
}

function drawSpeedTape(ctx, view, plane) {
  drawTape(ctx, view.width - 98, view.height * 0.30, 82, 252, "SPD", plane.speedKnots, "KNOTS", 20,
    (v) => (v < 0 ? "" : String(Math.round(v))));
}

function drawTargetCue(ctx, view, plane, mission, timeSeconds) {
  const relative = wrapAngle(mission.targetBearing - plane.heading);
  const distKm = mission.targetDistanceM / 1000;
  const distText = distKm >= 1 ? `${distKm.toFixed(1)} km` : `${Math.round(mission.targetDistanceM)} m`;

  // Direction arrow orbiting the reticle.
  const orbit = 74;
  const ax = view.cx + Math.sin(relative) * orbit;
  const ay = view.height * 0.40 - Math.cos(relative) * orbit * 0.62;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(relative);
  ctx.fillStyle = mission.nextRingIndex >= RINGS.length ? "#7dff9a" : AMBER;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 9);
  ctx.lineTo(0, 4);
  ctx.lineTo(-9, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const text = `${mission.targetLabel}  ${distText}`;
  ctx.font = "800 14px system-ui, sans-serif";
  const w = ctx.measureText(text).width + 26;
  const bob = Math.sin(timeSeconds * 2.4) * 2;
  panel(ctx, view.cx - w / 2, view.height * 0.205 + bob, w, 28, 14);
  label(ctx, text, view.cx, view.height * 0.205 + 19 + bob, 14, INK, "center", 800);
}

function drawFlightPathMarker(ctx, view, plane) {
  const x = view.cx + plane.roll * 46;
  const y = view.height * 0.40 - plane.pitch * 90;
  ctx.strokeStyle = "rgba(140,255,190,0.95)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 30, y); ctx.lineTo(x - 15, y);
  ctx.moveTo(x + 15, y); ctx.lineTo(x + 30, y);
  ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 15);
  ctx.stroke();
  ctx.fillStyle = "rgba(140,255,190,0.95)";
  ctx.beginPath();
  ctx.arc(x, y, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCockpitPanel(ctx, view, plane, timeSeconds) {
  const w = Math.min(760, view.width - 300);
  const x = view.cx - w / 2;
  const y = view.height - 112;
  const h = 98;
  const panelGrad = ctx.createLinearGradient(0, y, 0, y + h);
  panelGrad.addColorStop(0, "rgba(26,34,58,0.92)");
  panelGrad.addColorStop(1, "rgba(10,15,30,0.96)");
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = panelGrad;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Warm instrument backlight strip.
  ctx.fillStyle = "rgba(255,180,90,0.16)";
  roundRectPath(ctx, x + 10, y + 8, w - 20, 5, 3);
  ctx.fill();

  const gaugeY = y + 50;
  drawAttitudeIndicator(ctx, x + 66, gaugeY, 32, plane);
  label(ctx, "ATTITUDE", x + 66, y + h - 8, 9, CYAN, "center", 700);

  drawRoundGauge(ctx, x + 150, gaugeY, 29, "RPM", plane.throttle, "×1000",
    (0.6 + plane.throttle * 2.1).toFixed(1));
  drawRoundGauge(ctx, x + 228, gaugeY, 29, "V/S", clamp01(0.5 + plane.verticalSpeedMps / 36),
    "FT/MIN", String(Math.round(plane.verticalSpeedMps * 196.85 / 50) * 50));
  drawRoundGauge(ctx, x + 306, gaugeY, 29, "FUEL", plane.fuel, "TANK",
    `${Math.round(plane.fuel * 100)}%`);
  label(ctx, "RPM", x + 150, y + h - 8, 9, CYAN, "center", 700);
  label(ctx, "VERT SPEED", x + 228, y + h - 8, 9, CYAN, "center", 700);
  label(ctx, "FUEL", x + 306, y + h - 8, 9, CYAN, "center", 700);

  drawThrottleLever(ctx, x + 408, y, h, plane.throttle);
  drawGearAndFlapLights(ctx, x + 572, y, plane, timeSeconds);
  drawEngineReadout(ctx, x + w - 112, y, plane);
}

function drawAttitudeIndicator(ctx, cx, cy, radius, plane) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll);
  const pitchOffset = plane.pitch * radius * 1.5;
  ctx.fillStyle = "#3d7ab5";
  ctx.fillRect(-radius * 1.6, -radius * 1.6 + pitchOffset, radius * 3.2, radius * 1.6);
  ctx.fillStyle = "#8a5f3d";
  ctx.fillRect(-radius * 1.6, pitchOffset, radius * 3.2, radius * 1.6);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-radius * 1.6, pitchOffset);
  ctx.lineTo(radius * 1.6, pitchOffset);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1.2;
  for (const step of [-0.45, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(-radius * 0.42, pitchOffset + step * radius);
    ctx.lineTo(radius * 0.42, pitchOffset + step * radius);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "#c8cfda";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  // Fixed miniature aircraft.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.62, cy);
  ctx.lineTo(cx - radius * 0.18, cy);
  ctx.lineTo(cx, cy + 5);
  ctx.lineTo(cx + radius * 0.18, cy);
  ctx.lineTo(cx + radius * 0.62, cy);
  ctx.stroke();
}

function drawRoundGauge(ctx, cx, cy, radius, title, fraction, unit, readout) {
  ctx.fillStyle = "#101a30";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c8cfda";
  ctx.lineWidth = 2.2;
  ctx.stroke();
  const start = Math.PI * 0.78;
  const sweep = Math.PI * 1.44;
  for (let i = 0; i <= 10; i++) {
    const angle = start + (i / 10) * sweep;
    const inner = radius - (i % 5 === 0 ? 8 : 5);
    ctx.strokeStyle = i > 8 ? "#ff7a5c" : "rgba(235,242,252,0.85)";
    ctx.lineWidth = i % 5 === 0 ? 2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * (radius - 2.5), cy + Math.sin(angle) * (radius - 2.5));
    ctx.stroke();
  }
  const needleAngle = start + clamp01(fraction) * sweep;
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleAngle) * (radius - 9), cy + Math.sin(needleAngle) * (radius - 9));
  ctx.stroke();
  ctx.fillStyle = "#e8edf5";
  ctx.beginPath();
  ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, readout, cx, cy + radius - 9, 11, INK, "center", 800);
  void title;
  void unit;
}

function drawThrottleLever(ctx, x, panelY, panelH, throttle) {
  label(ctx, "THROTTLE", x + 34, panelY + 24, 10, CYAN, "center", 800);
  const trackY = panelY + 38;
  const trackW = 150;
  roundRectPath(ctx, x - 34, trackY, trackW, 14, 7);
  ctx.fillStyle = "#0d1626";
  ctx.fill();
  ctx.strokeStyle = "rgba(200,215,235,0.5)";
  ctx.stroke();
  const fillW = trackW * clamp01(throttle);
  if (fillW > 4) {
    const grad = ctx.createLinearGradient(x - 34, 0, x - 34 + trackW, 0);
    grad.addColorStop(0, "#54e08a");
    grad.addColorStop(0.7, AMBER);
    grad.addColorStop(1, "#ff7a5c");
    roundRectPath(ctx, x - 34, trackY, fillW, 14, 7);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  label(ctx, `${Math.round(throttle * 100)}%`, x + 34, trackY + 34, 15, INK, "center", 800);
  label(ctx, "SHIFT +    CTRL -", x + 34, panelY + panelH - 8, 9, "rgba(220,232,248,0.75)", "center", 600);
}

function drawGearAndFlapLights(ctx, x, panelY, plane, timeSeconds) {
  const gearDown = plane.altitudeM < 170;
  label(ctx, "GEAR", x, panelY + 24, 10, CYAN, "center", 800);
  for (let i = 0; i < 3; i++) {
    const lx = x - 22 + i * 22;
    ctx.fillStyle = gearDown ? "#54e08a" : "rgba(120,140,165,0.4)";
    ctx.beginPath();
    ctx.arc(lx, panelY + 42, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(10,18,34,0.8)";
    ctx.stroke();
  }
  label(ctx, gearDown ? "DOWN" : "UP", x, panelY + 66, 11, gearDown ? "#7dff9a" : INK, "center", 800);
  if (Math.sin(timeSeconds * 2.2) > 0.4) {
    ctx.fillStyle = "#ff5148";
    ctx.beginPath();
    ctx.arc(x + 40, panelY + 20, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEngineReadout(ctx, x, panelY, plane) {
  label(ctx, "ENGINE", x + 44, panelY + 24, 10, CYAN, "center", 800);
  label(ctx, `${Math.round(plane.speedKnots)} KT`, x + 44, panelY + 46, 17, INK, "center", 800);
  label(ctx, `${Math.round(plane.altitudeM * 3.28084)} FT`, x + 44, panelY + 66, 13, AMBER, "center", 700);
}

function drawControlsHint(ctx, view) {
  const x = 16, y = view.height - 112;
  panel(ctx, x, y, 218, 98);
  label(ctx, "CONTROLS", x + 14, y + 24, 11, AMBER, "left", 800);
  label(ctx, "A / D or Left / Right — bank", x + 14, y + 46, 11.5, INK, "left", 600);
  label(ctx, "S / W or Down / Up — climb", x + 14, y + 65, 11.5, INK, "left", 600);
  label(ctx, "Mouse steer · P pause · R restart", x + 14, y + 84, 11.5, INK, "left", 600);
}

function drawWarnings(ctx, view, plane, mission, timeSeconds) {
  const warnings = [];
  if (plane.stalling) warnings.push({ text: "⚠ STALL — NOSE DOWN, ADD POWER", color: "#ff5148" });
  else if (plane.speedKnots < 68 && plane.altitudeM > 60) warnings.push({ text: "LOW SPEED", color: AMBER });
  if (plane.altitudeM < 55 && mission.nextRingIndex < RINGS.length) {
    warnings.push({ text: "TERRAIN — PULL UP", color: "#ff8a5c" });
  }
  warnings.forEach((warning, i) => {
    if (Math.sin(timeSeconds * 6) < -0.55 && i === 0) return;
    ctx.font = "800 16px system-ui, sans-serif";
    const w = ctx.measureText(warning.text).width + 34;
    const y = 96 + i * 38;
    roundRectPath(ctx, view.cx - w / 2, y, w, 30, 9);
    ctx.fillStyle = "rgba(60,12,10,0.78)";
    ctx.fill();
    ctx.strokeStyle = warning.color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    label(ctx, warning.text, view.cx, y + 20, 16, "#ffe9e2", "center", 800);
  });

  if (mission.message && timeSeconds < mission.messageUntil) {
    ctx.font = "800 21px system-ui, sans-serif";
    const w = ctx.measureText(mission.message).width + 44;
    const y = view.height * 0.24;
    panel(ctx, view.cx - w / 2, y, w, 40, 12);
    label(ctx, mission.message, view.cx, y + 27, 21, AMBER, "center", 800);
  }
}

// ------------------------------------------------------------------ overlays

function dimScreen(ctx, view, alpha) {
  ctx.fillStyle = `rgba(8,12,28,${alpha})`;
  ctx.fillRect(0, 0, view.width, view.height);
}

export function drawTitleOverlay(ctx, view, timeSeconds) {
  dimScreen(ctx, view, 0.30);
  const cx = view.cx;
  label(ctx, "DAWN COURIER", cx, view.height * 0.20, 72, "#fff3d6", "center", 900);
  label(ctx, "A R C H I P E L A G O   R U N", cx, view.height * 0.20 + 40, 20, AMBER, "center", 700);
  label(ctx, "Thread the five dawn rings over the islands, then land on the runway.",
    cx, view.height * 0.20 + 76, 17, INK, "center", 600);

  const w = 600, h = 104;
  const x = cx - w / 2, y = view.height * 0.545;
  panel(ctx, x, y, w, h, 16);
  label(ctx, "HOW TO FLY", cx, y + 28, 14, AMBER, "center", 800);
  label(ctx, "A / D bank and turn      S / W climb and dive", cx, y + 55, 15, INK, "center", 600);
  label(ctx, "Shift / Ctrl throttle      Mouse steer      P pause      R restart", cx, y + 81, 15, INK, "center", 600);
  if (Math.sin(timeSeconds * 2.6) > -0.35) {
    label(ctx, "PRESS SPACE OR CLICK TO TAKE OFF", cx, y + h + 42, 19, "#7dff9a", "center", 800);
  }
}

export function drawPauseOverlay(ctx, view) {
  dimScreen(ctx, view, 0.45);
  label(ctx, "PAUSED", view.cx, view.height * 0.42, 54, "#fff3d6", "center", 900);
  label(ctx, "Press P to resume · R to restart the run", view.cx, view.height * 0.42 + 42, 17, INK, "center", 600);
}

export function drawEndOverlay(ctx, view, mission, timeSeconds) {
  dimScreen(ctx, view, 0.42);
  const won = mission.outcome === "landed";
  label(ctx, won ? "DELIVERY COMPLETE" : "RUN OVER", view.cx, view.height * 0.30, 56,
    won ? "#a9ffc0" : "#ffb0a0", "center", 900);
  label(ctx, mission.outcomeText, view.cx, view.height * 0.30 + 44, 18, INK, "center", 600);

  const w = 420, h = 150;
  const x = view.cx - w / 2, y = view.height * 0.42;
  panel(ctx, x, y, w, h, 16);
  const rows = [
    ["Rings threaded", `${mission.nextRingIndex} / ${RINGS.length}`],
    ["Flight time", formatFlightTime(mission.elapsedSeconds)],
    ["Landing bonus", won ? String(mission.landingBonus) : "—"],
    ["FINAL SCORE", String(mission.score)],
  ];
  rows.forEach(([name, value], i) => {
    const ry = y + 38 + i * 32;
    const last = i === rows.length - 1;
    label(ctx, name, x + 28, ry, last ? 17 : 15, last ? AMBER : INK, "left", last ? 800 : 600);
    label(ctx, value, x + w - 28, ry, last ? 20 : 15, last ? AMBER : INK, "right", 800);
  });
  if (Math.sin(timeSeconds * 2.6) > -0.35) {
    label(ctx, "PRESS R OR SPACE TO FLY AGAIN", view.cx, y + h + 44, 18, "#7dff9a", "center", 800);
  }
}

function formatFlightTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}
