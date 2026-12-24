/* Curadoria da biblioteca: o que aparece em destaque, para que cada template serve e como eles se agrupam.
   Os dados de aparência (cor, brilho, instante da capa) vêm de `dados/previas.json`, medidos nas capas de verdade. */
import PREVIAS from '../dados/previas.json';
import { MODELOS, CENAS, criarDeModelo } from './modelos.js';
import { completar } from '../motor/esquema.js';

export { PREVIAS };
export const todos = [...MODELOS, ...CENAS];
const porId = new Map(todos.map(m => [m.id, m])), achar = ids => ids.map(i => porId.get(i)).filter(Boolean);

/** Para que a pessoa quer o vídeo. `capa` é o template que ilustra o bloco. */
export const OBJETIVOS = [
  { id: 'site', rot: 'Divulgar um site', ic: 'janela', capa: 'ad-site' },
  { id: 'app', rot: 'Mostrar um aplicativo', ic: 'celular', capa: 'ad-agenda' },
  { id: 'produto', rot: 'Vender um produto', ic: 'sacola', capa: 'perfume-noir' },
  { id: 'oferta', rot: 'Anunciar uma oferta', ic: 'etiqueta', capa: 'ad-oferta' },
  { id: 'marca', rot: 'Abrir com a logo', ic: 'marca', capa: 'black-chrome-logo' },
  { id: 'redes', rot: 'Reels e Stories', ic: 'vertical', capa: 'reels-hook' },
  { id: 'novidade', rot: 'Contar uma novidade', ic: 'megafone', capa: 'update-app' },
  { id: 'resultado', rot: 'Mostrar resultados', ic: 'grafico', capa: 'kpi-growth' },
  { id: 'cinema', rot: 'Título de cinema', ic: 'cena', capa: 'epic-trailer' },
  { id: 'fundo', rot: 'Fundo em movimento', ic: 'ondas', capa: 'silk-ribbon' },
];
const USO = {
  site: 'ad-site ad-vendas quick-news app-showcase showreel server-stack', app: 'ad-agenda ad-app app-showcase quick-app phone-store chat-story update-app', produto: 'product-hero perfume-noir product-pedestal cold-can quick-shop phone-store ad-oferta',
  oferta: 'ad-oferta flash-sale story-promo quick-shop reels-hook word-slam', marca: 'black-chrome-logo particle-logo shatter-logo clean-logo chrome-rings gold-monogram warp-speed brand-film company-intro showreel',
  redes: 'ad-agenda ad-app chat-story ad-oferta antes-depois event-teaser reels-hook story-promo word-slam follow-card testimonial quick-app quick-shop flash-sale ad-servico product-pedestal phone-store', novidade: 'update-app quick-news company-intro milestones system-boot kinetic-stack letter-storm',
  resultado: 'case-sucesso kpi-growth counter-type milestones testimonial antes-depois', cinema: 'epic-trailer volumetric-title desert-title planet-rise galaxy-title forged brand-film neon-city-title orbit-system', fundo: 'silk-ribbon cube-wave morphing-core floating-shapes liquid-glass-title liquid-chrome particle-words galaxy-title',
};
const usoDe = new Map(); for (const [k, ids] of Object.entries(USO)) for (const i of ids.split(' ')) (usoDe.get(i) || usoDe.set(i, new Set()).get(i)).add(k);
/** Id do template que ilustra um objetivo; se o escolhido não existir, o primeiro da lista. */
export const capaDe = o => (porId.has(o.capa) ? o.capa : achar((USO[o.id] || '').split(' '))[0]?.id);
export const objetivosDe = m => usoDe.get(m.id) || new Set();
export const doObjetivo = id => { const o = achar((USO[id] || '').split(' ')); return id === 'fundo' ? [...o, ...CENAS] : o; };

