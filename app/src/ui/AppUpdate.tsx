import { useEffect, useState } from 'preact/hooks';
import { APP_BUILD, APP_VERSION, fetchLatestBuild, forceUpdate } from '../state/appVersion';
import { Icon } from './Icon';
import { toast } from './Toast';

/** Versione installata, ultima pubblicata e pulsante per forzare l'aggiornamento (niente problemi di cache tra un rilascio e l'altro). */
export function AppUpdate() {
  const [latest, setLatest] = useState<string | null | undefined>(undefined);
  useEffect(() => { void fetchLatestBuild().then(setLatest); }, []);
  const outdated = !!latest && latest !== APP_BUILD;
  const run = () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { toast('Serve la connessione per aggiornare', 'error'); return; }
    if (!confirm('Scaricare di nuovo l\'app dal server? I dati sul telefono restano.')) return;
    void forceUpdate();
  };
  return (
    <div class="stack app-update">
      <span class="muted" style="font-size:0.85rem">
        Versione {APP_VERSION} · build {APP_BUILD}
        {latest === undefined ? '' : latest === null ? ' · ultima non verificabile' : outdated ? ` · disponibile ${latest}` : ' · aggiornata'}
      </span>
      <button class={`btn btn-block btn-icon${outdated ? ' btn-primary' : ''}`} onClick={run}><Icon name="sync" size={18} /> Forza aggiornamento app</button>
    </div>
  );
}
