/** Background sounds worked out from noise, so there are no recordings to download or license. Every one loops without a seam. */
export const RATE = 32000;
export type Bed = [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];

const TAU = Math.PI * 2;
const white = () => Math.random() * 2 - 1;
/** Noise with less and less in it the higher it gets, like most of nature. */
function pink() {
  let a = 0, b = 0, c = 0;
  return () => {
    const w = white();
    a = 0.99765 * a + w * 0.099;
    b = 0.963 * b + w * 0.2965;
    c = 0.57 * c + w * 1.0527;
    return (a + b + c + w * 0.1848) * 0.22;
  };
}
/** Lets through what is below `hz`, falling off twice as fast as a single one would. */
function low() {
  let a = 0, b = 0;
  return (x: number, hz: number) => {
    const k = 1 - Math.exp((-TAU * hz) / RATE);
    a += (x - a) * k;
    return (b += (a - b) * k);
  };
}

/** Runs a little past the end and folds that back over the start. The two noises don't match, so they are blended by power. */
function loop(seconds: number, voice: (side: number) => (t: number) => number): Bed {
  const n = Math.round(seconds * RATE), over = Math.round(0.6 * RATE);
  return [0, 1].map((side) => {
    const out = new Float32Array(n), next = voice(side);
    // Filters need a moment to fill up.
    for (let i = -4000; i < 0; i++) next(seconds + i / RATE);
    for (let i = 0; i < n + over; i++) {
      const v = next((i / RATE) % seconds);
      if (i < n) out[i] = i < over ? v * Math.sin(((i / over) * Math.PI) / 2) : v;
      else out[i - n] += v * Math.cos((((i - n) / over) * Math.PI) / 2);
    }
    return out;
  }) as Bed;
}

/** Air caught under water: each bubble is a tiny note that slides up as it shrinks. */
function bubbles(bed: Bed, perSecond: number, from: number, to: number, shortest: number, longest: number, loud: number) {
  const n = bed[0].length;
  for (let i = 0; i < (n / RATE) * perSecond; i++) {
    const at = Math.floor(Math.random() * n), hz = from * (to / from) ** Math.random(), fade = shortest + (longest - shortest) * Math.random();
    const gain = loud * Math.random() ** 2, pan = Math.random(), slide = 2 + Math.random() * 7;
    let phase = 0;
    for (let j = 0; j < fade * 5 * RATE; j++) {
      const t = j / RATE;
      phase += (TAU * hz * (1 + slide * t)) / RATE;
      const v = Math.sin(phase) * Math.exp(-t / fade) * Math.min(1, t / 0.002) * gain;
      bed[0][(at + j) % n] += v * Math.cos((pan * Math.PI) / 2);
      bed[1][(at + j) % n] += v * Math.sin((pan * Math.PI) / 2);
    }
  }
}

/** The same loudness for all, so the mixer's numbers mean something. */
function level(bed: Bed, rms = 0.11) {
  let sum = 0, peak = 0;
  for (const side of bed) for (const v of side) {
    sum += v * v;
    peak = Math.max(peak, Math.abs(v));
  }
  const gain = Math.min(rms / Math.sqrt(sum / bed[0].length / 2), 0.95 / peak);
  for (const side of bed) for (let i = 0; i < side.length; i++) side[i] *= gain;
  return bed;
}

/** Three waves, no two alike: when each breaks, how big it is, and which side it comes from. */
const WAVES = [[2.9, 1, 0.35], [9.6, 0.66, 0.7], [16.4, 0.86, 0.45]] as const;
const SEA = 22;
const sea = () => level(loop(SEA, (side) => {
  const body = pink(), deep = low(), wash = low(), dull = low();
  return (t) => {
    let swell = 0, foam = 0, bright = 0;
    for (const [at, size, from] of WAVES) {
      const u = ((t - at + SEA * 1.5) % SEA) - SEA / 2, here = size * (side ? 0.6 + 0.4 * from : 1 - 0.4 * from);
      // It gathers, breaks, and then runs back down the sand with a long hiss.
      const shape = u < 0 ? Math.exp(-((u / 1.25) ** 2)) : Math.exp(-u / 1.9);
      swell += shape * here;
      bright += (u < 0 ? Math.exp(-((u / 0.8) ** 2)) : Math.exp(-u / 1.3)) * size;
      if (u > -0.3) foam += Math.min(1, (u + 0.3) / 0.7) * Math.exp(-Math.max(0, u) / 2.7) * here;
    }
    const n = body(), w = white();
    return wash(n, 320 + 2300 * bright) * (0.16 + swell) + deep(n, 130) * 0.7 + (w - dull(w, 2600)) * foam * 0.034;
  };
}));

const stream = () => {
  const bed = loop(13, (side) => {
    const body = pink(), top = low(), bottom = low();
    return (t) => {
      const v = top(body(), 1700);
      return (v - bottom(v, 260)) * 0.34 * (1 + 0.18 * Math.sin((TAU * 3 * t) / 13 + side) + 0.12 * Math.sin((TAU * 8 * t) / 13));
    };
  });
  bubbles(bed, 46, 380, 1500, 0.008, 0.034, 0.34);
  return level(bed);
};

const falls = () => {
  const bed = loop(9, () => {
    const body = pink(), top = low(), bottom = low(), slow = low();
    return () => {
      const v = top(body(), 3000);
      return (v - bottom(v, 70)) * (1 + 9 * slow(white(), 5));
    };
  });
  bubbles(bed, 40, 240, 900, 0.006, 0.02, 0.3);
  return level(bed);
};

const leaves = () => level(loop(17, (side) => {
  const body = pink(), top = low(), bottom = low();
  return (t) => {
    const gust = 0.5 + 0.28 * Math.sin((TAU * 2 * t) / 17 + side * 0.5) + 0.22 * Math.sin((TAU * 5 * t) / 17 + 1);
    const v = top(body(), 1800 + 3200 * gust);
    return (v - bottom(v, 520)) * (0.12 + gust ** 2);
  };
}));

/** Milk and tea coming up to the boil. */
const kettle = () => {
  const bed = loop(7, () => {
    const top = low(), dull = low();
    return () => {
      const v = top(white(), 7000);
      return (v - dull(v, 2800)) * 0.05;
    };
  });
  bubbles(bed, 26, 170, 520, 0.012, 0.045, 0.3);
  return level(bed);
};

export const BEDS = { sea, stream, falls, leaves, kettle };
export type BedName = keyof typeof BEDS;
