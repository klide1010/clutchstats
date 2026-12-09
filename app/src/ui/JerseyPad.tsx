import { useState } from 'preact/hooks';
import { NumberPad } from './NumberPad';

interface Props {
  numbers: number[];
  selected: number | null;
  onSelect: (n: number | null) => void;
  allowCustom?: boolean;
}

export function JerseyPad({ numbers, selected, onSelect, allowCustom = true }: Props) {
  const [pad, setPad] = useState(false);
  const sorted = numbers.filter((n, i) => numbers.indexOf(n) === i).sort((a, b) => a - b);
  // Un numero scelto dal tastierino ma non ancora nell'elenco resta visibile finché è selezionato.
  if (selected !== null && sorted.indexOf(selected) < 0) { sorted.push(selected); sorted.sort((a, b) => a - b); }
  return (
    <div class="jersey-pad">
      <button class={`chip${selected === null ? ' active' : ''}`} onClick={() => onSelect(null)}>Squadra</button>
      {/* Subito dopo "Squadra", così è sempre a portata anche con tanti numeri. */}
      {allowCustom && <button class="chip chip-add" onClick={() => setPad(true)}>+ N.</button>}
      {sorted.map((n) => (
        <button key={n} class={`chip${selected === n ? ' active' : ''}`} onClick={() => onSelect(selected === n ? null : n)}>#{n}</button>
      ))}
      {pad && <NumberPad existing={sorted} onClose={() => setPad(false)} onConfirm={(n) => { setPad(false); onSelect(n); }} />}
    </div>
  );
}
