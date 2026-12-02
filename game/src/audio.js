// Ember Canyon GP — audio.js: every sound is synthesised live with WebAudio.
// No audio files, no network: an engine hum whose pitch follows speed, a
// skid noise, a boost whoosh and a little finish jingle. Created lazily on
// the first user gesture so browsers never block it.
export function createAudio() {
  return {
    context: null,
    master: null,
    engineOsc: null,
    engineGain: null,
    muted: false,
    skidNode: null,
    skidGain: null,
  };
}

export function ensureAudio(audio) {
  if (audio.context) {
    if (audio.context.state === 'suspended') void audio.context.resume();
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const master = context.createGain();
  master.gain.value = audio.muted ? 0 : 0.5;
  master.connect(context.destination);
  // Engine: two detuned sawtooth oscillators through a low-pass filter.
  const engineOsc = context.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 55;
  const engineOsc2 = context.createOscillator();
  engineOsc2.type = 'square';
  engineOsc2.frequency.value = 28;
  const engineFilter = context.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 420;
  const engineGain = context.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter);
  engineOsc2.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(master);
  engineOsc.start();
  engineOsc2.start();
  // Skid: looped filtered noise, silent until a drift.
  const noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const skidNode = context.createBufferSource();
  skidNode.buffer = noiseBuffer;
  skidNode.loop = true;
  const skidFilter = context.createBiquadFilter();
  skidFilter.type = 'bandpass';
  skidFilter.frequency.value = 900;
  const skidGain = context.createGain();
  skidGain.gain.value = 0;
  skidNode.connect(skidFilter);
  skidFilter.connect(skidGain);
  skidGain.connect(master);
  skidNode.start();
  audio.context = context;
  audio.master = master;
  audio.engineOsc = engineOsc;
  audio.engineOsc2 = engineOsc2;
  audio.engineGain = engineGain;
  audio.skidNode = skidNode;
  audio.skidGain = skidGain;
}

export function updateEngineSound(audio, speed, drifting, racing) {
  if (!audio.context || !audio.engineOsc) return;
  const t = audio.context.currentTime;
  const ratio = Math.min(1, Math.abs(speed) / 430);
  const targetGain = racing ? 0.05 + ratio * 0.09 : 0;
  audio.engineGain.gain.setTargetAtTime(targetGain, t, 0.08);
  audio.engineOsc.frequency.setTargetAtTime(55 + ratio * 165, t, 0.08);
  audio.engineOsc2.frequency.setTargetAtTime(28 + ratio * 82, t, 0.08);
  audio.skidGain.gain.setTargetAtTime(drifting && racing ? 0.12 : 0, t, 0.05);
}

export function playBlip(audio, frequency, duration, type, volume) {
  if (!audio.context || audio.muted) return;
  const context = audio.context;
  const osc = context.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume || 0.2, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start();
  osc.stop(context.currentTime + duration);
}

export function playCountdownBeep(audio, isGo) {
  playBlip(audio, isGo ? 880 : 440, isGo ? 0.5 : 0.18, 'square', 0.22);
}

export function playBoostWhoosh(audio) {
  playBlip(audio, 220, 0.35, 'sawtooth', 0.14);
}

export function playOilThud(audio) {
  playBlip(audio, 90, 0.3, 'triangle', 0.3);
}

export function playFinishJingle(audio) {
  if (!audio.context || audio.muted) return;
  [523, 659, 784, 1047].forEach((freq, i) => {
    window.setTimeout(() => playBlip(audio, freq, 0.35, 'triangle', 0.22), i * 140);
  });
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master && audio.context) {
    audio.master.gain.setTargetAtTime(muted ? 0 : 0.5, audio.context.currentTime, 0.05);
  }
}
