/* Esquema das propriedades. O inspetor, a personalização e a timeline são montados a partir daqui.
   `refaz` marca o que exige reconstruir o objeto; `fixo` marca o que não faz sentido animar. */
import { MATERIAIS, TEXTURAS, propsMaterial } from './materiais.js';

export const num = (id, rot, padrao, min, max, passo = 0.01, x = {}) => ({ id, rot, tipo: 'num', padrao, min, max, passo, ...x });
export const cor = (id, rot, padrao, x = {}) => ({ id, rot, tipo: 'cor', padrao, ...x });
export const opc = (id, rot, padrao, op, x = {}) => ({ id, rot, tipo: 'opcao', padrao, op: Array.isArray(op) ? op : Object.entries(op), fixo: true, ...x });
export const sim = (id, rot, padrao, x = {}) => ({ id, rot, tipo: 'sim', padrao, fixo: true, ...x });
export const txt = (id, rot, padrao, x = {}) => ({ id, rot, tipo: 'texto', padrao, fixo: true, refaz: true, ...x });
export const mid = (id, rot, aceita, x = {}) => ({ id, rot, tipo: 'midia', padrao: '', aceita, fixo: true, refaz: true, ...x });
export const grupo = (g, cs) => cs.map(c => ({ ...c, g }));

export const TRANSFORMAR = grupo('Transformar', [
  num('x', 'Posição X', 0, -200, 200), num('y', 'Posição Y', 0, -200, 200), num('z', 'Posição Z', 0, -400, 400),
  num('rx', 'Rotação X', 0, -3600, 3600, 0.5), num('ry', 'Rotação Y', 0, -3600, 3600, 0.5), num('rz', 'Rotação Z', 0, -3600, 3600, 0.5),
  num('e', 'Escala', 1, 0, 100), num('ex', 'Escala X', 1, 0, 50), num('ey', 'Escala Y', 1, 0, 50), num('ez', 'Escala Z', 1, 0, 50), num('op', 'Opacidade', 1, 0, 1),
]);
export const MATERIAL = grupo('Material', [
  { id: 'mat', rot: 'Predefinição', tipo: 'material', padrao: 'plastico', fixo: true }, cor('cor', 'Cor', '@a'), cor('cor2', 'Cor do padrão', '#000000'),
  num('metal', 'Metálico', 0, 0, 1), num('rug', 'Aspereza', 0.5, 0, 1), num('env', 'Reflexo do ambiente', 1, 0, 5), num('verniz', 'Verniz', 0, 0, 1),
  num('trans', 'Transparência de vidro', 0, 0, 1), num('ior', 'Refração', 1.5, 1, 2.33), num('esp', 'Espessura do vidro', 1, 0, 10, 0.05), num('disp', 'Dispersão', 0, 0, 20, 0.1), num('irid', 'Iridescência', 0, 0, 1),
  num('emis', 'Luz própria', 0, 0, 20, 0.05), cor('corEmis', 'Cor da luz', '#ffffff'), num('sheen', 'Brilho de tecido', 0, 0, 1),
  opc('tex', 'Padrão', '', TEXTURAS, { refaz: true }), num('texEsc', 'Escala do padrão', 1, 0.05, 60, 0.05), num('relevo', 'Relevo', 0, 0, 1),
]);
export const DEFORMAR = grupo('Deformar', [
  num('liquido', 'Líquido', 0, 0, 2), num('liqEsc', 'Líquido: escala', 1.4, 0.1, 8), num('liqVel', 'Líquido: velocidade', 0.4, 0, 4),
  num('onda', 'Onda', 0, 0, 3), num('ondaFreq', 'Onda: frequência', 2, 0.1, 20, 0.05), num('ondaVel', 'Onda: velocidade', 1, -10, 10, 0.05),
  num('torcao', 'Torção (graus)', 0, -720, 720, 1), num('dobra', 'Dobra (graus)', 0, -180, 180, 1),
  num('explosao', 'Explosão', 0, 0, 3), num('expRaio', 'Explosão: alcance', 2, 0, 20, 0.05), num('cacos', 'Explosão: pedaços', 60, 4, 400, 1, { refaz: true, fixo: true }),
  num('glitch', 'Glitch', 0, 0, 2), num('dissolver', 'Dissolver', 0, 0, 1),
]);
const CAMPOS_MAT = new Set(MATERIAL.map(c => c.id));

/* Registro dos tipos de camada, preenchido pelos módulos de elementos. */
export const TIPOS = {};
/** def: { rot, g (grupo na biblioteca), campos, material?, deforma?, sombra?, criar(k) } */
export function tipo(id, def) {
  const campos = [...(def.campos || []), ...(def.d2 || def.semTransf ? [] : def.soPos ? TRANSFORMAR.slice(0, 3) : TRANSFORMAR), ...(def.material ? MATERIAL.map(c => (c.id === 'mat' ? { ...c, padrao: def.material } : c)) : []), ...(def.deforma ? DEFORMAR : []),
    ...(def.sombra ? grupo('Sombra', [sim('sombra', 'Projeta sombra', true), sim('recebe', 'Recebe sombra', true)]) : [])];
  TIPOS[id] = { ...def, campos, porId: new Map(campos.map(c => [c.id, c])), padrao: Object.fromEntries(campos.map(c => [c.id, c.padrao])), refaz: campos.filter(c => c.refaz).map(c => c.id) };
}
/** Valores completos de uma camada: padrão do tipo, predefinição do material e o que o usuário mudou. */
export function completar(c) {
  const d = TIPOS[c.tipo]; if (!d) return { ...c.props };
  if (!d.material) return { ...d.padrao, ...c.props };
  const pm = propsMaterial(c.props.mat || d.material);
  return { ...d.padrao, ...pm, ...c.props };
}
export const campoDe = (camada, prop) => TIPOS[camada.tipo]?.porId.get(prop);
/** Troca a predefinição de material e apaga os ajustes que eram da anterior. */
export function trocarMaterial(camada, mat) { for (const k of CAMPOS_MAT) if (!camada.trilhas[k]) delete camada.props[k]; camada.props.mat = mat; }
export { MATERIAIS, CAMPOS_MAT };
