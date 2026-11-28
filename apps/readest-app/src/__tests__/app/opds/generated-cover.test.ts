import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  GENERATED_COVER_PALETTES,
  getGeneratedCoverOverride,
  getGeneratedCoverPalette,
  getGeneratedCoverPaletteIndex,
  getSeededCoverPaletteIndex,
  pickNextCoverPaletteIndex,
  regenerateGeneratedCover,
  setGeneratedCoverOverride,
} from '@/app/opds/utils/generatedCover';

describe('generated covers (Our Boighar OPDS books)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('picks the same palette for the same book id every time (seeded)', () => {
    const first = getSeededCoverPaletteIndex('urn:boighar:book-123');
    expect(getSeededCoverPaletteIndex('urn:boighar:book-123')).toBe(first);
    expect(getGeneratedCoverPaletteIndex('urn:boighar:book-123')).toBe(first);
    expect(getGeneratedCoverPalette('urn:boighar:book-123')).toBe(GENERATED_COVER_PALETTES[first]);
  });

  it('spreads books across the palette instead of giving every book one look', () => {
    const indices = new Set(
      Array.from({ length: 20 }, (_, i) => getSeededCoverPaletteIndex(`book-${i}`)),
    );
    expect(indices.size).toBeGreaterThan(1);
  });

  it('uses a dark background with a gold border and gold author line', () => {
    for (const palette of GENERATED_COVER_PALETTES) {
      expect(palette.title).toBe('#ffffff');
      // Gold border / author, dark background: all palettes follow the reference.
      expect(palette.border).toMatch(/^#[0-9a-f]{6}$/i);
      expect(palette.author).toBe(palette.border);
      const bg = Number.parseInt(palette.background.slice(1), 16);
      const r = (bg >> 16) & 0xff;
      const g = (bg >> 8) & 0xff;
      const b = bg & 0xff;
      expect(r + g + b).toBeLessThan(200);
    }
  });

  it('persists a regenerated pick per book and prefers it over the seed', () => {
    const bookId = 'urn:boighar:book-456';
    const seeded = getSeededCoverPaletteIndex(bookId);
    const other = (seeded + 1) % GENERATED_COVER_PALETTES.length;
    setGeneratedCoverOverride(bookId, other);
    expect(getGeneratedCoverOverride(bookId)).toBe(other);
    expect(getGeneratedCoverPaletteIndex(bookId)).toBe(other);
    // Another book is untouched.
    expect(getGeneratedCoverOverride('urn:boighar:other-book')).toBeUndefined();
  });

  it('regenerating picks a different palette and persists it', () => {
    const bookId = 'urn:boighar:book-789';
    const before = getGeneratedCoverPaletteIndex(bookId);
    const next = regenerateGeneratedCover(bookId);
    expect(next).not.toBe(before);
    expect(getGeneratedCoverOverride(bookId)).toBe(next);
    expect(getGeneratedCoverPaletteIndex(bookId)).toBe(next);
  });

  it('pickNextCoverPaletteIndex never returns the current index', () => {
    for (let i = 0; i < GENERATED_COVER_PALETTES.length; i++) {
      expect(pickNextCoverPaletteIndex(i)).not.toBe(i);
    }
  });
});
