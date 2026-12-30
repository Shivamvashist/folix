import { getPitch } from './tuning';

/** How long a string rings, in seconds. */
const RING = 2.4;
/** How much of the sound is left after each pass along the string. Higher strings lose it faster by themselves. */
const KEEP = 0.9965;

/**
 * The sound of a plucked string, worked out instead of recorded (Karplus and Strong, 1983): a short
 * burst of noise goes round and round, and every time it passes, neighbours are averaged.
 */
export function makePluck(
  pitch: number,
  rate: number,
  random: () => number = Math.random,
): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(Math.floor(rate * RING));
  const loop = Math.max(2, Math.round(rate / pitch));
  let before = 0;
  for (let at = 0; at < loop; at++) {
    // Noise with the sharpest edge taken off: a finger, not a pick.
    before = before * 0.55 + (random() * 2 - 1) * 0.45;
    samples[at] = before;
  }
  for (let at = loop; at < samples.length; at++) {
    const [one, next] = [samples[at - loop] ?? 0, samples[at - loop + 1] ?? 0];
    samples[at] = (one + next) * 0.5 * KEEP;
  }
  // No click where it ends.
  const fade = Math.floor(rate * 0.25);
  for (let at = 0; at < fade; at++) {
    const index = samples.length - 1 - at;
    samples[index] = (samples[index] ?? 0) * (at / fade);
  }
  return samples;
}

/** Plays strings. Makes nothing until the visitor asks for sound, which browsers insist on too. */
export class Sound {
  private context: AudioContext | null = null;
  private out: AudioNode | null = null;
  private readonly plucks = new Map<number, AudioBuffer>();

  /** Must be called from a press. False where there is no sound to be had. */
  start(): boolean {
    try {
      if (!this.context) {
        const context = new AudioContext();
        const volume = context.createGain();
        volume.gain.value = 0.42;
        const limit = context.createDynamicsCompressor();
        volume.connect(limit).connect(context.destination);
        this.context = context;
        this.out = volume;
      }
      void this.context.resume();
      return true;
    } catch {
      return false;
    }
  }

  /** `place` is from 0 on the left to 1 on the right, `force` from 0 to 1. */
  pluck(index: number, place: number, force: number) {
    const { context, out } = this;
    if (!context || !out || context.state === 'closed') return;
    let buffer = this.plucks.get(index);
    if (!buffer) {
      const samples = makePluck(getPitch(index), context.sampleRate);
      buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      this.plucks.set(index, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    const loud = context.createGain();
    loud.gain.value = 0.25 + force * 0.75;
    const side = context.createStereoPanner();
    side.pan.value = (place - 0.5) * 1.2;
    source.connect(loud).connect(side).connect(out);
    source.start();
  }

  stop() {
    void this.context?.suspend();
  }

  dispose() {
    void this.context?.close();
    this.context = null;
    this.plucks.clear();
  }
}
