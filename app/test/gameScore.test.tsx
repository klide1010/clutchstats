import { it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/preact';
import { GameScore } from '../src/ui/GameScore';

afterEach(cleanup);

it('risultato con la lettera: V vittoria, P sconfitta, N pari', () => {
  const r = (us: number, them: number) => render(<GameScore score={{ us, them }} />).container;
  const won = r(70, 60);
  expect(won.textContent).toBe('70–60V');
  expect(won.querySelector('.result-badge.won')).not.toBeNull();
  cleanup();
  expect(r(50, 61).querySelector('.result-badge.lost')!.textContent).toBe('P');
  cleanup();
  expect(r(40, 40).querySelector('.result-badge.tie')!.textContent).toBe('N');
});

it('senza risultato: colonna vuota (per tenere allineato)', () => {
  const { container } = render(<GameScore />);
  expect(container.querySelector('.game-score')).not.toBeNull();
  expect(container.textContent).toBe('');
});
