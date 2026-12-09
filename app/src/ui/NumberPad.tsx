import { useState } from 'preact/hooks';
import { Icon } from './Icon';

interface Props {
  title?: string;
  /** Numeri già presenti: OK li seleziona senza duplicarli. */
  existing?: number[];
  onConfirm: (n: number) => void;
  onClose: () => void;
}

/** Tastierino per il numero di maglia: solo cifre (al massimo 2), niente tastiera di testo del telefono. */
export function NumberPad({ title = 'Numero di maglia', existing = [], onConfirm, onClose }: Props) {
  const [value, setValue] = useState('');
  const press = (d: string) => setValue((v) => (v.length >= 2 ? v : v === '0' ? d : v + d));
  const back = () => setValue((v) => v.slice(0, -1));
  const ok = () => { if (value !== '') onConfirm(Number(value)); };
  const known = value !== '' && existing.indexOf(Number(value)) >= 0;
  return (
    <div class="popup-backdrop number-pad-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="popup number-pad" role="dialog" aria-label={title}>
        <strong class="card-title">{title}</strong>
        <div class="number-pad-display" aria-live="polite">{value === '' ? <span class="muted">#</span> : `#${value}`}</div>
        {known && <span class="muted" style="text-align:center">Già nell'elenco: viene selezionato</span>}
        <div class="number-pad-keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} class="btn number-key" onClick={() => press(d)}>{d}</button>)}
          <button class="btn number-key" aria-label="Cancella" onClick={back} disabled={value === ''}><Icon name="back" size={22} /></button>
          <button class="btn number-key" onClick={() => press('0')}>0</button>
          <button class="btn btn-primary number-key" aria-label="OK" onClick={ok} disabled={value === ''}><Icon name="check" size={22} /></button>
        </div>
        <button class="btn btn-block" onClick={onClose}>Annulla</button>
      </div>
    </div>
  );
}
