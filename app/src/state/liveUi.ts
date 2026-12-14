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
