import type { Midia } from './tipos.ts';

const mapas = new WeakMap<Midia[], Map<string, Midia>>();
export function mapaMidias(ms: Midia[]): Map<string, Midia> {
  let m = mapas.get(ms);
  if (!m || m.size !== ms.length) { m = new Map(ms.map((x) => [x.id, x])); mapas.set(ms, m); }
  return m;
}
