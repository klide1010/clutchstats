import { it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/preact';
import { resetDb, meta } from '../src/db';
import { Court } from '../src/ui/Court';
import { courtStyle, courtLogo, initCourtStyle, setCourtStyle, setCourtLogo, courtPalette } from '../src/state/courtStyle';
import { myTeam } from '../src/state/team';
import { contrastRatio } from '../src/model/color';

beforeEach(async () => {
  await resetDb();
  courtStyle.value = 'plain'; courtLogo.value = true;
  myTeam.value = { id: 't', name: 'Fiore', shortName: 'FIO', color: '#7B3FBF', updatedAt: 1, deleted: false };
});
afterEach(cleanup);

const shots = [
  { id: 'a', gameId: 'g', seq: 1, period: 1, side: 'US' as const, type: 'SHOT_2' as const, made: true, x: 0.5, y: 0.2, createdAt: 1, updatedAt: 1, deleted: false },
  { id: 'b', gameId: 'g', seq: 2, period: 1, side: 'US' as const, type: 'SHOT_3' as const, made: false, x: 0.5, y: 0.7, createdAt: 1, updatedAt: 1, deleted: false },
];

it('campo semplice: nessun parquet né logo', () => {
  const { container } = render(<Court shots={shots} />);
  expect(container.querySelector('pattern')).toBeNull();
  expect(container.querySelector('image')).toBeNull();
});

it('parquet: pavimento a doghe, logo sotto i tiri, tiri sbagliati con contorno', () => {
  courtStyle.value = 'wood';
  const { container } = render(<Court shots={shots} />);
  const svg = container.querySelector('svg')!;
  expect(svg.classList.contains('court-wood')).toBe(true);
  expect(container.querySelector('pattern')).not.toBeNull();
  const img = container.querySelector('image')!;
  expect(img).not.toBeNull();
  // il logo viene prima dei tiri nel disegno, quindi sta sotto
  const all = Array.from(svg.querySelectorAll('*'));
  expect(all.indexOf(img)).toBeLessThan(all.indexOf(container.querySelector('.shot-made')!));
  expect(container.querySelectorAll('.shot-made')).toHaveLength(1);
  expect(container.querySelectorAll('.shot-missed')).toHaveLength(1);
  expect(container.querySelectorAll('.shot-halo')).toHaveLength(1);
});

it('logo disattivabile', () => {
  courtStyle.value = 'team';
  courtLogo.value = false;
  const { container } = render(<Court shots={shots} />);
  expect(container.querySelector('image')).toBeNull();
});

it('parquet colore squadra: linee sempre leggibili sul colore', () => {
  for (const c of ['#7B3FBF', '#FFFFFF', '#F6E05E', '#111111', '#2FBF71']) {
    const p = courtPalette('team', c);
    expect(contrastRatio(p.line, p.floor)).toBeGreaterThanOrEqual(3);
  }
});

it('la scelta si salva e si ricarica', async () => {
  await setCourtStyle('team');
  await setCourtLogo(false);
  courtStyle.value = 'plain'; courtLogo.value = true;
  await initCourtStyle();
  expect(courtStyle.value).toBe('team');
  expect(courtLogo.value).toBe(false);
  expect(await meta.get('courtStyle')).toBe('team');
});

it('il logo sta nel cerchio del tiro libero', () => {
  courtStyle.value = 'wood';
  const { container } = render(<Court />);
  const clip = container.querySelector('clipPath circle')!;
  expect(clip.getAttribute('cx')).toBe('75');
  expect(clip.getAttribute('cy')).toBe('58');
});
