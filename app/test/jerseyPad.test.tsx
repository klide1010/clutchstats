import { it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, screen, cleanup } from '@testing-library/preact';
import { JerseyPad } from '../src/ui/JerseyPad';

afterEach(cleanup);

it('"+ N." apre il tastierino numerico (solo cifre, max 2) e seleziona il numero', () => {
  const onSelect = vi.fn();
  render(<JerseyPad numbers={[12, 4]} selected={null} onSelect={onSelect} />);
  expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Squadra', '+ N.', '#4', '#12']);
  fireEvent.click(screen.getByText('+ N.'));
  expect(screen.getByRole('dialog', { name: 'Numero di maglia' })).toBeTruthy();
  expect((screen.getByRole('button', { name: 'OK' }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: '2' }));
  fireEvent.click(screen.getByRole('button', { name: '3' }));
  fireEvent.click(screen.getByRole('button', { name: '5' }));
  expect(screen.getByText('#23')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cancella' }));
  fireEvent.click(screen.getByRole('button', { name: '7' }));
  fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(onSelect).toHaveBeenCalledWith(27);
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('il numero selezionato resta visibile anche se non è ancora nell\'elenco', () => {
  render(<JerseyPad numbers={[4]} selected={31} onSelect={() => undefined} />);
  expect(screen.getByText('#31')).toBeTruthy();
});
