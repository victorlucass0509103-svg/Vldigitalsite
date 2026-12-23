/* Biblioteca de elementos: tudo é gerado pelo motor e entra na composição com um clique, sem arquivos externos. */
import '../motor/elementos.js';
import '../motor/mundos.js';
import '../motor/objetos.js';
import '../motor/camada2d.js';
import '../motor/palco.js';
import { GEOS } from '../motor/geometria.js';
import { PARTICULAS } from '../motor/particulas.js';
import { HUDS } from '../motor/hud.js';
import { TIPOS, completar } from '../motor/esquema.js';
import { Animador } from '../motor/animador.js';
import { novaCamada } from '../motor/composicao.js';

const pares = o => (Array.isArray(o) ? o.map(([k, r]) => [k, Array.isArray(r) ? r[0] : r]) : Object.entries(o).map(([k, r]) => [k, Array.isArray(r) ? r[0] : r?.rot || r]));
export const ELEMENTOS = [];
const E = (g, id, rot, tipo, props = {}, x = {}) => ELEMENTOS.push({ id, g, rot, tipo, props, ...x });
const opcoes = (tipo, campo) => TIPOS[tipo].porId.get(campo).op;

/* Formas 3D: o material muda por família para o painel já mostrar variedade. */
const MAT_G = { Básicas: { mat: 'plastico', cor: '@a' }, Geométricas: { mat: 'cromo' }, Orgânicas: { mat: 'cromoIris' }, Abstratas: { mat: 'perola' }, Símbolos: { mat: 'inflavel', cor: '@b' }, Arquitetura: { mat: 'ceramica' } };
const MAT_ID = { anel: { mat: 'plastico', cor: '@a', rx: 52 }, disco: { mat: 'plastico', cor: '@a', rx: 58 }, hexagono: { mat: 'cromo', rx: 34, ry: 18 }, flor: { mat: 'cromoIris', rx: 56 }, mobius: { mat: 'iridescente', rx: 38, ry: 24 }, ondas: { mat: 'veludo', cor: '@b', rx: -58, e: 0.5 }, coluna: { mat: 'marmore', e: 0.55 }, pedestal: { mat: 'ceramica', rx: 16 }, helice: { mat: 'cromo' }, cubo: { mat: 'plastico', cor: '@a', rx: 18, ry: 30 }, bolha: { mat: 'vidroLiquido', liquido: 0.35 }, moeda: { mat: 'ouro', ry: 28 }, estrela: { mat: 'ouro' }, coracao: { mat: 'inflavel', cor: '@c' }, nuvem: { mat: 'argila', cor: '#f4f6fb' }, cristal: { mat: 'gelo' }, pedra: { mat: 'pedra' }, gaiola: { mat: 'ouro' }, aro: { mat: 'neon', corEmis: '@a', emis: 3 }, engrenagem: { mat: 'aco' }, fita: { mat: 'iridescente' }, dna: { mat: 'plastico', cor: '@a' } };
for (const [id, d] of Object.entries(GEOS)) E('Formas 3D', 'geo-' + id, d.rot, 'forma', { geo: id, ...(MAT_ID[id] || MAT_G[d.g]) }, { sub: d.g });
/* Conjuntos: a mesma forma repetida em arranjos. */
[['anel', 'Coroa de esferas', { geo: 'esfera', clones: 'circulo', cn: 14, clRaio: 2.2, mat: 'cromo' }, 0.34], ['grade', 'Mosaico de cubos', { geo: 'cubo', clones: 'grade', cn: 9, cny: 1, cnz: 9, clEsp: 2.3, clOnda: 0.9, clCor: 1, mat: 'plastico', cor: '@a' }, 0.26], ['esfera', 'Esfera de cristais', { geo: 'octaedro', clones: 'esfera', cn: 90, clRaio: 6, mat: 'cromoIris' }, 0.24], ['espiral', 'Escada em espiral', { geo: 'cubo', clones: 'espiral', cn: 26, clRaio: 3, clEsp: 0.5, mat: 'degrade' }, 0.36], ['caos', 'Nuvem de fragmentos', { geo: 'pedra', clones: 'caos', cn: 60, clRaio: 8, clVar: 0.9, clGiro: 1, mat: 'pedra' }, 0.2]].forEach(([id, rot, p, k]) => E('Estruturas', 'conj-' + id, rot, 'forma', p, { k }));
[['tubos', 'Tubos industriais', 'canos', { cn: 10, area: 8 }], ['gotas', 'Metal líquido', 'metabolas', { mat: 'cromo' }], ['gotasv', 'Gotas de vidro', 'metabolas', { mat: 'vidroLiquido' }], ['medusa', 'Água-viva', 'aguaViva', {}], ['tanque', 'Tanque de laboratório', 'tanque', {}]].forEach(([id, rot, t, p]) => E('Estruturas', 'est-' + id, rot, t, p, id === 'tubos' ? { fixo: true } : {}));

