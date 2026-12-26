import type { PointerEvent as Ev } from 'react';
/** Arraste com mouse, caneta ou dedo. Só começa depois de alguns pixels, para o toque simples continuar sendo toque. */
export function arrastar(e: Ev, op: { mover: (dx: number, e: PointerEvent, dy: number) => void; soltar?: (moveu: boolean) => void; limiar?: number }) {
  if (e.button) return; const el = e.currentTarget as HTMLElement, x0 = e.clientX, y0 = e.clientY, id = e.pointerId; let moveu = false; try { el.setPointerCapture(id); } catch { /* ponteiro sintético */ }
  const m = (ev: PointerEvent) => { if (ev.pointerId !== id) return; const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!moveu && Math.hypot(dx, dy) < (op.limiar ?? 3)) return; moveu = true; op.mover(dx, ev, dy); };
  const f = (ev: PointerEvent) => { if (ev.pointerId !== id) return; el.removeEventListener('pointermove', m); el.removeEventListener('pointerup', f); el.removeEventListener('pointercancel', f); if (moveu) { const c = (x: Event) => { x.stopPropagation(); x.preventDefault(); }; el.addEventListener('click', c, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', c, { capture: true }), 60); } op.soltar?.(moveu); };
  el.addEventListener('pointermove', m); el.addEventListener('pointerup', f); el.addEventListener('pointercancel', f);
}