/** Trilhos da página inicial, na ordem em que aparecem. */
export const COLECOES = [
  { id: 'comerciais', nome: 'Comerciais completos', nota: 'Várias cenas, cortes de câmera e chamada final. Troque os textos e exporte.', itens: () => MODELOS.filter(m => m.cat === 'Full Commercials'), sec: 'Full Commercials', grande: true },
  { id: 'redes', nome: 'Prontos para Reels e Stories', nota: 'Na vertical, com o texto grande e no lugar certo.', itens: () => doObjetivo('redes').filter(m => m.formato === 'v'), sec: 'uso:redes' },
  { id: 'marca', nome: 'Aberturas com a sua logo', nota: 'Envie a logo uma vez e ela entra em todas.', itens: () => doObjetivo('marca'), sec: 'uso:marca' },
  { id: 'produto', nome: 'Produto em destaque', nota: 'Pedestal, luz de estúdio e preço.', itens: () => doObjetivo('produto'), sec: 'uso:produto' },
  { id: 'cinema', nome: 'Com cara de cinema', nota: 'Luz, atmosfera e títulos que pedem silêncio.', itens: () => doObjetivo('cinema'), sec: 'uso:cinema' },
  { id: 'cenas', nome: 'Cenas cinematográficas', nota: 'Mundos prontos, com câmera, luz e movimento, à espera do seu conteúdo.', itens: () => CENAS, sec: 'cenas' },
];
/** Carrossel da página inicial. */
export const DESTAQUES = ['ad-site', 'liquid-chrome', 'ad-agenda', 'perfume-noir', 'neon-city-title', 'showreel'];
export const destaques = () => achar(DESTAQUES);
export const NOVOS = new Set(['ad-site', 'ad-agenda', 'ad-vendas', 'update-app', 'ad-app', 'chat-story', 'ad-oferta', 'showreel', 'brand-film', 'ad-servico', 'antes-depois', 'product-hero', 'case-sucesso', 'event-teaser']);
/* Ordem de “Destaques”: primeiro o que melhor mostra o estúdio, sem dois parecidos em sequência. */
const PRIMEIROS = ['ad-site', 'perfume-noir', 'ad-agenda', 'liquid-chrome', 'neon-city-title', 'ad-oferta', 'balloon-pop', 'showreel', 'prism-light', 'chat-story', 'epic-trailer', 'mini-city', 'product-hero', 'kinetic-stack', 'gold-monogram', 'ad-app', 'planet-rise', 'type-marquee', 'cold-can', 'holo-briefing', 'antes-depois', 'silk-ribbon', 'black-chrome-logo', 'product-pedestal'];
const peso = new Map(PRIMEIROS.map((id, i) => [id, i]));
export const ORDENS = { destaque: ['Destaques', (a, b) => (peso.get(a.id) ?? 99) - (peso.get(b.id) ?? 99)], novos: ['Mais novos', (a, b) => NOVOS.has(b.id) - NOVOS.has(a.id)], nome: ['Nome', (a, b) => a.nome.localeCompare(b.nome)], curtos: ['Mais curtos', (a, b) => a.dur - b.dur], longos: ['Mais longos', (a, b) => b.dur - a.dur] };

/* ---- o que há dentro de cada um ---- */
const cache = new WeakMap(), TELAS = new Set(['dispositivo', 'imagem']);
/** Resumo da composição: cenas, camadas e o que dá para trocar. Monta uma vez e guarda. */
export function infoDe(m) {
  let r = cache.get(m); if (r) return r; const c = m.comp || criarDeModelo(m), v = c.camadas.map(k => [k, completar(k)]), tem = f => v.some(([k, p]) => f(k, p));
  r = { camadas: c.camadas.length, cenas: Math.max(1, c.camadas.filter(k => k.tipo === 'camera').length), logo: tem((k, p) => (k.tipo === 'logo3d') || (k.tipo === 'imagem' && p.daMarca) || (k.tipo === 'particulas' && p.usarLogo)), tela: tem((k, p) => TELAS.has(k.tipo) && !p.daMarca), numero: tem(k => /\{n\}/.test(k.props.texto || '')), produto: tem(k => k.tipo === 'produto') };
  cache.set(m, r); return r;
}
/** Textos que mais aparecem, para experimentar antes de abrir. Cada um aponta a camada pela posição, que é sempre a mesma. */
export function textosDe(m, max = 3) {
  const c = m.comp || criarDeModelo(m), vistos = new Set();
  return c.camadas.map((k, i) => ({ i, k, v: completar(k) })).filter(({ k, v }) => ['texto3d', 'texto2d'].includes(k.tipo) || (k.tipo === 'particulas' && v.modo === 'texto' && !v.usarLogo) || (k.tipo === 'produto' && v.rotulo)).map(({ i, k, v }) => ({ i, campo: k.tipo === 'produto' ? 'rotulo' : 'texto', nome: k.tipo === 'produto' ? 'Nome no rótulo' : k.nome.replace(/[.:!]+$/, ''), valor: k.tipo === 'produto' ? v.rotulo : v.texto, ini: k.ini, peso: (k.tipo === 'texto3d' ? v.tam * 90 : k.tipo === 'texto2d' ? v.tam : 60) + (/t[ií]tulo|frase|palavra|gancho/i.test(k.nome) ? 120 : 0) + (/chamada|convite|assinatura/i.test(k.nome) ? 200 : 0) + Math.min(80, String(v.texto || '').length * 4) }))
    .filter(t => /\p{L}{2}|R\$/u.test(t.valor) && !/\{n[:}]/.test(t.valor) && !vistos.has(t.valor) && vistos.add(t.valor)).sort((a, b) => b.peso - a.peso).slice(0, max).sort((a, b) => a.ini - b.ini || a.i - b.i);
}

