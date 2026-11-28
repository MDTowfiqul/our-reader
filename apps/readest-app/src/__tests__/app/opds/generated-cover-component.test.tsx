import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GeneratedCover } from '@/app/opds/components/GeneratedCover';
import { getSeededCoverPaletteIndex } from '@/app/opds/utils/generatedCover';

describe('GeneratedCover', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('renders the title in white on a dark background with a gold frame', () => {
    render(
      <GeneratedCover
        bookId='book-1'
        title='The Sealed Nectar'
        author='Safiur Rahman Mubarakpuri'
      />,
    );
    const cover = screen.getByTestId('generated-cover');
    // No jest-dom matchers in this repo's vitest setup — assert on textContent.
    expect(cover.textContent).toContain('The Sealed Nectar');
    expect(cover.textContent).toContain('Safiur Rahman Mubarakpuri');
    expect(cover.style.backgroundColor).not.toBe('');
    // Gold inner frame.
    expect(cover.querySelector('div')?.style.border).toMatch(/1px solid rgb\(212, 175, 55\)/);
    // Same book id → same seeded palette.
    expect(cover.getAttribute('data-palette-index')).toBe(
      String(getSeededCoverPaletteIndex('book-1')),
    );
  });

  it('renders Bengali titles as text (same font stack as the rest of the app)', () => {
    render(<GeneratedCover bookId='book-bn' title='আর-রাহীকুল মাখতূম' author='সফিউর রহমান মোবারকপুরী' />);
    const cover = screen.getByTestId('generated-cover');
    expect(cover.textContent).toContain('আর-রাহীকুল মাখতূম');
    expect(cover.textContent).toContain('সফিউর রহমান মোবারকপুরী');
  });

  it('honours an explicit palette index (the detail view passes its regenerated pick)', () => {
    const { rerender } = render(
      <GeneratedCover bookId='book-1' title='Title' author='Author' paletteIndex={2} />,
    );
    expect(screen.getByTestId('generated-cover').getAttribute('data-palette-index')).toBe('2');
    rerender(<GeneratedCover bookId='book-1' title='Title' author='Author' paletteIndex={5} />);
    expect(screen.getByTestId('generated-cover').getAttribute('data-palette-index')).toBe('5');
  });

  it('renders without an author', () => {
    render(<GeneratedCover bookId='book-1' title='Untitled Book' />);
    expect(screen.getByTestId('generated-cover').textContent).toContain('Untitled Book');
  });
});
