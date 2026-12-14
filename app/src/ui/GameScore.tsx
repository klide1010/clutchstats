import type { Score } from '../model/gameView';

/** Risultato con la lettera (V vittoria, P sconfitta, N pari), in colonna a destra. Senza risultato resta vuoto ma occupa la colonna. */
export function GameScore({ score }: { score?: Score }) {
  if (!score) return <span class="game-score" />;
  const r = score.us > score.them ? 'won' : score.us < score.them ? 'lost' : 'tie';
  return (
    <span class="game-score">
      <b>{score.us}–{score.them}</b>
      <span class={`result-badge ${r}`}>{r === 'won' ? 'V' : r === 'lost' ? 'P' : 'N'}</span>
    </span>
  );
}
