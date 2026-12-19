// audio.js — procedural WebAudio for Dawn Courier.
// No audio files: the engine hum, ring chime and warning beeps are
// oscillators and filtered noise, started only after a user gesture.

export function createAudioEngine() {
  let context = null;
  let engineOscillator = null;
  let engineGain = null;
  let windSource = null;
  let windGain = null;

  function ensureContext() {
    if (context) {
      if (context.state === "suspended") context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();

    engineOscillator = context.createOscillator();
    engineOscillator.type = "sawtooth";
    engineOscillator.frequency.value = 72;
    const engineFilter = context.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    engineGain = context.createGain();
    engineGain.gain.value = 0.0;
    engineOscillator.connect(engineFilter).connect(engineGain).connect(context.destination);
    engineOscillator.start();

    const noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < samples.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      samples[i] = last * 3.2;
    }
    windSource = context.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;
    const windFilter = context.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 700;
    windGain = context.createGain();
    windGain.gain.value = 0.0;
    windSource.connect(windFilter).connect(windGain).connect(context.destination);
    windSource.start();
    return true;
  }

  function updateEngineSound(throttle, speedKnots, running) {
    if (!context) return;
    const now = context.currentTime;
    const rpm = 58 + throttle * 96 + speedKnots * 0.08;
    engineOscillator.frequency.setTargetAtTime(rpm, now, 0.12);
    engineGain.gain.setTargetAtTime(running ? 0.028 + throttle * 0.05 : 0.0, now, 0.2);
    windGain.gain.setTargetAtTime(running ? Math.min(0.05, speedKnots / 4200) : 0.0, now, 0.3);
  }

  function playTone(frequency, startOffset, duration, volume, type = "sine") {
    if (!context) return;
    const start = context.currentTime + startOffset;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(context.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  return {
    unlock: ensureContext,
    updateEngineSound,
    playRingChime(ringIndex) {
      const base = 660 + ringIndex * 55;
      playTone(base, 0, 0.35, 0.12);
      playTone(base * 1.5, 0.09, 0.45, 0.1);
    },
    playStallWarning() { playTone(1180, 0, 0.16, 0.05, "square"); },
    playLandingFanfare() {
      [523, 659, 784, 1047].forEach((note, i) => playTone(note, i * 0.14, 0.55, 0.11, "triangle"));
    },
    playCrashThud() { playTone(64, 0, 0.7, 0.22, "sine"); playTone(41, 0.05, 0.9, 0.18, "triangle"); },
  };
}
