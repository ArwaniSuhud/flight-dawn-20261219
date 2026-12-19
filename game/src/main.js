// main.js — Dawn Courier: Archipelago Run.
// A dawn delivery flight over a small archipelago: thread five glowing
// rings in order, then land on the island runway. Chase view, Canvas 2D,
// keyboard + mouse, procedural sound. No network, no assets, no build step.
//
// Screenshot poses (same render code, frozen flight model):
//   ?scene=title   title screen over the opening approach
//   ?scene=ring    final ring with the runway island beyond (cover)
//   ?scene=coast   low pass along the lighthouse coast
//   ?scene=landing short final, gear down, approach lights lit

import { RINGS, RUNWAY, drawWorld, bearingTo, distanceTo, wrapAngle } from "./world.js";
import { drawCourierPlane } from "./plane.js";
import { drawHud, drawTitleOverlay, drawPauseOverlay, drawEndOverlay } from "./hud.js";
import { createInputState, attachInputListeners, consumeOneShotKeys } from "./input.js";
import { createAudioEngine } from "./audio.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const input = createInputState();
const audio = createAudioEngine();

const KNOTS_TO_MPS = 0.514444;
const STALL_SPEED_KNOTS = 60;

function createPlaneState() {
  return {
    x: -950, z: -1450, altitudeM: 278,
    heading: 0.58, pitch: 0.02, roll: 0,
    speedKnots: 118, throttle: 0.68,
    verticalSpeedMps: 0, fuel: 0.86, stalling: false,
  };
}

function createMissionState() {
  return {
    nextRingIndex: 0, score: 0, elapsedSeconds: 0,
    targetLabel: "RING 1", targetDistanceM: 0, targetBearing: 0,
    message: "", messageUntil: -1,
    outcome: "", outcomeText: "", landingBonus: 0,
  };
}

let plane = createPlaneState();
let mission = createMissionState();
let gameState = "title"; // title | flying | paused | ended
let sceneFrozen = false;
let clockSeconds = 0;
let lastStallBeepAt = -10;

attachInputListeners(input, canvas, () => audio.unlock());

function applyScenePose(sceneName) {
  sceneFrozen = true;
  if (sceneName === "title") {
    gameState = "title";
    refreshTargetCue();
    return;
  }
  gameState = "flying";
  if (sceneName === "ring" || sceneName === "cover") {
    plane = { ...createPlaneState(), x: -575, z: 6880, altitudeM: 236,
      heading: 0.50, pitch: 0.03, roll: -0.14, speedKnots: 124, throttle: 0.72 };
    mission = { ...createMissionState(), nextRingIndex: 4, score: 3200, elapsedSeconds: 168 };
  } else if (sceneName === "coast") {
    plane = { ...createPlaneState(), x: -1850, z: 2550, altitudeM: 214,
      heading: 1.32, pitch: 0.01, roll: 0.20, speedKnots: 112, throttle: 0.62 };
    mission = { ...createMissionState(), nextRingIndex: 2, score: 1600, elapsedSeconds: 96 };
  } else if (sceneName === "landing") {
    const backM = RUNWAY.lengthM / 2 + 780;
    plane = { ...createPlaneState(),
      x: RUNWAY.x - Math.sin(RUNWAY.heading) * backM,
      z: RUNWAY.z - Math.cos(RUNWAY.heading) * backM,
      altitudeM: 76, heading: RUNWAY.heading, pitch: -0.055, roll: 0.02,
      speedKnots: 92, throttle: 0.38, verticalSpeedMps: -2.6 };
    mission = { ...createMissionState(), nextRingIndex: RINGS.length, score: 4000, elapsedSeconds: 236 };
  } else {
    sceneFrozen = false;
    gameState = "title";
  }
  refreshTargetCue();
}

function resetRun(startFlying) {
  plane = createPlaneState();
  mission = createMissionState();
  gameState = startFlying ? "flying" : "title";
  sceneFrozen = false;
  refreshTargetCue();
}

function currentTarget() {
  if (mission.nextRingIndex < RINGS.length) {
    const ring = RINGS[mission.nextRingIndex];
    return { x: ring.x, z: ring.z, altitudeM: ring.altitudeM, label: `RING ${mission.nextRingIndex + 1}` };
  }
  return {
    x: RUNWAY.x - Math.sin(RUNWAY.heading) * (RUNWAY.lengthM / 2),
    z: RUNWAY.z - Math.cos(RUNWAY.heading) * (RUNWAY.lengthM / 2),
    altitudeM: RUNWAY.elevationM,
    label: "RUNWAY",
  };
}

