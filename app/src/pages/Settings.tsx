import { useEffect, useState } from 'preact/hooks';
import { meta, resetDb } from '../db';
import { ensureTeam, myTeam, saveTeam } from '../state/team';
import { setToken } from '../state/session';
import { navigate } from '../router';
import { toast } from '../ui/Toast';
import { Icon } from '../ui/Icon';
import { PageTitle } from '../ui/PageTitle';
import { theme, setTheme } from '../state/theme';
import { courtLogo, courtStyle, setCourtLogo, setCourtStyle, type CourtStyle } from '../state/courtStyle';
import { Court } from '../ui/Court';
import { AppUpdate } from '../ui/AppUpdate';
import { APP_VERSION } from '../state/appVersion';

const COURT_STYLES: { id: CourtStyle; label: string }[] = [
  { id: 'plain', label: 'Semplice' },
  { id: 'wood', label: 'Parquet' },
  { id: 'team', label: 'Colore squadra' },
];

export function Settings() {
  const [periodMin, setPeriodMin] = useState(10);
  useEffect(() => {
    void ensureTeam();
    meta.get<number>('defaultPeriodLengthMin').then((v) => { if (v) setPeriodMin(v); });
  }, []);
  const team = myTeam.value;

  const savePeriod = async (v: number) => {
    if (!Number.isFinite(v) || v < 1 || v > 20) return;
    setPeriodMin(v);
    await meta.set('defaultPeriodLengthMin', v);
    toast('Salvato');
  };

  const wipe = async () => {
    if (!confirm('Cancellare tutti i dati locali? I dati già sincronizzati restano sul server.')) return;
    await resetDb();
    location.hash = '#/';
    location.reload();
  };

  return (
    <main class="page stack">
      <PageTitle icon="settings">Impostazioni</PageTitle>
      <div class="card stack">
        <strong class="card-title"><Icon name="palette" size={18} /> Aspetto</strong>
        <div class="seg">
          <button class={`seg-btn btn-icon${theme.value === 'dark' ? ' active' : ''}`} onClick={() => void setTheme('dark')}><Icon name="moon" size={16} /> Scuro</button>
          <button class={`seg-btn btn-icon${theme.value === 'light' ? ' active' : ''}`} onClick={() => void setTheme('light')}><Icon name="sun" size={16} /> Chiaro</button>
        </div>
        <span class="muted">Grafica del campo</span>
        <div class="seg">
          {COURT_STYLES.map((c) => (
            <button key={c.id} class={`seg-btn${courtStyle.value === c.id ? ' active' : ''}`} onClick={() => void setCourtStyle(c.id)}>{c.label}</button>
          ))}
        </div>
        {courtStyle.value !== 'plain' && (
          <label class="row" style="color:var(--fg)"><input type="checkbox" style="width:auto;flex:0" checked={courtLogo.value} onChange={(e) => void setCourtLogo((e.target as HTMLInputElement).checked)} /> Logo della squadra a metà campo</label>
        )}
        <div class="court-preview"><Court /></div>
      </div>
      {team && (
        <div class="card stack">
          <strong class="card-title"><Icon name="users" size={18} /> Squadra</strong>
          <label>Nome<input value={team.name} onChange={(e) => saveTeam({ name: (e.target as HTMLInputElement).value })} /></label>
          <div class="row">
            <label>Sigla<input value={team.shortName} maxLength={4} onChange={(e) => saveTeam({ shortName: (e.target as HTMLInputElement).value.toUpperCase() })} /></label>
            <label>Colore<input type="color" value={team.color} onChange={(e) => saveTeam({ color: (e.target as HTMLInputElement).value })} /></label>
          </div>
        </div>
      )}
      <div class="card stack">
        <strong class="card-title"><Icon name="calendar" size={18} /> Partite</strong>
        <label>Durata periodo di default (minuti)<input type="number" inputMode="numeric" min={1} max={20} value={periodMin} onChange={(e) => savePeriod(Number((e.target as HTMLInputElement).value))} /></label>
        <button class="btn btn-block" onClick={() => navigate('#/opponents')}>Squadre avversarie</button>
      </div>
      <div class="card stack">
        <strong class="card-title"><Icon name="key" size={18} /> Account</strong>
        <button class="btn btn-block btn-icon" onClick={() => { void setToken(null); }}><Icon name="logout" size={18} /> Esci</button>
        <button class="btn btn-block btn-icon btn-danger" onClick={wipe}><Icon name="trash" size={18} /> Cancella dati locali</button>
      </div>
      <div class="card stack">
        <strong class="card-title"><Icon name="file" size={18} /> App</strong>
        <span><b class="display" style="font-size:1.4rem">ClutchStats {APP_VERSION}</b></span>
        <AppUpdate />
      </div>
    </main>
  );
}
