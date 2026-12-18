export type PieceSfx = "coin" | "cyanGhost" | "pinkGhost" | "cartridge" | "star";

// Original short chiptune voices. Leave enough headroom for rapid taps.
type Tone = readonly [start: number, length: number, from: number, to: number, wave: OscillatorType, level: number];
const voices: Record<PieceSfx, readonly Tone[]> = {
  coin: [[0, .08, 784, 784, "square", .56], [.065, .22, 1319, 1319, "square", .62], [.068, .24, 1976, 1976, "sine", .22]],
  cyanGhost: [[0, .25, 490, 246, "sine", .75], [.055, .27, 735, 369, "triangle", .28]],
  pinkGhost: [[0, .14, 370, 740, "sine", .72], [.1, .19, 830, 440, "sine", .55], [.115, .19, 1245, 660, "triangle", .18]],
  cartridge: [[0, .08, 175, 95, "triangle", .88], [.09, .065, 392, 392, "square", .46], [.16, .17, 587, 587, "triangle", .66]],
  star: [[0, .11, 659, 659, "triangle", .72], [.05, .14, 988, 988, "triangle", .63], [.105, .19, 1319, 1319, "triangle", .51], [.15, .2, 1976, 1976, "sine", .25]],
};

export function playPieceSfx(context: AudioContext, kind: PieceSfx, siteVolume: number) {
  const volume = Math.min(.095, Math.max(0, siteVolume * .23));
  if (!volume) return;

  const now = context.currentTime;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 3000;
  filter.connect(context.destination);

  let remaining = voices[kind].length;
  for (const [delay, length, from, to, wave, level] of voices[kind]) {
    const start = now + delay;
    const end = start + length;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, start);
    if (from !== to) oscillator.frequency.exponentialRampToValueAtTime(to, end);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.linearRampToValueAtTime(volume * level, start + (wave === "sine" ? .03 : .009));
    envelope.gain.exponentialRampToValueAtTime(.0001, end);
    oscillator.connect(envelope).connect(filter);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      if (--remaining === 0) filter.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(end + .008);
  }
}

// The shelf ghosts each sing one note of a small ascending arcade arpeggio.
// Warm, rounded sine notes with a gentle attack and release.
export function playGhostHopSfx(context: AudioContext, index: number, siteVolume: number) {
  const notes = [349.23, 440, 523.25, 587.33, 698.46];
  const frequency = notes[index];
  const volume = Math.min(.018, Math.max(0, siteVolume * .035));
  if (!frequency || !volume || context.state !== "running") return;
  // The CSS hop starts its upward movement at 6% of its 2.9s cycle.
  const now = context.currentTime + .174;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, now);
  envelope.gain.setValueAtTime(.0001, now);
  envelope.gain.linearRampToValueAtTime(volume, now + .045);
  envelope.gain.exponentialRampToValueAtTime(.0001, now + .26);
  oscillator.connect(envelope).connect(context.destination);
  oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  oscillator.start(now);
  oscillator.stop(now + .27);
}