/* Texto extrudado e texto 2D: estilos prontos. */
export const ESTILOS_3D = [['Chrome', 'CHROME', { fonte: 'unbounded', mat: 'cromo' }], ['Ouro', 'LUXO', { fonte: 'cinzel', mat: 'ouro', prof: 0.24 }], ['Neon', 'Neon', { fonte: 'pacifico', mat: 'neon', corEmis: '@a', emis: 3.4, prof: 0.1 }], ['Vidro líquido', 'Vidro', { fonte: 'inter-tight', mat: 'vidroLiquido', inflar: 0.05 }], ['Inflado', 'POP!', { fonte: 'unbounded', mat: 'inflavel', cor: '@c', prof: 0.36, chanfro: 0.14, inflar: 0.06 }], ['Bloco', 'BLOCO', { fonte: 'archivo-black', mat: 'plasticoFosco', cor: '@t', lado: 'cor', corLado: '@a', prof: 1.5, chanfro: 0.01 }],
  ['Sci-fi', 'ORION', { fonte: 'michroma', mat: 'titanio', prof: 0.16 }], ['Holograma', 'HOLO', { fonte: 'orbitron', mat: 'holograma', cor: '@a', prof: 0.14 }], ['Brasa', 'FOGO', { fonte: 'anton', mat: 'brasa', prof: 0.4 }], ['Iridescente', 'Pérola', { fonte: 'syne', mat: 'cromoIris' }], ['Mármore', 'ROMA', { fonte: 'cinzel', mat: 'marmore', prof: 0.4 }], ['Editorial', 'Ensaio', { fonte: 'playfair', mat: 'ceramica', cor: '@t', prof: 0.14 }]];
ESTILOS_3D.forEach(([rot, texto, p], i) => E('Letras 3D', 'txt3-' + i, rot, 'texto3d', { texto, tam: 1.7, larg: 9, anEstilo: 'girarX', ...p }, { trilhas: { an: [[0.2, 0], [1.6, 1, 'none']] } }));
E('Letras 3D', 'logo3', 'Logo 3D da marca', 'logo3d', { mat: 'cromo' }); ['cromo', 'ouro', 'inflavel'].forEach((m, i) => E('Letras 3D', 'letra-' + m, ['Letra A em cromo', 'Número 1 em ouro', 'Símbolo % inflado'][i], 'texto3d', { texto: 'A1%'[i], fonte: ['archivo-black', 'playfair', 'unbounded'][i], mat: m, tam: 3, prof: 0.5, larg: 9 }));
export const ESTILOS_2D = [['Título', 'Seu título aqui', { tam: 150, fonte: 'inter-tight', anEstilo: 'mascara', anUni: 'palavra' }], ['Título condensado', 'IMPACTO', { tam: 260, fonte: 'anton', anEstilo: 'carimbo', anUni: 'palavra' }], ['Título elegante', 'Elegância', { tam: 180, fonte: 'playfair', anEstilo: 'surgir' }], ['Título largo', 'Futuro', { tam: 150, fonte: 'unbounded', anEstilo: 'subir' }], ['Subtítulo', 'Uma frase que completa a ideia', { tam: 52, fonte: 'manrope', py: 24, anEstilo: 'mascara', anUni: 'palavra' }], ['Legenda técnica', 'sistema pronto', { tam: 34, fonte: 'jetbrains-mono', py: 38, cor: '@a', anEstilo: 'digitar' }],
  ['Botão', 'Saiba mais', { tam: 46, fonte: 'manrope', py: 32, fita: true, corFita: '@a', cor: '@f', cantoF: 60, folga: 34, anEstilo: 'surgir', anUni: 'tudo' }], ['Marca-texto', 'novidade', { tam: 120, fonte: 'archivo-black', fita: true, corFita: '@c', cor: '@f', rot: -3, anEstilo: 'subir' }], ['Contorno', 'CONTORNO', { tam: 200, fonte: 'anton', cheio: false, contorno: 4, corCont: '@a' }], ['Letreiro', 'aberto', { tam: 180, fonte: 'pacifico', cor: '@c', brilho2: 40, anEstilo: 'surgir', anUni: 'tudo' }], ['Repetição', 'ECO', { tam: 220, fonte: 'anton', eco: 3, ecoY: 190 }], ['Contador', '{n}%', { tam: 260, fonte: 'unbounded', num: 100, anEstilo: 'nenhum' }, { num: [[0, 0], [1.8, 100, 'power3.out']] }]];
