import { signal } from '@preact/signals';
import type { EventType, FoulKind, Side } from '@bkstats/shared';
import { eventLabel, type AddEventInput, type LiveGame } from './liveGame';
import { toast, toastState } from '../ui/Toast';

export const side = signal<Side>('US');
export const selectedPlayerId = signal<string | null>(null);
export const selectedJersey = signal<number | null>(null);
export const pendingAction = signal<EventType | null>(null);
export const pendingFoulKind = signal<FoulKind>('PERSONAL');
export const pendingShot = signal<{ x: number; y: number } | null>(null);
export const lastToast = toastState;
/** Popup dei tiri liberi aperto (per il giocatore selezionato, o per gli avversari col numero selezionato). */
export const freeThrowOpen = signal(false);

/** Azioni che non richiedono un giocatore lato Noi. */
const TEAM_ONLY: ReadonlySet<EventType> = new Set<EventType>(['TIMEOUT']);

export function resetSelection(): void {
  selectedPlayerId.value = null;
  selectedJersey.value = null;
  pendingAction.value = null;
  pendingFoulKind.value = 'PERSONAL';
  pendingShot.value = null;
}

function buildInput(type: EventType): AddEventInput {
  const base: AddEventInput = { type, side: side.value };
  if (side.value === 'US') {
    if (!TEAM_ONLY.has(type)) base.playerId = selectedPlayerId.value ?? undefined;
  } else if (selectedJersey.value !== null && (type === 'FOUL' || type === 'SHOT_2' || type === 'SHOT_3' || type === 'FREE_THROW')) {
    base.jerseyNumber = selectedJersey.value;
  }
  if (type === 'FOUL') base.foulKind = pendingFoulKind.value;
  return base;
}

let inFlight = false;

export async function commit(lg: LiveGame, type: EventType): Promise<boolean> {
  if (inFlight) return false; // doppio tap: il secondo viene ignorato
  inFlight = true;
  try {
    const ev = await lg.addEvent(buildInput(type));
    toast(lg.lastEventLabel.peek() || ev.type, 'ok');
    resetSelection();
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    toast(msg === 'Periodo non aperto' || msg === 'Seleziona il giocatore' || msg === 'Partita chiusa' || msg.includes('5 falli') || msg.includes('espulso') ? msg : 'Salvataggio fallito, riprova', 'error');
    return false;
  } finally {
    inFlight = false;
  }
}

/** Undo dell'ultima azione, con un messaggio (di colore diverso) che dice cosa è stato annullato. */
export async function undoLast(lg: LiveGame): Promise<void> {
  try {
    const e = await lg.undo();
    if (e) toast(`Annullato: ${eventLabel(e, lg.allPlayers.peek())}`, 'undo');
  } catch {
    toast('Undo fallito, riprova', 'error');
  }
}

/** Redo: ripristina l'ultima azione annullata con Undo. */
export async function redoLast(lg: LiveGame): Promise<void> {
  try {
    const e = await lg.redo();
    if (e) toast(`Ripristinato: ${eventLabel(e, lg.allPlayers.peek())}`, 'ok');
  } catch {
    toast('Redo fallito, riprova', 'error');
  }
}

function mmss(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const r = s % 60;
  return `${Math.floor(s / 60)}:${r < 10 ? '0' : ''}${r}`;
}

/** Timeout a periodo aperto senza cronometro: va chiesto il minuto sul tabellone (come per i cambi). */
export function timeoutNeedsMinute(lg: LiveGame): boolean {
  return !lg.game.peek().useClock && lg.periodOpen.peek();
}

/** Minuto proposto per un timeout senza cronometro: l'ultimo tempo noto del periodo, altrimenti l'inizio. */
export function timeoutDefaultSec(lg: LiveGame, periodLenSec: number): number {
  const period = lg.game.peek().currentPeriod;
  const timed = lg.events.peek().filter((e) => !e.deleted && e.period === period && e.clockSec !== undefined);
  return timed.length ? timed[timed.length - 1].clockSec! : periodLenSec;
}

/** Registra un timeout (dai pulsanti accanto ai punteggi), con il minuto nel messaggio. È un'azione come le altre: Undo e Redo valgono. */
export async function recordTimeout(lg: LiveGame, who: Side, clockSec?: number): Promise<boolean> {
  try {
    const ev = await lg.addEvent({ type: 'TIMEOUT', side: who, clockSec });
    const when = ev.clockSec !== undefined ? ` · ${mmss(ev.clockSec)}` : ' · tra i periodi';
    toast(`Timeout ${who === 'US' ? 'noi' : 'loro'}${when}`, 'ok', 1500);
    return true;
  } catch (err) {
    toast(err instanceof Error && err.message === 'Partita chiusa' ? err.message : 'Salvataggio fallito, riprova', 'error');
    return false;
  }
}

/** Tasto "Tiro libero": come le altre azioni, senza giocatore selezionato chiede prima il giocatore. */
export function onFreeThrowTap(): void {
  if (side.value === 'US' && !selectedPlayerId.value) {
    pendingAction.value = pendingAction.value === 'FREE_THROW' ? null : 'FREE_THROW';
    return;
  }
  pendingAction.value = null;
  freeThrowOpen.value = true;
}

export async function onPlayerTap(id: string, lg: LiveGame): Promise<void> {
  if (pendingAction.value === 'FREE_THROW') {
    selectedPlayerId.value = id;
    pendingAction.value = null;
    freeThrowOpen.value = true;
    return;
  }
  if (pendingAction.value) {
    if (inFlight) return;
    selectedPlayerId.value = id;
    await commit(lg, pendingAction.value);
    return;
  }
  selectedPlayerId.value = selectedPlayerId.value === id ? null : id;
}

export async function onActionTap(type: EventType, lg: LiveGame): Promise<void> {
  if (side.value === 'THEM' || TEAM_ONLY.has(type) || selectedPlayerId.value) {
    if (inFlight) return;
    const ok = await commit(lg, type);
    if (!ok && side.value === 'US' && !TEAM_ONLY.has(type) && selectedPlayerId.value) pendingAction.value = type; // il tap successivo ritenta
    return;
  }
  pendingAction.value = pendingAction.value === type ? null : type;
}
