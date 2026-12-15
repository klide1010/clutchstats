import { it, expect, vi, afterEach } from 'vitest';
import { APP_BUILD, APP_VERSION, fetchLatestBuild, forceUpdate } from '../src/state/appVersion';
import { render, screen, cleanup } from '@testing-library/preact';
import { AppUpdate } from '../src/ui/AppUpdate';
import pkg from '../package.json';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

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

it('numero di versione dal package.json dell\'app, mostrato insieme alla build', () => {
  expect(APP_VERSION).toBe(pkg.version);
  expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  render(<AppUpdate />);
  expect(screen.getByText(new RegExp(`Versione ${APP_VERSION.replace(/\./g, '\\.')}`))).toBeTruthy();
});
