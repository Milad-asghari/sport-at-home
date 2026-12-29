// Lightweight Web Audio API cues — zero external audio files required.

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  freq: number,
  durationMs: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
  delaySec = 0,
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export function playTick(enabled: boolean) {
  if (!enabled) return;
  playTone(920, 42, 0.055, 'triangle');
}

export function playMetronomeBeat(enabled: boolean, accent = false) {
  if (!enabled) return;
  playTone(accent ? 880 : 620, 48, accent ? 0.08 : 0.045, 'triangle');
}

export function playPhaseStart(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 110, 0.09, 'sine', 0);
  playTone(783.99, 180, 0.09, 'sine', 0.09);
}

export function playRestCue(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 140, 0.075, 'sine', 0);
  playTone(329.63, 200, 0.07, 'sine', 0.11);
}

export function playCompleteChime(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 160, 0.08, 'sine', 0);
  playTone(659.25, 160, 0.08, 'sine', 0.11);
  playTone(783.99, 280, 0.09, 'sine', 0.22);
}
