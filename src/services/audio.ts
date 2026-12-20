// Offline Web Audio API chime & tempo coach synthesizer (zero external audio files needed)

let audioCtx: AudioContext | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, durationSec: number, volume = 0.14, type: OscillatorType = 'sine'): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec + 0.02);
  } catch {
    // Audio playback safely ignored
  }
}

export function triggerHaptic(pattern: number | number[] = 18): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported devices
  }
}

export function playTempoBeat(phase: 'down' | 'hold' | 'up', stepIndex: number): void {
  if (phase === 'down') {
    playTone(390 - stepIndex * 22, 0.12, 0.11, 'sine');
    triggerHaptic(12);
  } else if (phase === 'hold') {
    playTone(310, 0.16, 0.12, 'triangle');
    triggerHaptic(16);
  } else {
    playTone(660, 0.22, 0.16, 'triangle');
    setTimeout(() => playTone(880, 0.16, 0.12, 'sine'), 75);
    triggerHaptic([20, 25, 20]);
  }
}

export function playRestCompleteChime(): void {
  playTone(587.33, 0.18, 0.16, 'triangle');
  setTimeout(() => playTone(783.99, 0.22, 0.16, 'triangle'), 160);
  setTimeout(() => playTone(1046.5, 0.36, 0.18, 'sine'), 340);
  triggerHaptic([40, 40, 60]);
}

export function playSoftTick(): void {
  playTone(520, 0.05, 0.06, 'sine');
}
