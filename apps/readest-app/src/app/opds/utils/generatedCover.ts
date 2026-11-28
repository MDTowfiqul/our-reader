/**
 * Generated book covers for OPDS publications that advertise no cover image
 * (or whose cover fails to load) — e.g. most Our Boighar books. The design
 * follows the user's reference: dark background, thin gold border, centred
 * white title, gold author name below.
 *
 * The palette entry is picked deterministically from the book id, so the
 * same book always shows the same cover. The user can regenerate it from
 * the publication view; that choice is stored per book in localStorage and
 * wins over the seeded pick.
 */

/** One cover look: dark background + gold border + gold author line. */
export interface GeneratedCoverPalette {
  /** Dark page background. */
  background: string;
  /** Thin gold frame. */
  border: string;
  /** Title colour (always white). */
  title: string;
  /** Author colour (gold). */
  author: string;
  /** Colour of the small divider rule between title and author. */
  divider: string;
}

const GOLD = '#d4af37';
const GOLD_DIM = '#b8912a';

export const GENERATED_COVER_PALETTES: GeneratedCoverPalette[] = [
  { background: '#171310', border: GOLD, title: '#ffffff', author: GOLD, divider: GOLD_DIM },
  { background: '#101827', border: GOLD, title: '#ffffff', author: GOLD, divider: GOLD_DIM },
  { background: '#122019', border: GOLD, title: '#ffffff', author: GOLD, divider: GOLD_DIM },
  { background: '#261515', border: GOLD, title: '#ffffff', author: GOLD, divider: GOLD_DIM },
  { background: '#1c1930', border: GOLD, title: '#ffffff', author: GOLD, divider: GOLD_DIM },
  { background: '#0f2426', border: GOLD, title: '#ffffff', author: GOLD, divider: GOLD_DIM },
  { background: '#221d10', border: GOLD, title: '#ffffff', author: GOLD, divider: GOLD_DIM },
  { background: '#20140f', border: GOLD, title: '#ffffff', author: GOLD, divider: GOLD_DIM },
];

/** FNV-1a hash: stable across sessions, no dependency. */
export const hashSeed = (seed: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

/** Deterministic palette index for a book id (0 when the id is empty). */
export const getSeededCoverPaletteIndex = (bookId: string): number =>
  GENERATED_COVER_PALETTES.length === 0
    ? 0
    : hashSeed(bookId || 'untitled') % GENERATED_COVER_PALETTES.length;

const OVERRIDE_STORAGE_KEY = 'our-reader:generated-cover-overrides';

/** Per-book palette overrides, stored as `{ [bookId]: paletteIndex }`. */
const readOverrides = (): Record<string, number> => {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(OVERRIDE_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'number' && Number.isInteger(value)) out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
};

/** The user's regenerated pick for this book, if any. */
export const getGeneratedCoverOverride = (bookId: string): number | undefined => {
  if (!bookId) return undefined;
  const index = readOverrides()[bookId];
  return index === undefined || index < 0 || index >= GENERATED_COVER_PALETTES.length
    ? undefined
    : index;
};

/** Persist the user's regenerated pick for this book. */
export const setGeneratedCoverOverride = (bookId: string, paletteIndex: number): void => {
  if (!bookId || typeof window === 'undefined' || !window.localStorage) return;
  const next = {
    ...readOverrides(),
    [bookId]: paletteIndex % GENERATED_COVER_PALETTES.length,
  };
  try {
    window.localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full / unavailable — the seeded cover still renders.
  }
};

/** Effective palette index: the user's override, else the seeded pick. */
export const getGeneratedCoverPaletteIndex = (bookId: string): number =>
  getGeneratedCoverOverride(bookId) ?? getSeededCoverPaletteIndex(bookId);

/** Effective palette for a book. */
export const getGeneratedCoverPalette = (bookId: string): GeneratedCoverPalette =>
  GENERATED_COVER_PALETTES[getGeneratedCoverPaletteIndex(bookId)] ?? GENERATED_COVER_PALETTES[0]!;

/** A new random palette index, different from the current one. */
export const pickNextCoverPaletteIndex = (currentIndex: number): number => {
  if (GENERATED_COVER_PALETTES.length <= 1) return 0;
  let next = Math.floor(Math.random() * GENERATED_COVER_PALETTES.length);
  while (next === currentIndex) {
    next = Math.floor(Math.random() * GENERATED_COVER_PALETTES.length);
  }
  return next;
};

/** Regenerate the cover for a book: pick a new palette and persist it. */
export const regenerateGeneratedCover = (bookId: string): number => {
  const next = pickNextCoverPaletteIndex(getGeneratedCoverPaletteIndex(bookId));
  setGeneratedCoverOverride(bookId, next);
  return next;
};
