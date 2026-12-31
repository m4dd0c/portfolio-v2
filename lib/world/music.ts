/**
 * The background music: slow lo-fi with a flute, played note by note instead of from a file.
 * It goes round about every two and a quarter minutes, and small things change each time.
 */
const BEAT = 60 / 72, BAR = BEAT * 4;
/** Off-beats come late, which is most of what makes it sway. */
const SWING = 0.09;
/** What the piano holds in each bar, and the bass under it. All in D, so the flute fits over any of them. */
const CHORDS: [number[], number][] = [
  [[54, 57, 61, 64], 38], [[50, 54, 57, 61], 47], [[50, 54, 57, 59], 43], [[50, 55, 59, 64], 45],
  [[54, 57, 61, 64], 38], [[50, 54, 57, 61], 47], [[50, 55, 59, 66], 40], [[50, 55, 57, 62], 45],
];
/** Flute phrases: beat, note, length in beats. Five notes to the octave, as in half the folk songs anywhere. */
const PHRASES: [number, number, number][][] = [
  [[0.5, 74, 1], [1.5, 76, 0.5], [2, 78, 1.9]],
  [[1, 76, 0.5], [1.5, 74, 0.5], [2, 71, 1.9]],
  [[0, 69, 0.9], [1, 71, 0.5], [1.5, 74, 2.3]],
  [[2, 69, 0.5], [2.5, 71, 0.5], [3, 69, 1]],
];
/** Eight bars each: who is playing. */
const PARTS = [
  { bass: false, beat: false, flute: false }, { bass: true, beat: true, flute: false }, { bass: true, beat: true, flute: true },
  { bass: true, beat: true, flute: false }, { bass: true, beat: false, flute: true },
];
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);

export function createMusic(ctx: BaseAudioContext, out: AudioNode) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), hiss = noise.getChannelData(0);
  for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;

  // Everything goes through one dull old speaker, with a small room behind it.
  const speaker = ctx.createBiquadFilter(), room = ctx.createConvolver(), far = ctx.createGain();
  speaker.type = "lowpass";
  speaker.frequency.value = 2600;
  const tail = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.8), ctx.sampleRate);
  for (const side of [0, 1]) tail.getChannelData(side).forEach((_, i, data) => (data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3));
  room.buffer = tail;
  far.gain.value = 0.22;
  speaker.connect(out);
  speaker.connect(room).connect(far).connect(out);
  // A tape that doesn't run quite evenly
  const wobble = ctx.createOscillator(), depth = ctx.createGain();
  wobble.frequency.value = 0.37;
  depth.gain.value = 5;
  wobble.connect(depth);
  wobble.start();

  const swell = (at: number, attack: number, length: number, loud: number, hold = 0, left = 0.001) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + attack);
    if (hold) gain.gain.setValueAtTime(loud, at + hold);
    // Fades to what is `left`, then lets go.
    gain.gain.exponentialRampToValueAtTime(loud * left, at + length);
    gain.gain.linearRampToValueAtTime(0, at + length + 0.25);
    gain.connect(speaker);
    return gain;
  };
  const tone = (at: number, length: number, hz: number, to: AudioNode | AudioParam, type: OscillatorType = "sine") => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    depth.connect(osc.detune);
    osc.connect(to as AudioNode);
    osc.start(at);
    osc.stop(at + length + 0.27);
    osc.onended = () => depth.disconnect(osc.detune);
    return osc;
  };

  /** An electric piano: a pure note, bent by another one that dies away sooner. */
  const key = (at: number, note: number, length: number, loud: number) => {
    const hz = pitch(note), bite = ctx.createGain();
    bite.gain.setValueAtTime(hz * 1.1 * loud * 8, at);
    bite.gain.exponentialRampToValueAtTime(hz * 0.05, at + 0.7);
    const body = tone(at, length, hz, swell(at, 0.012, length, loud, 0, 0.2));
    bite.connect(body.frequency);
    tone(at, length, hz * 2, bite);
  };
  const bass = (at: number, note: number, length: number, loud: number) => {
    const gain = swell(at, 0.03, length, loud, length * 0.4, 0.1);
    tone(at, length, pitch(note), gain, "triangle");
  };
  const flute = (at: number, note: number, length: number, loud: number) => {
    const gain = swell(at, 0.09, length + 0.25, loud, length * 0.7), hz = pitch(note);
    const body = tone(at, length + 0.25, hz * 0.955, gain);
    body.frequency.exponentialRampToValueAtTime(hz, at + 0.08);
    // The shake comes in late, as it does on a held breath.
    const shake = ctx.createGain();
    shake.gain.setValueAtTime(0, at);
    shake.gain.linearRampToValueAtTime(length > 1 ? hz * 0.007 : 0, at + length * 0.8);
    shake.connect(body.frequency);
    tone(at, length + 0.25, 5.1, shake);
    puff(at, length * 0.8, "bandpass", hz * 2, loud * 0.12, 0.06);
  };
  const puff = (at: number, length: number, type: BiquadFilterType, hz: number, loud: number, attack = 0.002) => {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    source.connect(filter).connect(swell(at, attack, length, loud));
    source.start(at, Math.random() * 0.8);
    source.stop(at + length + 0.05);
  };
  const thud = (at: number, loud: number) => tone(at, 0.2, 92, swell(at, 0.004, 0.2, loud)).frequency.exponentialRampToValueAtTime(46, at + 0.11);

  let bar = 0, next = ctx.currentTime + 0.4;
  const play = (at: number) => {
    const part = PARTS[Math.floor(bar / 8) % PARTS.length], [chord, root] = CHORDS[bar % 8];
    const on = (beat: number) => at + beat * BEAT + (beat % 1 ? SWING * BEAT : 0) + Math.random() * 0.012;
    chord.forEach((note, i) => key(on(0) + i * 0.022, note, BEAT * 3.95, 0.07));
    if (Math.random() < 0.55) for (const note of chord.slice(2)) key(on(2.5), note, BEAT * 1.4, 0.04);
    if (part.bass) {
      bass(on(0), root, BEAT * 1.9, 0.17);
      if (bar % 2) bass(on(2.5), root, BEAT * 1.2, 0.11);
    }
    if (part.beat) {
      thud(on(0), 0.26);
      thud(on(2.5), 0.17);
      for (const beat of [1, 3]) puff(on(beat), 0.13, "bandpass", 1700, 0.07);
      for (const beat of [0.5, 1.5, 2, 3.5]) if (Math.random() < 0.85) puff(on(beat), 0.05, "highpass", 5200, 0.022);
    }
    if (part.flute && bar % 2 === 0) for (const [beat, note, length] of PHRASES[(bar / 2 + Math.floor(Math.random() * 2)) % PHRASES.length]) flute(on(beat), note, length * BEAT, 0.05);
    bar++;
  };
  return {
    /** Writes down everything up to a moment, a bar at a time. Call it often, a little ahead. */
    upTo(until: number) {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
      for (; next < until; next += BAR) play(next);
    },
  };
}
