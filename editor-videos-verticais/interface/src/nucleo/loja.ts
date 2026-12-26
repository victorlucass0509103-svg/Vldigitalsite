// Estado compartilhado: um objeto imutável e quem quiser ouvir as mudanças.
import { useRef, useSyncExternalStore } from 'react';

export class Loja<T extends object> {
  estado: T; private ouvintes = new Set<() => void>();
  constructor(inicial: T) { this.estado = inicial; }
  mudar(p: Partial<T> | ((e: T) => Partial<T>)) { this.estado = { ...this.estado, ...(typeof p === 'function' ? p(this.estado) : p) }; for (const o of [...this.ouvintes]) o(); }
  ouvir = (o: () => void) => { this.ouvintes.add(o); return () => { this.ouvintes.delete(o); }; };
}
export function raso<A>(a: A, b: A): boolean {
  if (Object.is(a, b)) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const x = Object.keys(a), y = Object.keys(b); return x.length === y.length && x.every((k) => Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}
export function criarUso<T extends object>(l: Loja<T>) {
  return function usar<R>(ler: (e: T) => R, igual: (a: R, b: R) => boolean = Object.is): R {
    const ant = useRef<{ r: R } | null>(null);
    return useSyncExternalStore(l.ouvir, () => { const r = ler(l.estado), a = ant.current; if (a && igual(a.r, r)) return a.r; ant.current = { r }; return r; });
  };
}
/** Acompanha uma consulta de tela, como a largura do celular. */
export function usarMedia(consulta: string): boolean { const m = matchMedia(consulta); return useSyncExternalStore((o) => { m.addEventListener('change', o); return () => m.removeEventListener('change', o); }, () => m.matches); }
export const ESTREITA = '(max-width: 899px)';