ESTILOS_2D.forEach(([rot, texto, p, tr], i) => E('Texto 2D', 'txt2-' + i, rot, 'texto2d', { texto, ...p }, { trilhas: tr || { an: [[0.2, 0], [1.3, 1, 'none']] } }));

pares(opcoes('linha', 'via')).forEach(([k, r]) => E('Linhas luminosas', 'via-' + k, r, 'linha', { via: k, cn: ['laco', 'onda', 'orbita', 'infinito'].includes(k) ? 5 : 1, espL: 0.026 }));
E('Portais', 'portal', 'Portal de energia', 'portal'); E('Portais', 'portal6', 'Portal turbulento', 'portal', { braco: 6, vel: 1.8, c1: '@c', c2: '@a' }); E('Portais', 'halo', 'Halo de neon', 'forma', { geo: 'aro', g1: 0.012, mat: 'neon', corEmis: '@a', emis: 4 }, { k: 1.7 }); E('Portais', 'energia', 'Anel de energia', 'particulas', { modo: 'anel', n: 2600, tam: 0.035 }); E('Portais', 'cortina', 'Raios de luz', 'cortina', {}, { fixo: true }); E('Portais', 'arco', 'Arco de entrada', 'forma', { geo: 'arco', mat: 'neon', corEmis: '@b', emis: 2 }, { k: 1.6 });
const N_PART = { galaxia: 5200, vortice: 2600, esfera: 3200, explosao: 900, faiscas: 260, chuva: 1200, neve: 700, bolhas: 220, velocidade: 900, ondas: 3600, anel: 2600, texto: 5200, poeira: 500 };
Object.entries(PARTICULAS).forEach(([k, r]) => E('Partículas', 'part-' + k, r, 'particulas', { modo: k, n: N_PART[k] || 800, ...(k === 'texto' ? { texto: 'MOTION', tam: 0.03 } : {}), ...(['chuva', 'faiscas', 'velocidade'].includes(k) ? { formaP: 'risco' } : k === 'bolhas' ? { formaP: 'bolha', tam: 0.16 } : {}) }, { fixo: !['esfera', 'galaxia', 'vortice', 'anel', 'texto', 'explosao'].includes(k), trilhas: k === 'texto' ? { prog: [[0, 0], [1.8, 1, 'power2.inOut']] } : k === 'explosao' ? { prog: [[0.2, 0], [2.4, 1, 'expo.out']] } : {} }));
[['terra', { p1: '#1b4f8f', p2: '#3f7d3a', p3: '#8a7350', nuvens: 0.6, luzes: 1 }], ['gasoso', { p1: '#b8744a', p2: '#f1d6ab', p3: '#7c4a3c', aneis: true, corAt: '#ffd0a0' }], ['lava', { p1: '#1a0d0a', p2: '#ff5a1f', p3: '#ffb347', corAt: '#ff7a3d' }], ['gelo', { p1: '#8fc7e8', p2: '#eaf7ff', p3: '#4d86b8', corAt: '#bfe6ff' }], ['lua', { p1: '#63636b', p2: '#c4c1ba', atm: 0 }], ['digital', { p1: '#05121c', p2: '#2fe0f5', p3: '#8b5cf6' }]].forEach(([k, p]) => E('Planetas', 'mundo-' + k, pares(opcoes('planeta', 'mundo')).find(o => o[0] === k)[1], 'planeta', { mundo: k, ...p }, { k: 1.3 }));
pares(HUDS).forEach(([k, r]) => E('Painéis holográficos', 'holo-' + k, r, 'painel', { hud: k, titulo: k === 'dados' ? 'Sistema' : k === 'alerta' ? 'Atenção' : '', larguraP: ['anel', 'radar', 'mira', 'relogio'].includes(k) ? 2.4 : 3.2, alturaP: ['anel', 'radar', 'mira', 'relogio'].includes(k) ? 2.4 : 2 }));
pares(opcoes('produto', 'modelo')).forEach(([k, r]) => E('Produtos', 'prod-' + k, r, 'produto', { modelo: k, rotulo: 'AURORA', subR: 'edição especial', corR: '#ffffff', ...({ perfume: { mat: 'vidro' }, lata: { mat: 'pintura', cor: '@a' }, cartao: { mat: 'pintura', cor: '@b', rotulo: 'AURORA' }, sacola: { mat: 'plasticoFosco', cor: '@a' }, xicara: { mat: 'ceramica', corR: '#111216' }, garrafa: { mat: 'titanio' }, caixa: { mat: 'plasticoFosco', cor: '@b' }, pote: { mat: 'ceramica', corR: '#111216' }, frasco: { mat: 'plastico', cor: '@a' }, tubo: { mat: 'plastico', cor: '@c' } })[k] }, { k: 1.25 }));
pares(opcoes('dispositivo', 'aparelho')).forEach(([k, r]) => E('Aparelhos', 'disp-' + k, r, 'dispositivo', { aparelho: k, tela: k === 'celular' ? 'app' : 'painel' }, { k: 1.5 }));
[['chao', 'Piso espelhado', 'chao', { reflexo: 0.9, borrar: 0.2 }], ['chaog', 'Piso com grade de luz', 'chao', { gradeI: 1.6 }], ['cidade', 'Cidade neon', 'cidade', {}], ['mini', 'Cidade em miniatura', 'miniCidade', {}], ['tunel', 'Túnel futurista', 'tunel', {}], ['sala', 'Sala de concreto', 'sala', { abertura: 'teto' }], ...pares(opcoes('terreno', 'solo')).map(([k, r]) => ['terr-' + k, 'Terreno: ' + r.toLowerCase(), 'terreno', { solo: k, ...({ areia: { c1: '#8a5a34', c2: '#e6b27a' }, rocha: { c1: '#2c2a2e', c2: '#7a7270' }, neve: { c1: '#9db6cf', c2: '#ffffff' }, mar: { c1: '#04283c', c2: '#3fb6d8' } })[k] }])].forEach(([id, rot, t, p]) => E('Cenário', 'cen-' + id, rot, t, p, { fixo: true }));
pares(opcoes('forma2d', 'forma')).forEach(([k, r]) => E('Formas 2D', 'f2-' + k, r, 'forma2d', { forma: k, ...(['linha', 'onda', 'cruz', 'rabisco'].includes(k) ? { traco: 14, corT: '@a', w: 620, h: 180 } : k === 'raios' ? { w: 2400, cor: '@b', op: 0.5 } : k === 'pontos' ? { w: 900, h: 500, cor: '@a' } : {}) }));
pares(HUDS).forEach(([k, r]) => E('Interface HUD', 'hud-' + k, r, 'hud', { hud: k, w: ['anel', 'radar', 'mira', 'relogio'].includes(k) ? 460 : 620, h: ['anel', 'radar', 'mira', 'relogio'].includes(k) ? 460 : 380, titulo: k === 'dados' ? 'Sistema' : '' }));
pares(opcoes('transicao', 'estilo')).forEach(([k, r]) => E('Transições', 'tr-' + k, r, 'transicao', { estilo: k }, { dur: 1.4, trilhas: { prog: [[0, 0], [0.7, 1, 'none'], [1.4, 2, 'none']] } }));
[['foco', 'Refletor', { tipoLuz: 'foco', int: 4, x: -4, y: 5, z: 6, sombra: true }], ['feixe', 'Refletor com feixe', { tipoLuz: 'foco', int: 5, x: -3, y: 7, z: 1, ang: 16, feixe: 1.4, cor: '@a' }], ['sol', 'Sol', { tipoLuz: 'direcional', int: 2.4, x: -5, y: 7, z: 5, sombra: true }], ['ponto', 'Lâmpada', { tipoLuz: 'ponto', int: 3, y: 2, z: 2, queda: 1.6, cor: '@b' }], ['amb', 'Luz ambiente', { tipoLuz: 'ambiente', int: 0.8 }]].forEach(([id, r, p]) => E('Luzes', 'luz-' + id, r, 'luz', p, { relativo: true }));
/** As 12 cenas 2D do Modo rápido, como camadas. Só existem com os scripts clássicos carregados. */
export const cenas2d = () => Object.entries(globalThis.Cenas || {}).map(([k, d]) => ({ id: 'c2-' + k, g: 'Cenas 2D prontas', rot: d.nome || d.rot || k, tipo: 'cena2d', props: { cena: { tipo: k, dados: {} } }, dur: d.dur || 3 }));

