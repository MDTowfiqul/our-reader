import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as sortable from '@dnd-kit/sortable';

import { CatalogManager } from '@/app/opds/components/CatalogManager';
import { useCustomOPDSStore } from '@/store/customOPDSStore';
import { useSettingsStore } from '@/store/settingsStore';
import { eventDispatcher } from '@/utils/event';
import type { OPDSCatalog } from '@/types/opds';
import type { SystemSettings } from '@/types/settings';

// Simple interpolating stub so assertions can match the rendered copy
// (including the catalog name) instead of raw i18n keys.
vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => (key: string, opts?: Record<string, unknown>) =>
    opts ? key.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => String(opts[k] ?? '')) : key,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const mockAppService = { isOnlineCatalogsAccessible: false };

vi.mock('@/context/EnvContext', () => ({
  useEnv: () => ({ envConfig: {}, appService: mockAppService }),
}));

vi.mock('@/services/opds', () => ({
  loadSubscriptionState: vi.fn(async () => ({ lastCheckedAt: 0, failedEntries: [] })),
  deleteSubscriptionState: vi.fn(),
}));

vi.mock('@/app/opds/utils/opdsUtils', () => ({
  getUnaddedPopularCatalogs: () => [],
  validateOPDSURL: vi.fn(),
}));

vi.mock('@/services/sync/passphraseGate', () => ({ ensurePassphraseUnlocked: vi.fn() }));
vi.mock('@/services/sync/syncCategories', () => ({ isCredentialsSyncEnabled: () => false }));

// Replica publish fans out to the network — stub it so the store stays hermetic.
vi.mock('@/services/sync/replicaPublish', () => ({
  publishReplicaUpsert: vi.fn(),
  publishReplicaDelete: vi.fn(),
}));

const makeCatalog = (overrides: Partial<OPDSCatalog>): OPDSCatalog => ({
  id: 'c1',
  contentId: 'c1',
  name: 'My Library',
  url: 'https://example.com/opds',
  addedAt: 1700000000000,
  ...overrides,
});

const seed = (catalogs: OPDSCatalog[]) => {
  useSettingsStore.setState({
    settings: { opdsCatalogs: catalogs } as unknown as SystemSettings,
    setSettings: (s: SystemSettings) => useSettingsStore.setState({ settings: s }),
    saveSettings: vi.fn(),
  } as unknown as ReturnType<typeof useSettingsStore.getState>);
  useCustomOPDSStore.setState({ catalogs, loading: false });
};

const autoDownloadToggle = () => screen.getByRole('checkbox', { name: 'Auto-download' });

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  mockAppService.isOnlineCatalogsAccessible = false;
  window.localStorage.clear();
  window.history.pushState({}, '', '/');
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.history.pushState({}, '', '/');
});

describe('CatalogManager auto-download confirmation (#5746)', () => {
  test('flipping the list toggle on asks for confirmation instead of enabling', async () => {
    seed([makeCatalog({})]);
    render(<CatalogManager />);

    fireEvent.click(autoDownloadToggle());

    expect(await screen.findByText('Auto-download from “My Library”?')).toBeTruthy();
    expect(useCustomOPDSStore.getState().getCatalog('c1')!.autoDownload).toBeFalsy();
  });

  test('confirming enables auto-download and schedules the subscription check', async () => {
    const dispatch = vi.spyOn(eventDispatcher, 'dispatch');
    seed([makeCatalog({})]);
    render(<CatalogManager />);

    fireEvent.click(autoDownloadToggle());
    fireEvent.click(await screen.findByRole('button', { name: 'Enable' }));

    await waitFor(() =>
      expect(useCustomOPDSStore.getState().getCatalog('c1')!.autoDownload).toBe(true),
    );
    expect(screen.queryByText('Auto-download from “My Library”?')).toBeNull();

    expect(dispatch).not.toHaveBeenCalledWith('check-opds-subscriptions');
    vi.advanceTimersByTime(5000);
    expect(dispatch).toHaveBeenCalledWith('check-opds-subscriptions');
  });

  test('cancelling leaves auto-download untouched and starts no download', async () => {
    const dispatch = vi.spyOn(eventDispatcher, 'dispatch');
    seed([makeCatalog({})]);
    render(<CatalogManager />);

    fireEvent.click(autoDownloadToggle());
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByText('Auto-download from “My Library”?')).toBeNull());
    expect(useCustomOPDSStore.getState().getCatalog('c1')!.autoDownload).toBeFalsy();
    expect(autoDownloadToggle()).toHaveProperty('checked', false);

    vi.advanceTimersByTime(5000);
    expect(dispatch).not.toHaveBeenCalledWith('check-opds-subscriptions');
  });

  test('turning an enabled catalog off also confirms, with its own copy', async () => {
    seed([makeCatalog({ autoDownload: true })]);
    render(<CatalogManager />);

    fireEvent.click(autoDownloadToggle());

    expect(await screen.findByText('Stop auto-downloading from “My Library”?')).toBeTruthy();
    expect(useCustomOPDSStore.getState().getCatalog('c1')!.autoDownload).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Turn Off' }));
    await waitFor(() =>
      expect(useCustomOPDSStore.getState().getCatalog('c1')!.autoDownload).toBe(false),
    );
  });
});

