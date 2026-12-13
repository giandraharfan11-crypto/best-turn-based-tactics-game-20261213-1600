// Deterministic seeded RNG so ?seed= scenes and combat rolls are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const n = parseInt(q.get('seed') || '7', 10);
  return Number.isFinite(n) ? n : 7;
}
export function shotFromUrl() {
  const q = new URLSearchParams(location.search);
  return q.get('shot') || '';
}
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
