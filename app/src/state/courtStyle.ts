import { signal } from '@preact/signals';
import { meta } from '../db';
import { contrastRatio, hexToRgb, rgbToHex, type Rgb } from '../model/color';

/** Grafica del campo: semplice (colori del tema), parquet naturale, parquet nel colore della squadra. */
export type CourtStyle = 'plain' | 'wood' | 'team';

export const courtStyle = signal<CourtStyle>('plain');
/** Logo della squadra in trasparenza a metà campo, sotto i tiri (solo con il parquet). */
export const courtLogo = signal(true);

export async function initCourtStyle(): Promise<void> {
  const s = await meta.get<CourtStyle>('courtStyle');
  courtStyle.value = s === 'wood' || s === 'team' ? s : 'plain';
  courtLogo.value = (await meta.get<boolean>('courtLogo')) !== false;
}

export async function setCourtStyle(s: CourtStyle): Promise<void> {
  courtStyle.value = s;
  await meta.set('courtStyle', s);
}

export async function setCourtLogo(on: boolean): Promise<void> {
  courtLogo.value = on;
  await meta.set('courtLogo', on);
}

export interface CourtPalette {
  floor: string;
  /** Tre tonalità per le doghe del parquet. */
  planks: [string, string, string];
  /** Area dei 3 secondi. */
  paint: string;
  line: string;
  rim: string;
}

const WHITE = '#FFFFFF';
const DARK = '#0F1F3D';

function mix(a: Rgb, b: Rgb, t: number): string {
  return rgbToHex([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
}

/** Colori del parquet. Con il colore squadra le linee sono bianche o blu notte, quella che si legge meglio sul pavimento. */
export function courtPalette(style: 'wood' | 'team', teamColor: string): CourtPalette {
  const team = hexToRgb(teamColor) ?? [123, 63, 191];
  if (style === 'wood') {
    return { floor: '#C8915A', planks: ['#BF8752', '#D19B65', '#C68D58'], paint: rgbToHex(team), line: WHITE, rim: '#F0862B' };
  }
  const floor = rgbToHex(team);
  const black: Rgb = [0, 0, 0];
  const white: Rgb = [255, 255, 255];
  const line = contrastRatio(WHITE, floor) >= contrastRatio(DARK, floor) ? WHITE : DARK;
  // Area dei 3 secondi un po' più scura (o più chiara se il colore è già scuro), le doghe appena diverse tra loro.
  const paint = line === WHITE ? mix(team, black, 0.25) : mix(team, black, 0.12);
  return { floor, planks: [mix(team, black, 0.04), mix(team, white, 0.04), mix(team, black, 0.09)], paint, line, rim: '#F0862B' };
}
