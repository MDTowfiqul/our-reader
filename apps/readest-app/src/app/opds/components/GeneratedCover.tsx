'use client';

import clsx from 'clsx';
import { useMemo } from 'react';
import {
  GENERATED_COVER_PALETTES,
  getGeneratedCoverPaletteIndex,
  type GeneratedCoverPalette,
} from '../utils/generatedCover';

interface GeneratedCoverProps {
  /** Stable book id (OPDS id / identifier / title fallback) — seeds the palette. */
  bookId: string;
  title: string;
  author?: string;
  /**
   * Palette index to render. When omitted the seeded pick (or the user's
   * stored regenerate choice) is used. The publication view passes its own
   * state here so regenerating re-renders immediately.
   */
  paletteIndex?: number;
  className?: string;
}

/**
 * Generated cover for a book with no usable cover image: dark background,
 * thin gold border, centred white title, gold author name below. Title and
 * author are plain DOM text, so Bengali titles render with the same fonts
 * the app already uses for Bengali elsewhere.
 */
export function GeneratedCover({
  bookId,
  title,
  author,
  paletteIndex,
  className,
}: GeneratedCoverProps) {
  const palette: GeneratedCoverPalette = useMemo(() => {
    const index = paletteIndex !== undefined ? paletteIndex : getGeneratedCoverPaletteIndex(bookId);
    return GENERATED_COVER_PALETTES[index] ?? GENERATED_COVER_PALETTES[0]!;
  }, [bookId, paletteIndex]);

  // Long titles shrink so they fit the frame instead of overflowing it.
  const titleClass =
    title.length > 60
      ? 'text-[11px] leading-snug'
      : title.length > 30
        ? 'text-xs leading-snug'
        : 'text-sm leading-snug';

  return (
    <div
      role='img'
      aria-label={author ? `${title} by ${author}` : title}
      data-testid='generated-cover'
      data-palette-index={GENERATED_COVER_PALETTES.indexOf(palette)}
      className={clsx('flex h-full w-full flex-col items-center justify-center p-1.5', className)}
      style={{ backgroundColor: palette.background }}
    >
      {/* Inner gold frame, inset from the edge like the reference design. */}
      <div
        className='flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden p-3 text-center'
        style={{ border: `1px solid ${palette.border}` }}
      >
        <span
          className={clsx('line-clamp-6 font-semibold break-words', titleClass)}
          style={{ color: palette.title }}
        >
          {title || 'Untitled'}
        </span>
        {author && (
          <>
            <span
              aria-hidden
              className='h-px w-10 shrink-0'
              style={{ backgroundColor: palette.divider }}
            />
            <span
              className='line-clamp-2 text-[11px] leading-snug break-words'
              style={{ color: palette.author }}
            >
              {author}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