function refreshTargetCue() {
  const target = currentTarget();
  mission.targetLabel = target.label;
  mission.targetDistanceM = distanceTo(plane, target);
  mission.targetBearing = bearingTo(plane, target);
}

function showMessage(text, seconds = 2.6) {
  mission.message = text;
  mission.messageUntil = clockSeconds + seconds;
}

// ------------------------------------------------------------- flight model

function readSteeringIntent() {
  let rollIntent = 0;
  let pitchIntent = 0;
  if (input.rollLeft) rollIntent -= 1;
  if (input.rollRight) rollIntent += 1;
  if (input.pitchUp) pitchIntent += 1;
  if (input.pitchDown) pitchIntent -= 1;
  if (rollIntent === 0 && input.mouseActive) rollIntent = input.mouseSteerX;
  if (pitchIntent === 0 && input.mouseActive) pitchIntent = -input.mouseSteerY;
  return { rollIntent, pitchIntent };
}

function updateFlightModel(dt) {
  const { rollIntent, pitchIntent } = readSteeringIntent();

  if (input.throttleUp) plane.throttle += 0.42 * dt;
  if (input.throttleDown) plane.throttle -= 0.42 * dt;
  plane.throttle = clamp(plane.throttle, 0.04, 1);

  plane.stalling = plane.speedKnots < STALL_SPEED_KNOTS && plane.pitch > 0.05;
  const targetRoll = rollIntent * 0.88;
  const targetPitch = plane.stalling ? -0.24 : pitchIntent * 0.34;
  plane.roll += (targetRoll - plane.roll) * Math.min(1, dt * 3.4);
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 2.6);

  const targetSpeed = 50 + plane.throttle * 108 - plane.pitch * 62;
  plane.speedKnots += (targetSpeed - plane.speedKnots) * Math.min(1, dt * 0.42);
  plane.speedKnots = clamp(plane.speedKnots, 34, 178);

  const turnRate = Math.tan(clamp(plane.roll, -1, 1)) * 0.42
    * clamp(105 / Math.max(55, plane.speedKnots), 0.55, 1.5);
  plane.heading = wrapAngle(plane.heading + turnRate * dt);

  const speedMps = plane.speedKnots * KNOTS_TO_MPS;
  plane.verticalSpeedMps = Math.sin(plane.pitch) * speedMps - (plane.stalling ? 7.5 : 0);
  plane.altitudeM += plane.verticalSpeedMps * dt;
  plane.x += Math.sin(plane.heading) * speedMps * dt;
  plane.z += Math.cos(plane.heading) * speedMps * dt;
  plane.fuel = Math.max(0, plane.fuel - dt * 0.0009);

  mission.elapsedSeconds += dt;
  refreshTargetCue();
  checkRingPassage();
  checkGroundContact();

  if (plane.stalling && clockSeconds - lastStallBeepAt > 0.85) {
    lastStallBeepAt = clockSeconds;
    audio.playStallWarning();
  }
}

function checkRingPassage() {
  if (mission.nextRingIndex >= RINGS.length) return;
  const ring = RINGS[mission.nextRingIndex];
  const horizontalM = distanceTo(plane, ring);
  const verticalM = Math.abs(plane.altitudeM - ring.altitudeM);
  if (horizontalM < 88 && verticalM < 74) {
    const centring = Math.max(0, 1 - Math.hypot(horizontalM, verticalM) / 115);
    const points = 700 + Math.round(centring * 300);
    mission.score += points;
    audio.playRingChime(mission.nextRingIndex);
    mission.nextRingIndex += 1;
    if (mission.nextRingIndex >= RINGS.length) {
      showMessage(`ALL RINGS CLEAR  +${points} — LAND ON THE RUNWAY`, 3.6);
    } else {
      showMessage(`RING ${mission.nextRingIndex} CLEAR  +${points}`, 2.6);
    }
    refreshTargetCue();
  }
}

function runwayRelativePosition() {
  const dx = plane.x - RUNWAY.x;
  const dz = plane.z - RUNWAY.z;
  const sinH = Math.sin(RUNWAY.heading);
  const cosH = Math.cos(RUNWAY.heading);
  return {
    alongM: dx * sinH + dz * cosH,
    sideM: dx * cosH - dz * sinH,
    headingError: Math.abs(wrapAngle(plane.heading - RUNWAY.heading)),
  };
}