/** Onde a câmera está em t: posição, mira e altura visível na mira. */
export function cameraEm(comp, t) {
  const itens = new Animador(comp, c => { const v = completar(c); for (const k in c.porFormato) if (c.porFormato[k][comp.formato] !== undefined) v[k] = c.porFormato[k][comp.formato]; return v; }).avaliar(t), i = itens.filter(q => q.c.tipo === 'camera' && q.dentro).at(-1);
  if (!i) return { c: null, pos: [0, 0, 12], alvo: [0, 0, 0], dist: 12, altura: 7.6 };
  const { v } = i; let x = v.x, z = v.z; if (v.orbita) { const a = v.orbita * Math.PI / 180, dx = x - v.ax, dz = z - v.az; x = v.ax + dx * Math.cos(a) + dz * Math.sin(a); z = v.az - dx * Math.sin(a) + dz * Math.cos(a); }
  const pos = [x, v.y, z], alvo = [v.ax, v.ay, v.az], dist = Math.hypot(...pos.map((q, j) => q - alvo[j])) || 1;
  return { c: i.c, v, pos, alvo, dist, altura: v.tipoCam === 'orto' ? v.tamO : 2 * dist * Math.tan(v.fov * Math.PI / 360) };
}
export function nomeUnico(comp, nome) { const usados = new Set(comp.camadas.map(c => c.nome)); if (!usados.has(nome)) return nome; let i = 2; while (usados.has(`${nome} ${i}`)) i++; return `${nome} ${i}`; }
/** Acrescenta um elemento à composição: na mira da câmera e em tamanho visível. */
export function inserir(comp, item, t = 0) {
  const d = TIPOS[item.tipo], props = structuredClone(item.props || {}), D = comp.duracao, ini = item.dur ? Math.max(0, Math.min(t, D - 0.2)) : 0, fim = item.dur ? Math.min(D, ini + item.dur) : D;
  if (!d.d2 && !d.semTransf && !item.fixo && item.tipo !== 'camera') {
    const cam = cameraEm(comp, t), u = cam.altura / 7.6, [ax, ay, az] = cam.alvo;
    if (item.relativo) { props.x = ax + (props.x || 0) * u; props.y = ay + (props.y || 0) * u; props.z = az + (props.z || 0) * u; props.ax = ax; props.ay = ay; props.az = az; }
    else {
      const ja = comp.camadas.filter(c => !TIPOS[c.tipo]?.d2 && !TIPOS[c.tipo]?.cenario && !TIPOS[c.tipo]?.semTransf && !['camera', 'luz', 'grupo', 'particulas'].includes(c.tipo) && Math.hypot((completar(c).x || 0) - ax, (completar(c).y || 0) - ay, (completar(c).z || 0) - az) < 0.9 * u).length;
      props.x = +(ax + (ja ? (ja % 2 ? 1 : -1) * Math.ceil(ja / 2) * 2.3 * u : 0)).toFixed(3); props.y = +(ay + (props.y || 0) * u).toFixed(3); props.z = +(az + (props.z || 0) * u).toFixed(3);
      if (item.tipo === 'texto3d') props.tam = +(props.tam * u).toFixed(2), props.larg = +((props.larg || 9) * u).toFixed(2); else props.e = +((item.k || 1.15) * u * (props.e || 1)).toFixed(3);
    }
  }
  const c = novaCamada(item.tipo, nomeUnico(comp, item.nome || item.rot), props, item.trilhas, { mods: item.mods || [], ini: +ini.toFixed(3), fim: +fim.toFixed(3) }); comp.camadas.push(c); return c;
}
export const GRUPOS_ELEM = [...new Set(ELEMENTOS.map(e => e.g))];
