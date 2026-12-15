/** Versione dell'app: data e ora della build (fuso di Roma), scritta anche in /version.json a ogni build (vite.config.ts). */
/** Numero di versione (app/package.json, si alza a ogni rilascio). */
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';

export const APP_BUILD: string = typeof __APP_BUILD__ === 'string' ? __APP_BUILD__ : 'dev';

/** Ultima versione pubblicata, letta dal server saltando ogni cache. null se offline o non disponibile (es. in sviluppo). */
export async function fetchLatestBuild(): Promise<string | null> {
  try {
    const r = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = (await r.json()) as { build?: unknown };
    return typeof j.build === 'string' ? j.build : null;
  } catch {
    return null;
  }
}

interface Env {
  serviceWorker?: { getRegistrations(): Promise<ReadonlyArray<{ unregister(): Promise<boolean> }>> };
  caches?: { keys(): Promise<string[]>; delete(k: string): Promise<boolean> };
  reload(): void;
}

function browserEnv(): Env {
  return {
    serviceWorker: typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? navigator.serviceWorker : undefined,
    caches: typeof caches !== 'undefined' ? caches : undefined,
    reload: () => location.reload(),
  };
}

/**
 * Forza l'ultima versione: toglie il service worker e le sue cache e ricarica dalla rete.
 * I dati (IndexedDB: partite, roster, azioni da sincronizzare) non vengono toccati.
 */
export async function forceUpdate(env: Env = browserEnv()): Promise<void> {
  try {
    if (env.serviceWorker) for (const r of await env.serviceWorker.getRegistrations()) await r.unregister();
    if (env.caches) for (const k of await env.caches.keys()) await env.caches.delete(k);
  } finally {
    env.reload();
  }
}
