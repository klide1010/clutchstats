import { periodLengthSec, teamFoulPeriod } from '@bkstats/shared';
import type { LiveGame } from '../state/liveGame';
import { redoLast, undoLast } from '../state/liveUi';
import { useRef } from 'preact/hooks';
import { myTeam } from '../state/team';
import { Icon } from './Icon';

interface Props {
  lg: LiveGame;
  onSubs: () => void;
  onMenu: () => void;
  /** Timeout chiamato da una squadra (pulsante con l'icona accanto al punteggio). */
  onTimeout?: (side: 'US' | 'THEM') => void;
}

export function fmtClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function periodName(period: number, regulation: number): string {
  if (period <= 0) return 'PRE-PARTITA';
  return period <= regulation ? `${period}º QUARTO` : `SUPPL. ${period - regulation}`;
}

export function TopBar({ lg, onSubs, onMenu, onTimeout }: Props) {
  const g = lg.game.value;
  const bs = lg.boxScore.value;
  const period = Math.max(1, g.currentPeriod);
  // Falli di squadra (FIBA): i supplementari si sommano all'ultimo quarto; dal 4° la squadra è in bonus (gli avversari tirano i liberi).
  const foulPeriod = teamFoulPeriod(period, g.periodsRegulation);
  const usFouls = bs.team.foulsByPeriod[foulPeriod] ?? 0;
  const themFouls = bs.opponent.foulsByPeriod[foulPeriod] ?? 0;
  const usTO = bs.team.timeouts;
  const themTO = bs.opponent.timeouts;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const long = useRef(false);

  const clockDown = () => { long.current = false; timer.current = setTimeout(() => { long.current = true; editClock(); }, 600); };
  const clockUp = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  const clockClick = () => {
    if (long.current) { long.current = false; return; }
    if (!lg.periodOpen.value) return;
    if (lg.clock.running.value) lg.clock.stop(); else lg.clock.start();
  };
  const editClock = () => {
    const v = prompt('Tempo residuo (m:ss)', fmtClock(lg.clock.remainingSec.value));
    if (!v) return;
    const m = v.trim().match(/^(\d{1,2})[:.](\d{1,2})$/);
    if (m) lg.clock.set(Number(m[1]) * 60 + Number(m[2]));
  };

  const len = periodLengthSec(g, period);
  const progress = g.useClock ? Math.max(0, Math.min(1, 1 - lg.clock.remainingSec.value / len)) : 0;

  // Pulsanti fuori dall'header: sul telefono restano sotto il punteggio, sul tablet orizzontale vanno sopra il pannello azioni.
  return (
    <>
    <header class="topbar">
      <div class="score">
        <span class="score-team">{myTeam.value?.logoUrl ? <img src={myTeam.value.logoUrl} alt="" class="score-logo" /> : null}{myTeam.value?.name ?? 'Noi'}</span>
        <span class="score-row"><span class="score-num">{bs.score.us}</span><span class="score-meta"><span class={`fouls${usFouls >= 4 ? ' bonus' : ''}`}>F{usFouls}</span></span><button class="to-btn" aria-label="Timeout noi" title="Timeout noi" onClick={() => onTimeout?.('US')}><Icon name="pause" size={18} /><span class="timeouts">{usTO}</span></button></span>
      </div>
      <div class="center">
        <span class="period">{periodName(g.currentPeriod, g.periodsRegulation)}</span>
        {g.useClock && (
          <button class={`clock${lg.clock.running.value ? ' running' : ''}`} onPointerDown={clockDown} onPointerUp={clockUp} onPointerLeave={clockUp} onClick={clockClick}>
            {fmtClock(lg.clock.remainingSec.value)}
          </button>
        )}
        {g.useClock && <span class="period-bar"><span class="period-bar-fill" style={`width:${Math.round(progress * 100)}%`} /></span>}
      </div>
      <div class="score them">
        <span class="score-team">{lg.opponent.value.name}</span>
        <span class="score-row"><button class="to-btn" aria-label="Timeout loro" title="Timeout loro" onClick={() => onTimeout?.('THEM')}><Icon name="pause" size={18} /><span class="timeouts">{themTO}</span></button><span class="score-meta"><span class={`fouls${themFouls >= 4 ? ' bonus' : ''}`}>F{themFouls}</span></span><span class="score-num">{bs.score.them}</span></span>
      </div>
    </header>
      <div class="topbar-actions">
        <button class="btn btn-sm btn-icon" disabled={!lg.canUndo.value} onClick={() => void undoLast(lg)}><Icon name="undo" size={16} class="ic-data" /> Undo</button>
        <button class="btn btn-sm btn-icon" disabled={!lg.canRedo.value} onClick={() => void redoLast(lg)}><Icon name="redo" size={16} class="ic-data" /> Redo</button>
        <button class="btn btn-sm btn-icon" onClick={onSubs}><Icon name="swap" size={16} class="ic-data" /> Cambi</button>
        <button class="btn btn-sm btn-icon icon-only" onClick={onMenu} aria-label="Menu"><Icon name="menu" size={18} /></button>
      </div>
    </>
  );
}
