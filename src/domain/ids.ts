/**
 * Deterministic UUID-formatted identifier derived from a string key.
 * Used for rows that must converge across devices (XP rewards, join rows),
 * so that the same logical record always has the same primary key and
 * upserts stay idempotent. Not cryptographic.
 */
export function deterministicUuid(...parts: string[]): string {
  const input = parts.join('\u0000');
  // Four independent 32-bit FNV-1a style hashes with different seeds.
  const seeds = [0x811c9dc5, 0x01000193, 0x6c8e9cf5, 0x9e3779b9];
  const words = seeds.map((seed, i) => {
    let h = seed >>> 0;
    for (let c = 0; c < input.length; c++) {
      h ^= input.charCodeAt(c) + i;
      h = Math.imul(h, 0x01000193) >>> 0;
      h ^= h >>> 13;
    }
    return h >>> 0;
  });
  const hex = words.map((w) => w.toString(16).padStart(8, '0')).join('');
  // Format as RFC 4122 variant, version 8 ("custom").
  const v = hex.slice(12, 16).replace(/^./, '8');
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16) + hex.slice(17, 20);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${v}-${variant}-${hex.slice(20, 32)}`;
}

/** Random v4 UUID. Uses crypto.randomUUID when available. */
export function randomUuid(): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) return g.crypto.randomUUID();
  const hex = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16)}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
