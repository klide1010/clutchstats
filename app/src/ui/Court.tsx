import type { GameEvent } from '@bkstats/shared';
import { courtLogo, courtPalette, courtStyle } from '../state/courtStyle';
import { myTeam } from '../state/team';

/** Logo di riserva se la squadra non ne ha uno (quello dei Fiore Outlanders, in public/). */
const DEFAULT_LOGO = '/logo-team.png';

interface Props {
  onTap?: (x: number, y: number) => void;
  /** Trascinamento orizzontale sul campo (es. per passare da Noi a Loro): 'left' o 'right'. Non registra il tiro. */
  onSwipe?: (dir: 'left' | 'right') => void;
  shots?: GameEvent[];
  class?: string;
}

/** Linea del tiro libero: 5,80 m dalla linea di fondo → 58 nel viewBox. */
export const FT_LINE_Y = 58;

/** Posizione nel viewBox di un tiro: coordinate registrate, oppure la lunetta per i liberi (con un piccolo scarto per non sovrapporli). */
export function shotPosition(s: GameEvent): [number, number] | null {
  if (s.type === 'FREE_THROW') {
    const jitter = ((s.seq % 7) - 3) * 1.6;
    return [75 + jitter, FT_LINE_Y];
  }
  if (s.x === undefined || s.y === undefined) return null;
  return [s.x * 150, s.y * 140];
}

/** Mezzo campo FIBA, viewBox in decimetri (150 × 140), canestro in alto. */
/** Spostamento minimo (px) perché un trascinamento conti come swipe e non come tocco. */
export const SWIPE_MIN_PX = 50;

/** Swipe orizzontale: abbastanza lungo e più orizzontale che verticale. */
export function swipeDirection(dx: number, dy: number): 'left' | 'right' | null {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return null;
  return dx < 0 ? 'left' : 'right';
}

let touchStart: { x: number; y: number } | null = null;
let swipedAt = 0;

export function Court({ onTap, onSwipe, shots, class: cls }: Props) {
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touchStart = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (!touchStart || !t || !onSwipe) { touchStart = null; return; }
    const dir = swipeDirection(t.clientX - touchStart.x, t.clientY - touchStart.y);
    touchStart = null;
    if (dir) { swipedAt = Date.now(); e.preventDefault(); onSwipe(dir); }
  };
  const handle = (e: MouseEvent) => {
    if (!onTap) return;
    // Il browser può mandare un click anche dopo uno swipe: non è un tiro.
    if (Date.now() - swipedAt < 500) return;
    const svg = e.currentTarget as SVGSVGElement;
    let x: number;
    let y: number;
    const ctm = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
    if (ctm && typeof svg.createSVGPoint === 'function') {
      // Mappa il tap nelle coordinate del viewBox (gestisce i bordi vuoti del "meet").
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const p = pt.matrixTransform(ctm.inverse());
      x = p.x / 150;
      y = p.y / 140;
    } else {
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      x = (e.clientX - rect.left) / rect.width;
      y = (e.clientY - rect.top) / rect.height;
    }
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    onTap(Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000);
  };
  const style = courtStyle.value;
  const pal = style === 'plain' ? null : courtPalette(style, myTeam.value?.color ?? '#7B3FBF');
  const pid = pal ? `pq-${style}-${pal.floor.slice(1)}` : '';
  const logo = pal && courtLogo.value ? myTeam.value?.logoUrl || DEFAULT_LOGO : null;
  const svgStyle = pal ? `--court-line:${pal.line};--court-rim:${pal.rim}` : undefined;
  return (
    <svg class={`court${pal ? ' court-wood' : ''}${cls ? ' ' + cls : ''}`} viewBox="0 0 150 140" preserveAspectRatio="xMidYMid meet" onClick={handle}
      style={svgStyle} onTouchStart={onSwipe ? onTouchStart : undefined} onTouchEnd={onSwipe ? onTouchEnd : undefined}>
      {pal && (
        <defs>
          {/* Doghe del parquet in verticale (verso il canestro), sfalsate. */}
          <pattern id={pid} patternUnits="userSpaceOnUse" width="12" height="48">
            <rect x="0" y="0" width="4" height="30" fill={pal.planks[0]} />
            <rect x="0" y="30" width="4" height="18" fill={pal.planks[1]} />
            <rect x="4" y="0" width="4" height="12" fill={pal.planks[2]} />
            <rect x="4" y="12" width="4" height="36" fill={pal.planks[0]} />
            <rect x="8" y="0" width="4" height="22" fill={pal.planks[1]} />
            <rect x="8" y="22" width="4" height="26" fill={pal.planks[2]} />
            <path d="M 4 0 V 48 M 8 0 V 48 M 0 30 H 4 M 4 12 H 8 M 8 22 H 12" stroke="#000" stroke-opacity="0.12" stroke-width="0.15" fill="none" />
          </pattern>
          <clipPath id={`${pid}-logo`}><circle cx="75" cy="58" r="17.5" /></clipPath>
        </defs>
      )}
      <rect x="0" y="0" width="150" height="140" class="court-floor" style={pal ? `fill:url(#${pid})` : undefined} />
      {pal && <rect x="50.5" y="0" width="49" height="58" fill={pal.paint} fill-opacity={style === 'wood' ? 0.85 : 1} />}
      {/* Logo in trasparenza nel cerchio del tiro libero, sotto linee e tiri. */}
      {logo && <image href={logo} x="57.5" y="40.5" width="35" height="35" opacity="0.24" clip-path={`url(#${pid}-logo)`} preserveAspectRatio="xMidYMid slice" />}
      {/* area dei 3 secondi */}
      <rect x="50.5" y="0" width="49" height="58" class="court-line" />
      <circle cx="75" cy="58" r="18" class="court-line" />
      {/* linea da 3 punti */}
      <path d="M 9 0 L 9 29.9 A 67.5 67.5 0 0 0 141 29.9 L 141 0" class="court-line" />
      {/* semicerchio no sfondamento */}
      <path d="M 62.5 15.75 A 12.5 12.5 0 0 0 87.5 15.75" class="court-line" />
      {/* tabellone e canestro */}
      <line x1="66" y1="12" x2="84" y2="12" class="court-board" />
      <circle cx="75" cy="15.75" r="2.25" class="court-rim" />
      {/* metà campo */}
      <path d="M 57 140 A 18 18 0 0 1 93 140" class="court-line" />
      {shots?.map((s) => {
        const pos = shotPosition(s);
        if (!pos) return null;
        const [cx, cy] = pos;
        const ft = s.type === 'FREE_THROW';
        const r = ft ? 2.2 : 3;
        const cls = (s.made ? 'shot-made' : 'shot-missed') + (ft ? ' shot-ft' : '');
        if (s.made) return <circle key={s.id} cx={cx} cy={cy} r={r} class={cls} data-cy={cy} />;
        const d = `M ${cx - r} ${cy - r} L ${cx + r} ${cy + r} M ${cx + r} ${cy - r} L ${cx - r} ${cy + r}`;
        // Sul parquet la X ha un contorno chiaro sotto, per staccarsi dal legno e dal colore squadra.
        return pal ? (
          <g key={s.id}><path d={d} class="shot-halo" /><path d={d} class={cls} data-cy={cy} /></g>
        ) : (
          <path key={s.id} d={d} class={cls} data-cy={cy} />
        );
      })}
    </svg>
  );
}
