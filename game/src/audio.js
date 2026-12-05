// Sound with no assets: a few oscillator bleeps through WebAudio, started on
// the first user gesture so the browser never blocks them. Silence is fine
// when audio is unavailable — every call is guarded.

let audioCtx = null;

/** Create the audio context on first use (after a user gesture). */
export function ensureAudio() {
  if (audioCtx) return;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  } catch {
    audioCtx = null;
  }
}

function blip(freq, seconds, type, gain) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + seconds);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + seconds);
  } catch {
    // Audio is decoration; a failure never breaks the game.
  }
}

/** A soft ping when a scan pulse fires. */
export function playScan() {
  blip(880, 0.25, 'sine', 0.05);
}

/** A warm two-note chime when a survey completes. */
export function playSurvey() {
  blip(523, 0.18, 'triangle', 0.07);
  setTimeout(() => blip(784, 0.3, 'triangle', 0.07), 110);
}

/** A low thud when the hull takes a hit. */
export function playHit() {
  blip(110, 0.3, 'sawtooth', 0.09);
}

/** A short coin-like tick when a trade goes through. */
export function playTrade() {
  blip(1046, 0.12, 'sine', 0.05);
}

/** A rising arpeggio for a beacon reveal. */
export function playReveal() {
  blip(659, 0.15, 'sine', 0.06);
  setTimeout(() => blip(880, 0.15, 'sine', 0.06), 100);
  setTimeout(() => blip(1318, 0.3, 'sine', 0.06), 200);
}
