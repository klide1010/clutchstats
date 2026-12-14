import { it, expect, vi, afterEach } from 'vitest';
import { APP_BUILD, fetchLatestBuild, forceUpdate } from '../src/state/appVersion';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('versione della build disponibile', () => {
  expect(typeof APP_BUILD).toBe('string');
  expect(APP_BUILD.length).toBeGreaterThan(0);
});

it('fetchLatestBuild legge version.json senza cache, null se non c\'è', async () => {
  const f = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ build: '2026-12-15 10:00' }) });
  vi.stubGlobal('fetch', f);
  expect(await fetchLatestBuild()).toBe('2026-12-15 10:00');
  expect(f.mock.calls[0][1]).toMatchObject({ cache: 'no-store' });
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  expect(await fetchLatestBuild()).toBeNull();
});

it('forceUpdate toglie service worker e cache, poi ricarica', async () => {
  const unregister = vi.fn().mockResolvedValue(true);
  const del = vi.fn().mockResolvedValue(true);
  const reload = vi.fn();
  await forceUpdate({
    serviceWorker: { getRegistrations: async () => [{ unregister }, { unregister }] },
    caches: { keys: async () => ['a', 'b'], delete: del },
    reload,
  });
  expect(unregister).toHaveBeenCalledTimes(2);
  expect(del).toHaveBeenCalledWith('a');
  expect(del).toHaveBeenCalledWith('b');
  expect(reload).toHaveBeenCalled();
});