/* ---- aparência e filtros ---- */
export const CORES = { quente: ['Vermelho e laranja', '#ff5a36', [0, 11]], ouro: ['Amarelo e dourado', '#ffc247', [1, 2]], verde: ['Verde', '#2fd08a', [3, 4, 5]], azul: ['Azul e ciano', '#3d8bff', [6, 7]], violeta: ['Violeta', '#8b5cf6', [8, 9]], rosa: ['Rosa', '#ff5fa2', [10, 11]] };
export const TONS = { escuro: 'Escuro', claro: 'Claro', vivo: 'Colorido' };
export function tomDe(m) { const p = PREVIAS[m.id]; if (!p) return ''; return p.l > 0.62 && p.s < 0.42 ? 'claro' : p.l > 0.3 && p.s >= 0.3 ? 'vivo' : p.l < 0.42 ? 'escuro' : p.s > 0.3 ? 'vivo' : 'claro'; }
export const temCor = (m, c) => (PREVIAS[m.id]?.h || []).some(h => CORES[c][2].includes(h));
export const DURACOES = { curta: ['Até 5 s', d => d <= 5], media: ['6 a 8 s', d => d > 5 && d < 9], longa: ['9 s ou mais', d => d >= 9] };
export const COM = { logo: 'Com logo', tela: 'Com tela', numero: 'Com número' };
/** Aplica todos os filtros da tela a uma lista. */
export function filtrar(lista, f) { return lista.filter(m => (!f.fmt || m.formato === f.fmt) && (!f.tom || tomDe(m) === f.tom) && (!f.cor || temCor(m, f.cor)) && (!f.dur || DURACOES[f.dur][1](m.dur)) && [...f.com].every(k => infoDe(m)[k])); }