function checkGroundContact() {
  if (plane.altitudeM > RUNWAY.elevationM + 4) return;
  const rel = runwayRelativePosition();
  const overRunway = Math.abs(rel.alongM) <= RUNWAY.lengthM / 2
    && Math.abs(rel.sideM) <= RUNWAY.widthM / 2;
  plane.altitudeM = Math.max(plane.altitudeM, 2);

  if (overRunway && mission.nextRingIndex >= RINGS.length) {
    const gentle = plane.verticalSpeedMps > -6.5;
    const aligned = rel.headingError < 0.38;
    const slowEnough = plane.speedKnots < 128;
    if (gentle && aligned && slowEnough) {
      const centreBonus = Math.round(500 * (1 - Math.abs(rel.sideM) / (RUNWAY.widthM / 2)));
      const speedBonus = Math.round(400 * clamp((128 - plane.speedKnots) / 55, 0, 1));
      const timeBonus = Math.max(0, 900 - Math.round(mission.elapsedSeconds * 2));
      mission.landingBonus = 800 + centreBonus + speedBonus + timeBonus;
      mission.score += mission.landingBonus;
      endRun("landed", "The mail is ashore before the sun clears the ridge. Smooth work, courier.");
      audio.playLandingFanfare();
      return;
    }
    endRun("crashed", !aligned ? "You touched down across the strip and slewed into the grass."
      : !slowEnough ? "Too fast — you ran out of runway and into the palms."
      : "A heavy arrival. The gear folded on touchdown.");
    audio.playCrashThud();
    return;
  }

  if (overRunway) {
    endRun("crashed", "You landed with rings still to thread — the delivery is incomplete.");
  } else if (plane.altitudeM <= RUNWAY.elevationM + 1) {
    endRun("crashed", plane.altitudeM < 8
      ? "You ditched in the lagoon. The mailbags are soaked."
      : "You clipped the island and came down in the trees.");
    audio.playCrashThud();
  }
}

function endRun(outcome, outcomeText) {
  mission.outcome = outcome;
  mission.outcomeText = outcomeText;
  gameState = "ended";
  plane.pitch = 0;
  plane.roll *= 0.4;
}

// ------------------------------------------------------------------- render

function resizeCanvasToWindow() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  return ratio;
}

let pixelRatio = resizeCanvasToWindow();
window.addEventListener("resize", () => { pixelRatio = resizeCanvasToWindow(); });

function buildView() {
  const width = canvas.width / pixelRatio;
  const height = canvas.height / pixelRatio;
  return {
    width, height,
    cx: width / 2,
    horizonY: height * 0.42 - plane.pitch * height * 0.30,
    focal: width * 0.86,
    focalY: height * 1.16,
    sunScreenX: width / 2,
  };
}

function renderFrame() {
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  const view = buildView();

  // Tilt the whole world against the bank so the horizon rolls naturally.
  ctx.save();
  ctx.translate(view.cx, view.height * 0.46);
  ctx.rotate(-plane.roll * 0.30);
  ctx.scale(1.07, 1.07);
  ctx.translate(-view.cx, -view.height * 0.46);
  drawWorld(ctx, view, plane, mission, clockSeconds);
  drawCourierPlane(ctx, view, plane, clockSeconds);
  ctx.restore();

  if (gameState !== "title") drawHud(ctx, view, plane, mission, clockSeconds);
  if (gameState === "title") {
    drawHud(ctx, view, plane, mission, clockSeconds, { hideTargetCue: true });
    drawTitleOverlay(ctx, view, clockSeconds);
  } else if (gameState === "paused") {
    drawPauseOverlay(ctx, view);
  } else if (gameState === "ended") {
    drawEndOverlay(ctx, view, mission, clockSeconds);
  }
}

// --------------------------------------------------------------------- loop

let previousTimestamp = performance.now();

function gameLoop(timestamp) {
  const dt = Math.min(0.05, Math.max(0, (timestamp - previousTimestamp) / 1000));
  previousTimestamp = timestamp;
  clockSeconds += dt;

  const shots = consumeOneShotKeys(input);
  if (shots.restart && gameState !== "title") resetRun(true);
  else if (shots.confirm && gameState === "title") { audio.unlock(); resetRun(true); }
  else if (shots.confirm && gameState === "ended") resetRun(true);
  else if (shots.pause && gameState === "flying") gameState = "paused";
  else if (shots.pause && gameState === "paused") gameState = "flying";

  if (gameState === "flying" && !sceneFrozen) updateFlightModel(dt);
  audio.updateEngineSound(plane.throttle, plane.speedKnots,
    gameState === "flying" || gameState === "title");

  renderFrame();
  requestAnimationFrame(gameLoop);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const sceneParam = new URLSearchParams(window.location.search).get("scene");
if (sceneParam) applyScenePose(sceneParam);
else refreshTargetCue();
requestAnimationFrame(gameLoop);