describe('CatalogManager drag-to-reorder (#5746)', () => {
  test('preserves catalog dimensions when dragging over a differently sized card', () => {
    seed([
      makeCatalog({ id: 'c1', contentId: 'c1', name: 'One' }),
      makeCatalog({ id: 'c2', contentId: 'c2', name: 'Two' }),
    ]);
    const useSortable = sortable.useSortable;
    vi.spyOn(sortable, 'useSortable').mockImplementation((options) => ({
      ...useSortable(options),
      transform: { x: 12, y: 24, scaleX: 0.5, scaleY: 1.5 },
    }));
    render(<CatalogManager />);
    const card = screen
      .getAllByRole('button', { name: 'Drag to reorder' })[0]!
      .closest<HTMLElement>('.card')!;
    expect(card.style.transform).toContain('translate3d(12px, 24px, 0)');
    expect(card.style.transform).not.toContain('scale');
  });
  test('renders a drag handle on every catalog card', () => {
    seed([
      makeCatalog({ id: 'c1', contentId: 'c1', name: 'One', url: 'https://one.example/opds' }),
      makeCatalog({ id: 'c2', contentId: 'c2', name: 'Two', url: 'https://two.example/opds' }),
    ]);
    render(<CatalogManager />);

    expect(screen.getAllByLabelText('Drag to reorder')).toHaveLength(2);
  });

  test('renders no drag handle when a single catalog leaves nothing to reorder', () => {
    seed([makeCatalog({})]);
    render(<CatalogManager />);

    expect(screen.queryByLabelText('Drag to reorder')).toBeNull();
  });
});

describe('CatalogManager Islamic-only defaults + catalogue guide (round 5)', () => {
  test('lists no popular catalogs — Gutenberg, Standard Ebooks, ManyBooks, Unglue.it are gone', () => {
    seed([makeCatalog({})]);
    render(<CatalogManager />);

    expect(screen.queryByText('Popular Catalogs')).toBeNull();
    expect(screen.queryByText('Project Gutenberg')).toBeNull();
    expect(screen.queryByText('Standard Ebooks')).toBeNull();
    expect(screen.queryByText('ManyBooks')).toBeNull();
    expect(screen.queryByText('Unglue.it')).toBeNull();
    // Adding a catalogue by hand still works.
    expect(screen.getByRole('button', { name: 'Add Catalog' })).toBeTruthy();
  });

  test('seeds Our Boighar as the only default catalogue on a fresh install', async () => {
    mockAppService.isOnlineCatalogsAccessible = true;
    seed([]);
    render(<CatalogManager />);

    await waitFor(() =>
      expect(
        useCustomOPDSStore
          .getState()
          .getAvailableCatalogs()
          .map((c) => c.name),
      ).toEqual(['Our Boighar']),
    );
    expect(useCustomOPDSStore.getState().getAvailableCatalogs()[0]!.url).toBe(
      'https://mdtowfiqul.github.io/our-boighar/opds/catalog.xml',
    );
  });

  test('never re-seeds Our Boighar after the user deleted every catalogue', async () => {
    mockAppService.isOnlineCatalogsAccessible = true;
    window.localStorage.setItem('our-reader:boighar-catalog-seeded', '1');
    seed([]);
    render(<CatalogManager />);

    // Let the mount effects settle; the list must stay empty.
    await waitFor(() => expect(screen.getByText('No catalogs yet')).toBeTruthy());
    expect(useCustomOPDSStore.getState().getAvailableCatalogs()).toEqual([]);
  });

  test('shows the catalogue guide, collapsed by default', () => {
    seed([makeCatalog({})]);
    render(<CatalogManager />);

    expect(screen.getByRole('button', { name: /Catalogue Guide/ })).toBeTruthy();
    expect(screen.queryByText('What is a catalogue?')).toBeNull();
  });

  test('expanding the guide shows the bilingual how-to', () => {
    seed([makeCatalog({})]);
    render(<CatalogManager />);

    fireEvent.click(screen.getByRole('button', { name: /Catalogue Guide/ }));

    expect(screen.getByText('What is a catalogue?')).toBeTruthy();
    expect(screen.getByText('How catalogues work')).toBeTruthy();
    expect(screen.getByText('How to add a catalogue')).toBeTruthy();
    expect(screen.getByText(/ক্যাটালগ হলো একটি অনলাইন বইয়ের লাইব্রেরি/)).toBeTruthy();
    expect(screen.getByText(/Our Boighar হলো Our Reader-এর নিজস্ব ইসলামিক লাইব্রেরি/)).toBeTruthy();
  });

  test('?guide=true opens the guide expanded (new-user button deep link)', () => {
    window.history.pushState({}, '', '/library?opds=true&guide=true');
    seed([makeCatalog({})]);
    render(<CatalogManager />);

    expect(screen.getByText('What is a catalogue?')).toBeTruthy();
  });
});
