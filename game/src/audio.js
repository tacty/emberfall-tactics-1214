// Tiny WebAudio synth — no audio files, everything is oscillators.
// Sounds are created lazily on the first user gesture so the browser's
// autoplay policy is never tripped; muting is one flag.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.09, { type: 'triangle', gain: 0.07 }),
  step:   () => tone(190, 0.07, { type: 'triangle', gain: 0.05, slide: -60 }),
  swing:  () => tone(880, 0.16, { type: 'sawtooth', gain: 0.045, slide: -620 }),
  hit:    () => { tone(140, 0.18, { type: 'square', gain: 0.1, slide: -70 });
                  tone(90, 0.24, { gain: 0.13, slide: -40 }); },
  arrow:  () => tone(1250, 0.2, { type: 'sawtooth', gain: 0.035, slide: -700 }),
  spell:  () => { tone(520, 0.3, { type: 'sawtooth', gain: 0.05, slide: 480 });
                  tone(1040, 0.34, { gain: 0.06, slide: 300, delay: 0.05 }); },
  heal:   () => { tone(523, 0.22, { type: 'triangle', gain: 0.09 });
                  tone(784, 0.3, { type: 'triangle', gain: 0.09, delay: 0.11 }); },
  death:  () => tone(320, 0.55, { type: 'triangle', gain: 0.11, slide: -240 }),
  turn:   () => { tone(392, 0.16, { type: 'triangle', gain: 0.09 });
                  tone(587, 0.24, { type: 'triangle', gain: 0.09, delay: 0.13 }); },
  foeTurn:() => { tone(330, 0.18, { type: 'triangle', gain: 0.09 });
                  tone(247, 0.28, { type: 'triangle', gain: 0.09, delay: 0.14 }); },
  victory:() => [523, 659, 784, 1047].forEach((f, i) =>
                  tone(f, 0.42, { type: 'triangle', gain: 0.11, delay: i * 0.16 })),
  defeat: () => [392, 330, 262, 196].forEach((f, i) =>
                  tone(f, 0.5, { type: 'triangle', gain: 0.1, delay: i * 0.2 })),
  toggleMute: () => { muted = !muted; return muted; },
};
