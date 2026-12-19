// input.js — keyboard and mouse steering for Dawn Courier.
// The game reads a plain state object each frame; this module owns the
// DOM listeners and translates keys / pointer position into intent.

export function createInputState() {
  return {
    pitchUp: false, pitchDown: false,
    rollLeft: false, rollRight: false,
    throttleUp: false, throttleDown: false,
    mouseSteerX: 0, mouseSteerY: 0, mouseActive: false,
    pausePressed: false, restartPressed: false, anyKeyPressed: false,
  };
}

const KEY_BINDINGS = {
  ArrowUp: "pitchDown", KeyW: "pitchDown",       // push nose down (stick forward)
  ArrowDown: "pitchUp", KeyS: "pitchUp",         // pull nose up (stick back)
  ArrowLeft: "rollLeft", KeyA: "rollLeft",
  ArrowRight: "rollRight", KeyD: "rollRight",
  ShiftLeft: "throttleUp", ShiftRight: "throttleUp", Equal: "throttleUp",
  ControlLeft: "throttleDown", ControlRight: "throttleDown", Minus: "throttleDown",
};

export function attachInputListeners(input, canvas, onFirstInteraction) {
  let interacted = false;
  const noteInteraction = () => {
    if (!interacted) { interacted = true; onFirstInteraction(); }
  };

  window.addEventListener("keydown", (event) => {
    const field = KEY_BINDINGS[event.code];
    if (field) { input[field] = true; event.preventDefault(); }
    if (event.code === "KeyP" || event.code === "Escape") input.pausePressed = true;
    if (event.code === "KeyR") input.restartPressed = true;
    if (event.code === "Space" || event.code === "Enter") input.anyKeyPressed = true;
    noteInteraction();
  });

  window.addEventListener("keyup", (event) => {
    const field = KEY_BINDINGS[event.code];
    if (field) { input[field] = false; event.preventDefault(); }
  });

  window.addEventListener("blur", () => {
    for (const field of Object.values(KEY_BINDINGS)) input[field] = false;
    input.mouseActive = false;
  });

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseSteerX = clampToUnit(nx * 1.35);
    input.mouseSteerY = clampToUnit(ny * 1.35);
    input.mouseActive = true;
    noteInteraction();
  });

  canvas.addEventListener("pointerleave", () => { input.mouseActive = false; });
  canvas.addEventListener("pointerdown", () => { input.anyKeyPressed = true; noteInteraction(); });
}

export function consumeOneShotKeys(input) {
  const shots = {
    pause: input.pausePressed,
    restart: input.restartPressed,
    confirm: input.anyKeyPressed,
  };
  input.pausePressed = false;
  input.restartPressed = false;
  input.anyKeyPressed = false;
  return shots;
}

function clampToUnit(value) {
  return Math.max(-1, Math.min(1, value));
}