/* ---- busca em português ---- */
export const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const TERMOS = { 'Full Commercials': 'comercial completo propaganda anuncio campanha video varias cenas', '3D Typography': 'letras texto tipografia titulo palavra 3d', 'Logo Reveal': 'logo logotipo marca vinheta assinatura abertura', 'Liquid Glass': 'vidro liquido transparente cristal', 'Chrome & Metal': 'cromo metal aco ouro fogo', 'Abstract 3D': 'abstrato formas fundo textura', 'Product Advertising': 'produto oferta promocao desconto loja venda anuncio propaganda', 'Cinematic Titles': 'cinema filme trailer abertura titulo', 'Kinetic Typography': 'tipografia cinetica palavras texto frase', 'Sci-Fi HUD': 'ficcao cientifica tecnologia interface painel sistema', Cyberpunk: 'neon cidade futuro letreiro falha', 'Space Animation': 'espaco planeta galaxia universo estrelas', 'Particle Effects': 'particulas po brilho explosao', 'Isometric Worlds': 'isometrico miniatura cidade maquete', 'Social Media Motion': 'redes sociais instagram reels stories tiktok feed', 'Corporate Motion': 'empresa corporativo negocio numeros resultado grafico', 'Luxury Branding': 'luxo ouro joia perfume elegante marmore', 'Cinematic Scenes': 'cena cenario ambiente mundo estudio fundo' };
/* O que as pessoas digitam quando querem cada um, além do nome e da categoria. */
const PALAVRAS = {
  'ad-site': 'site pagina internet web landing page criacao de sites responsivo', 'ad-agenda': 'agendamento horario marcar consulta salao barbearia clinica estetica dentista', 'ad-vendas': 'pagina de vendas landing page curso infoproduto lancamento conversao', 'update-app': 'atualizacao versao nova novidades aplicativo app sistema',
  'ad-app': 'aplicativo app celular baixar download loja', 'chat-story': 'whatsapp conversa atendimento robo chatbot automacao mensagem inteligencia artificial', 'ad-oferta': 'produto oferta promocao desconto black friday liquidacao preco loja venda', 'antes-depois': 'antes e depois site antigo novo reforma redesign comparacao transformacao',
  showreel: 'portfolio reel agencia demonstracao trabalhos', 'brand-film': 'marca manifesto institucional historia luxo ouro cinema', 'product-hero': 'produto cosmetico beleza pele lancamento', 'case-sucesso': 'estudo de caso resultado cliente numeros crescimento grafico', 'event-teaser': 'evento festa show balada ingresso data convite', 'ad-servico': 'barbearia salao servico local bairro endereco tabela preco whatsapp agendar',
  'flash-sale': 'black friday liquidacao', 'story-promo': 'black friday liquidacao promocao desconto oferta', testimonial: 'depoimento avaliacao estrelas cliente', 'mini-city': 'bairro entrega delivery endereco imobiliaria', 'cold-can': 'bebida refrigerante cerveja verao', 'neon-sign': 'aberto bar restaurante letreiro', 'phone-store': 'loja virtual ecommerce aplicativo celular', 'quick-app': 'agendamento horario aplicativo celular',
  'quick-shop': 'produto loja preco', 'quick-news': 'site atualizacao novidade', 'server-stack': 'hospedagem nuvem servidor sistema', 'gold-celebration': 'aniversario parabens natal ano novo festa', 'marble-gold': 'joalheria casamento convite', milestones: 'historia linha do tempo anos', 'counter-type': 'numero contador clientes', 'app-showcase': 'aplicativo app celular', 'product-pedestal': 'cosmetico perfume beleza preco', 'reels-hook': 'gancho dica legenda',
};
const FMT = { h: 'horizontal youtube 16:9', v: 'vertical reels stories tiktok celular 9:16', q: 'quadrado feed 1:1', r: 'retrato feed 4:5' }, alvos = new WeakMap(), palavras = q => semAcento(q).split(/\s+/).filter(Boolean);
function alvoDe(m) {
  let alvo = alvos.get(m); if (!alvo) alvos.set(m, alvo = semAcento([m.nome, m.cat, m.desc, TERMOS[m.cat], FMT[m.formato], PALAVRAS[m.id], TONS[tomDe(m)], ...[...objetivosDe(m)].map(o => OBJETIVOS.find(x => x.id === o)?.rot), ...Object.entries(CORES).filter(([k]) => temCor(m, k)).map(([, c]) => c[0])].filter(Boolean).join(' ')));
  return alvo;
}
export const casaBusca = (m, q) => palavras(q).every(p => alvoDe(m).includes(p));
/** Procura em uma lista. Quando nada tem todas as palavras, devolve o que chega mais perto (“barbeiro” acha “barbearia”) e avisa em `aprox`. */
export function buscar(lista, q) {
  const certos = lista.filter(m => casaBusca(m, q)); if (certos.length) return { itens: certos, aprox: false };
  const ps = palavras(q).filter(p => p.length > 2), nota = m => ps.reduce((s, p) => s + (alvoDe(m).includes(p) ? 1 : p.length > 4 && alvoDe(m).includes(p.slice(0, Math.max(4, Math.ceil(p.length * 0.6)))) ? 0.6 : 0), 0), l = lista.map(m => [nota(m), m]).filter(x => x[0]), melhor = Math.max(0, ...l.map(x => x[0]));
  return { itens: l.filter(x => x[0] >= melhor - 0.01).map(x => x[1]), aprox: true };
}
/** Os que mais combinam com m: mesma finalidade, mesma categoria, mesmo formato e aparência próxima. */
export function parecidos(m, n = 6) { const ob = objetivosDe(m); return todos.filter(x => x.id !== m.id).map(x => { let p = x.cat === m.cat ? 3 : 0; for (const o of objetivosDe(x)) if (ob.has(o)) p += 2; if (x.formato === m.formato) p += 1; if (tomDe(x) === tomDe(m)) p += 1; return [p + (99 - (peso.get(x.id) ?? 99)) / 200, x]; }).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]); }
