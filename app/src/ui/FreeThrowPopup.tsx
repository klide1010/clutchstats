import { useState } from 'preact/hooks';
import type { Side } from '@bkstats/shared';
import { Icon } from './Icon';

interface Props {
  side: Side;
  /** Chi tira, già scelto prima di aprire (es. "#7 Rossi", "Loro #23", "Loro"). */
  who: string;
  /** Salva un libero; ritorna l'id dell'evento, o null se il salvataggio è fallito. */
  onShot: (made: boolean) => Promise<string | null> | string | null;
  /** Annulla un libero appena registrato; ritorna true se è andato a buon fine. */
  onUndo: (eventId: string) => Promise<boolean> | boolean;
  onClose: () => void;
}

/**
 * Tiri liberi del giocatore già scelto (come le altre azioni): si sceglie quanti (1, 2 o 3) e si segna
 * ognuno come segnato o sbagliato; "Annulla ultimo" toglie l'ultimo libero registrato da qui.
 */
export function FreeThrowPopup(p: Props) {
  const [total, setTotal] = useState<number | null>(null);
  const [shots, setShots] = useState<{ id: string; made: boolean }[]>([]);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  };

  const shot = (made: boolean) => run(async () => {
    const id = await p.onShot(made);
    if (!id) return;
    const next = shots.concat([{ id, made }]);
    setShots(next);
    if (total !== null && next.length >= total) p.onClose();
  });

  const undoLast = () => run(async () => {
    const lastShot = shots[shots.length - 1];
    if (!lastShot) return;
    if (await p.onUndo(lastShot.id)) setShots(shots.slice(0, -1));
  });

  return (
    <div class="popup-backdrop" onClick={p.onClose}>
      <div class="popup" onClick={(e) => e.stopPropagation()}>
        <strong class="card-title"><Icon name="target" size={18} /> Tiri liberi {p.side === 'US' ? 'nostri' : 'avversari'}</strong>
        <span class="ft-who">{p.who}</span>
        {total === null ? (
          <>
            <span class="muted">Quanti liberi?</span>
            <div class="row">
              {[1, 2, 3].map((n) => <button key={n} class="btn btn-big" onClick={() => setTotal(n)}>{n}</button>)}
            </div>
          </>
        ) : (
          <>
            <div class="row" style="justify-content:center">
              {Array.from({ length: total }, (_, i) => (
                <span key={i} class={`ft-dot${i < shots.length ? (shots[i].made ? ' made' : ' missed') : ''}`} />
              ))}
            </div>
            <div class="row">
              <button class="btn btn-big btn-miss" disabled={busy} onClick={() => shot(false)}>Sbagliato</button>
              <button class="btn btn-big btn-made" disabled={busy} onClick={() => shot(true)}>Segnato</button>
            </div>
          </>
        )}
        <div class="row">
          <button class="btn btn-icon" disabled={busy || shots.length === 0} onClick={undoLast}><Icon name="undo" size={16} /> Annulla ultimo</button>
          <button class="btn" onClick={p.onClose}>Chiudi</button>
        </div>
      </div>
    </div>
  );
}
