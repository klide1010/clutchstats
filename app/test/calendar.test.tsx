import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, screen, cleanup, waitFor } from '@testing-library/preact';
import { resetDb } from '../src/db';
import { ensureTeam } from '../src/state/team';
import { createGame, games, setResult, updateGame } from '../src/state/games';
import { eventsRepo } from '../src/db';
import { opponentsRepo } from '../src/db';
import { Calendar, calendarTab } from '../src/pages/Calendar';

beforeEach(async () => { await resetDb(); games.value = []; calendarTab.value = 'todo'; await ensureTeam(); });
afterEach(cleanup);

async function seed() {
  await opponentsRepo.put({ id: 'o1', name: 'Basket Verdi', shortName: 'VER', roster: [] });
  await opponentsRepo.put({ id: 'o2', name: 'Polisportiva Blu', shortName: 'BLU', roster: [] });
  const a = await createGame({ opponentId: 'o1', date: '2026-10-01T18:00:00.000Z', home: true, useClock: false });
  await createGame({ opponentId: 'o2', date: '2026-12-01T18:00:00.000Z', home: false, useClock: false, friendly: true });
  await setResult(a.id, 61, 58);
}

it('tab "Da giocare" e "Giocate" al posto di un elenco unico', async () => {
  await seed();
  render(<Calendar />);
  await screen.findByRole('tab', { name: 'Da giocare (1)' });
  expect(await screen.findByText(/Polisportiva Blu/)).toBeTruthy();
  expect(screen.getByText('Amichevole')).toBeTruthy();
  expect(screen.queryByText(/Basket Verdi/)).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: 'Giocate (1)' }));
  expect(screen.getByText(/Basket Verdi/)).toBeTruthy();
  expect(screen.queryByText(/Polisportiva Blu/)).toBeNull();
  await screen.findByText('61–58');
});

it('la matita segna il solo risultato e l\'amichevole', async () => {
  await seed();
  render(<Calendar />);
  await screen.findByText(/Polisportiva Blu/);
  fireEvent.click(screen.getByRole('button', { name: 'Modifica' }));
  fireEvent.input(screen.getByLabelText('Noi'), { target: { value: '70' } });
  fireEvent.input(screen.getByLabelText('Loro'), { target: { value: '65' } });
  fireEvent.click(screen.getByLabelText(/Amichevole/));
  fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
  await waitFor(() => expect(games.value.find((g) => g.opponentId === 'o2')).toMatchObject({ status: 'CLOSED', scoreUs: 70, scoreThem: 65, friendly: false }));
});

async function closedWithStats() {
  await opponentsRepo.put({ id: 'o3', name: 'Stats Team', shortName: 'STA', roster: [] });
  const g = await createGame({ opponentId: 'o3', date: '2026-10-05T18:00:00.000Z', home: true, useClock: false });
  await updateGame(g.id, { status: 'CLOSED', currentPeriod: 1 });
  await eventsRepo.put({ id: 'x1', gameId: g.id, seq: 1, period: 1, side: 'US', type: 'SHOT_2', made: true, playerId: 'p', createdAt: 1 });
  return g;
}

it('partita giocata con statistiche: Modifica scrive il risultato solo dopo la conferma di perdere le statistiche', async () => {
  const g = await closedWithStats();
  calendarTab.value = 'played';
  render(<Calendar />);
  await screen.findByText(/Stats Team/);
  fireEvent.click(screen.getByRole('button', { name: 'Modifica' }));
  expect(screen.queryByLabelText(/Amichevole/)).toBeNull(); // solo il punteggio
  fireEvent.input(screen.getByLabelText('Noi'), { target: { value: '55' } });
  fireEvent.input(screen.getByLabelText('Loro'), { target: { value: '50' } });
  const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
  fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
  await waitFor(() => expect(ask).toHaveBeenCalled());
  expect(String(ask.mock.calls[0][0])).toMatch(/statistiche/);
  expect(games.value.find((x) => x.id === g.id)!.scoreUs).toBeUndefined();
  ask.mockReturnValue(true);
  fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
  await waitFor(() => expect(games.value.find((x) => x.id === g.id)).toMatchObject({ status: 'CLOSED', scoreUs: 55, scoreThem: 50 }));
  ask.mockRestore();
});

it('partita giocata: pulsante Riapri', async () => {
  const g = await closedWithStats();
  calendarTab.value = 'played';
  render(<Calendar />);
  await screen.findByText(/Stats Team/);
  const ask = vi.spyOn(window, 'confirm').mockReturnValue(true);
  fireEvent.click(screen.getByRole('button', { name: 'Riapri partita' }));
  await waitFor(() => expect(games.value.find((x) => x.id === g.id)!.status).toBe('LIVE'));
  ask.mockRestore();
});

it('riga partita: risultato con lettera a destra e azioni nella riga sotto', async () => {
  await seed();
  calendarTab.value = 'played';
  const { container } = render(<Calendar />);
  await screen.findByText('61–58');
  const row = container.querySelector('li.game-row')!;
  expect(row.querySelector('.game-score .result-badge.won')).not.toBeNull();
  const actions = row.querySelector('.game-actions')!;
  expect(actions.querySelectorAll('button')).toHaveLength(3); // riapri, modifica, cestino
});
