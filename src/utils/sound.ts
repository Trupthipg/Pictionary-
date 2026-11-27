let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + delay;

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const soundFx = {
  roundStart(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.12, 'triangle', 0.08, 0);
    playTone(659.25, 0.16, 'triangle', 0.08, 0.09);
  },
  correctGuess(muted: boolean) {
    if (muted) return;
    playTone(587.33, 0.11, 'sine', 0.09, 0);
    playTone(783.99, 0.12, 'sine', 0.09, 0.08);
    playTone(1046.5, 0.22, 'sine', 0.1, 0.16);
  },
  tick(muted: boolean) {
    if (muted) return;
    playTone(440, 0.05, 'triangle', 0.04, 0);
  },
  roundEnd(muted: boolean) {
    if (muted) return;
    playTone(440, 0.14, 'triangle', 0.07, 0);
    playTone(349.23, 0.22, 'triangle', 0.07, 0.12);
  },
  gameOver(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.14, 'triangle', 0.09, 0);
    playTone(659.25, 0.14, 'triangle', 0.09, 0.11);
    playTone(783.99, 0.16, 'triangle', 0.09, 0.22);
    playTone(1046.5, 0.35, 'triangle', 0.1, 0.34);
  },
};
