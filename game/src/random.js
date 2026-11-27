// SKY COURIER — random: a tiny seeded generator so the islands, clouds and
// ring placement are the same on every run with the same seed.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A smooth 1-D noise field built from a seeded lattice, so the terrain
// silhouette is organic but fully reproducible.
export function makeNoise1D(seed, step, octaves) {
  const rng = mulberry32(seed);
  const lattices = [];
  for (let o = 0; o < octaves; o += 1) {
    const count = Math.ceil(24000 / (step * (o + 1))) + 2;
    const values = [];
    for (let i = 0; i < count; i += 1) values.push(rng() * 2 - 1);
    lattices.push({ step: step * (o + 1), values });
  }
  function latticeAt(lattice, x) {
    const t = x / lattice.step;
    const i = Math.floor(t);
    const f = t - i;
    const a = lattice.values[Math.max(0, Math.min(lattice.values.length - 1, i))];
    const b = lattice.values[Math.max(0, Math.min(lattice.values.length - 1, i + 1))];
    const smooth = f * f * (3 - 2 * f);
    return a + (b - a) * smooth;
  }
  return function noise(x) {
    let sum = 0;
    let amp = 1;
    let total = 0;
    for (const lattice of lattices) {
      sum += latticeAt(lattice, x) * amp;
      total += amp;
      amp *= 0.5;
    }
    return sum / total;
  };
}
