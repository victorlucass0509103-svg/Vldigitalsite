/* Registro dos templates e as peças que eles dividem.
   T(id, categoria, nome, descrição, { dur, pal, f: formato, capa: instante da miniatura }, monta) */
import { CENARIOS, poeira } from './cenarios.js';

export const CATEGORIAS = ['Full Commercials', '3D Typography', 'Logo Reveal', 'Liquid Glass', 'Chrome & Metal', 'Abstract 3D', 'Product Advertising', 'Cinematic Titles', 'Kinetic Typography', 'Sci-Fi HUD', 'Cyberpunk', 'Space Animation', 'Particle Effects', 'Isometric Worlds', 'Social Media Motion', 'Corporate Motion', 'Luxury Branding'];
export const MODELOS = [];
export const T = (id, cat, nome, desc, op, faz) => MODELOS.push({ id, cat, nome, desc, dur: op.dur || 6, formato: op.f || 'h', capa: op.capa ?? (op.dur || 6) * 0.6, pal: op.pal || {}, faz });
export const cena = (k, id, o = {}) => { CENARIOS[id].faz(k, { sem: true, ...o }); if (o.fora) k.comp.camadas = k.comp.camadas.filter(c => !o.fora.includes(c.nome)); if (o.amb) Object.assign(k.comp.camadas.find(c => c.tipo === 'ambiente').props, o.amb); };
/* Peças recorrentes. */
export const linha2 = (k, texto, o = {}, tr = {}, ex = {}) => k.poe('texto2d', o.nome || 'Linha de apoio', { texto, tam: 42, py: 30, larg: 80, fonte: 'manrope', anEstilo: 'mascara', anUni: 'palavra', anSobra: 1.2, ...o, nome: undefined }, { an: [[1.4, 0], [2.4, 1, 'none']], ...tr }, ex);
export const botao = (k, texto, o = {}, t0 = 2) => k.poe('texto2d', 'Botão', { texto, tam: 44, py: 34, fonte: 'manrope', fita: true, corFita: '@a', cor: '@f', corDest: '@f', cantoF: 60, folga: 34, anEstilo: 'surgir', anUni: 'tudo', ...o }, { an: [[t0, 0], [t0 + 0.7, 1, 'power2.out']], esc: [[t0, 0.7], [t0 + 0.8, 1, 'back.out(2)']] }, { mods: [['pulsar', { amp: 0.02, vel: 0.8 }]] });
export const amb = (k, o, t) => k.amb({ vinheta: 0.35, bloom: 0.35, ...o }, t);
export const chave = (k, o = {}) => k.luz('Luz principal', { tipoLuz: 'direcional', int: 2.2, x: -5, y: 7, z: 6, sombra: true, ...o });

export { poeira };
