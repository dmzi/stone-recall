import { t } from '../i18n';
import { h } from './dom';

/** Movement in px before a press counts as dragging, so scrolling past changes nothing. */
const DRAG_THRESHOLD = 4;

/** Slider with a lower and an upper handle. Both may sit on the same value. */
export function rangeSlider(
  label: string,
  range: { min: number; max: number },
  initial: [number, number],
  format: (low: number, high: number) => string,
  onInput: (low: number, high: number) => void,
): HTMLElement {
  const values: [number, number] = [...initial];
  const output = h('output', {});
  const selected = h('div', { class: 'selected' });
  const inputs = [t('minimum'), t('maximum')].map((name, i) => {
    const input = h('input', {
      type: 'range', min: range.min, max: range.max, value: values[i], 'aria-label': `${label}, ${name}`,
      oninput: () => set(i, Number(input.value)),
    });
    return input;
  });
  const track = h('div', { class: 'range' }, selected, ...inputs);

  function show(): void {
    const share = (value: number) => (value - range.min) / (range.max - range.min);
    inputs.forEach((input, i) => (input.value = String(values[i])));
    selected.style.left = `calc(${share(values[0])} * (100% - var(--thumb)))`;
    selected.style.right = `calc(${1 - share(values[1])} * (100% - var(--thumb)))`;
    output.textContent = format(...values);
  }

  /** Moves one handle, but never past the other. */
  function set(handle: number, value: number): void {
    const inRange = Math.min(range.max, Math.max(range.min, value));
    if (handle === 0) values[0] = Math.min(inRange, values[1]);
    else values[1] = Math.max(inRange, values[0]);
    show();
    onInput(...values);
  }

  function valueAt(clientX: number): number {
    const box = track.getBoundingClientRect();
    const thumb = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.5;
    const share = (clientX - box.left - thumb / 2) / (box.width - thumb);
    return range.min + share * (range.max - range.min);
  }

  track.addEventListener('pointerdown', (down) => {
    if (down.button !== 0) return;
    track.setPointerCapture(down.pointerId);
    const start = valueAt(down.clientX);
    let handle: number | undefined;

    const move = (event: PointerEvent) => {
      if (event.pointerId !== down.pointerId) return;
      const distance = event.clientX - down.clientX;
      if (handle === undefined) {
        if (event.type === 'pointermove' && Math.abs(distance) < DRAG_THRESHOLD) return;
        const toLow = Math.abs(start - values[0]);
        const toHigh = Math.abs(start - values[1]);
        // With both handles on one spot, the direction decides which one moves.
        if (toLow === toHigh) handle = (distance || start - values[0]) < 0 ? 0 : 1;
        else handle = toLow < toHigh ? 0 : 1;
        inputs[handle]!.focus({ preventScroll: true });
      }
      set(handle, Math.round(valueAt(event.clientX)));
    };
    const listeners = new AbortController();
    const { signal } = listeners;
    track.addEventListener('pointermove', move, { signal });
    track.addEventListener('pointerup', (event) => {
      move(event);
      listeners.abort();
    }, { signal });
    track.addEventListener('pointercancel', () => listeners.abort(), { signal });
  });

  show();
  return h('div', { class: 'card slider' }, h('span', {}, label, output), track);
}
