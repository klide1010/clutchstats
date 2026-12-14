import { signal } from '@preact/signals';
import { isResultOnly, newId, type Game } from '@bkstats/shared';
import { eventsRepo, gamesRepo, meta } from '../db';
import { ensureTeam } from './team';
import type { GameProposal } from '../model/ics';

export const games = signal<Game[]>([]);

export interface CreateGameInput {
  opponentId: string;
  date: string;
  home: boolean;
  competition?: string;
  venue?: string;
  useClock: boolean;
  periodLengthMin?: number;
  source?: 'MANUAL' | 'ICS';
  icsUid?: string;
  friendly?: boolean;
}

export async function loadGames(): Promise<void> {
  const list = await gamesRepo.all();
  list.sort((a, b) => a.date.localeCompare(b.date));
  games.value = list;
}

export async function defaultPeriodLengthMin(): Promise<number> {
  return (await meta.get<number>('defaultPeriodLengthMin')) ?? 10;
}

export async function createGame(input: CreateGameInput): Promise<Game> {
  const team = await ensureTeam();
  const game = await gamesRepo.put({
    id: newId(),
    teamId: team.id,
    opponentId: input.opponentId,
    date: input.date,
    home: input.home,
    competition: input.competition,
    venue: input.venue,
    status: 'SCHEDULED',
    useClock: input.useClock,
    periodLengthMin: input.periodLengthMin ?? (await defaultPeriodLengthMin()),
    periodsRegulation: 4,
    currentPeriod: 0,
    source: input.source ?? 'MANUAL',
    icsUid: input.icsUid,
    starters: [],
    ...(input.friendly ? { friendly: true } : {}),
  });
  await loadGames();
  return game;
}

export async function updateGame(id: string, patch: Partial<Game>): Promise<Game | undefined> {
  const existing = await gamesRepo.get(id);
  if (!existing) return undefined;
  const saved = await gamesRepo.put({ ...existing, ...patch, id });
  await loadGames();
  return saved;
}

/** Solo risultato: la partita diventa chiusa con il punteggio scritto a mano, senza statistiche. */
export async function setResult(id: string, us: number, them: number): Promise<Game | undefined> {
  return updateGame(id, { status: 'CLOSED', scoreUs: us, scoreThem: them });
}

/** Toglie il risultato scritto a mano: la partita torna da giocare. */
export async function clearResult(id: string): Promise<Game | undefined> {
  const existing = await gamesRepo.get(id);
  if (!existing) return undefined;
  const { scoreUs: _u, scoreThem: _t, ...rest } = existing;
  const saved = await gamesRepo.put({ ...rest, status: 'SCHEDULED' });
  await loadGames();
  return saved;
}

/** Azioni registrate (inizio e fine periodo esclusi): 0 vuol dire partita mai iniziata davvero (0-0). */
export async function gameActionCount(id: string): Promise<number> {
  return (await eventsRepo.byGame(id)).filter((e) => !e.deleted && e.type !== 'PERIOD_START' && e.type !== 'PERIOD_END').length;
}

/** Tiene solo il risultato: cancella tutte le azioni (la cancellazione si propaga con la sync) e chiude la partita col punteggio scritto. */
export async function replaceWithResult(id: string, us: number, them: number): Promise<Game | undefined> {
  for (const e of await eventsRepo.byGame(id)) if (!e.deleted) await eventsRepo.softDelete(e.id);
  return updateGame(id, { status: 'CLOSED', scoreUs: us, scoreThem: them, currentPeriod: 0 });
}

/** Riapre una partita giocata: con statistiche torna in corso, col solo risultato torna da giocare (risultato tolto). */
export async function reopenGame(id: string): Promise<Game | undefined> {
  const g = await gamesRepo.get(id);
  if (!g) return undefined;
  return isResultOnly(g) ? clearResult(id) : updateGame(id, { status: 'LIVE' });
}

export async function removeGame(id: string): Promise<void> {
  await gamesRepo.softDelete(id);
  await loadGames();
}

/** Importa le proposte: aggiorna la partita con lo stesso icsUid, altrimenti la crea. */
export async function importProposals(
  proposals: GameProposal[],
  opponentIdByUid: Record<string, string>,
  useClock: boolean,
): Promise<{ created: number; updated: number }> {
  const all = await gamesRepo.all(true);
  let created = 0;
  let updated = 0;
  for (const p of proposals) {
    const opponentId = opponentIdByUid[p.icsUid];
    if (!opponentId) continue;
    const existing = all.find((g) => g.icsUid === p.icsUid);
    if (existing) {
      await gamesRepo.put({ ...existing, date: p.date, venue: p.venue, opponentId, home: p.home, deleted: false });
      updated++;
    } else {
      await createGame({ opponentId, date: p.date, home: p.home, venue: p.venue, useClock, source: 'ICS', icsUid: p.icsUid });
      created++;
    }
  }
  await loadGames();
  return { created, updated };
}
