// Motor de animação 2D: tudo é desenhado por código, sem IA de vídeo.
const EMO = { feliz: 'Feliz', bravo: 'Bravo', surpreso: 'Surpreso', triste: 'Triste', desconfiado: 'Desconfiado', aliviado: 'Aliviado', neutro: 'Neutro' };
const POSE = { parado: 'Parado', apontando: 'Apontando', festejando: 'Braços para cima', segurando: 'Segurando o produto', pensando: 'Pensando', cintura: 'Mãos na cintura', carrinho: 'Apontando para baixo' };
const CAM = { parada: 'Parada', aproxima: 'Aproximando', closea: 'Close no personagem 1', closeb: 'Close no personagem 2', tremor: 'Tremor' };
const PROD = { nao: 'Não aparece', cena: 'Na cena', destaque: 'Gigante em destaque' };
const HAIR = { curto: 'Curto', topete: 'Topete', cacheado: 'Cacheado', longo: 'Longo', coque: 'Coque', careca: 'Careca', bone: 'Boné' };
const KINDS = { quarto: 'Quarto', sala: 'Sala', cozinha: 'Cozinha', banheiro: 'Banheiro', escritorio: 'Escritório', rua: 'Rua', destaque: 'Fundo de destaque' };
BUILTIN.cast = [
  { id: 'leo', name: 'Léo, o empolgado', skin: '#c98a5b', hair: 'topete', hairColor: '#2b1b14', shirt: '#ff8a1f', pants: '#27408b', glasses: 'não', beard: 'nenhum', size: 100 },
  { id: 'marta', name: 'Marta, a mãe', skin: '#e2ad83', hair: 'coque', hairColor: '#5a2d1a', shirt: '#7b4bd1', pants: '#33264f', glasses: 'não', beard: 'nenhum', size: 98 },
  { id: 'osvaldo', name: 'Osvaldo, o pai desconfiado', skin: '#d9a070', hair: 'careca', hairColor: '#6b6b6b', shirt: '#1f9d8b', pants: '#4a3a2c', glasses: 'sim', beard: 'bigode', size: 106 },
  { id: 'jurema', name: 'Vó Jurema', skin: '#8d5a3b', hair: 'cacheado', hairColor: '#d9d9de', shirt: '#e5484d', pants: '#5b2333', glasses: 'sim', beard: 'nenhum', size: 88 },
  { id: 'duda', name: 'Duda, a vizinha', skin: '#5f3a26', hair: 'longo', hairColor: '#17110f', shirt: '#ffd23f', pants: '#17624a', glasses: 'não', beard: 'nenhum', size: 97 },
  { id: 'beto', name: 'Beto, o vendedor', skin: '#f0c19a', hair: 'bone', hairColor: '#d8322f', shirt: '#2f7de1', pants: '#2a2f36', glasses: 'não', beard: 'barba', size: 102 }
];
BUILTIN.sets = [
  { id: 'quarto', name: 'Quarto', kind: 'quarto', wall: '#9ad7f5', floor: '#c98f5f', accent: '#ff8a1f' }, { id: 'sala', name: 'Sala', kind: 'sala', wall: '#ffd9a0', floor: '#a8623f', accent: '#1f9d8b' },
  { id: 'cozinha', name: 'Cozinha', kind: 'cozinha', wall: '#fff0b8', floor: '#d9d3c7', accent: '#e5484d' }, { id: 'banheiro', name: 'Banheiro', kind: 'banheiro', wall: '#c9f0ea', floor: '#8fb8c9', accent: '#2f7de1' },
  { id: 'escritorio', name: 'Escritório', kind: 'escritorio', wall: '#d8dcf5', floor: '#75809c', accent: '#7b4bd1' }, { id: 'rua', name: 'Rua', kind: 'rua', wall: '#8fdcff', floor: '#a9adb5', accent: '#ff8a1f' },
  { id: 'destaque', name: 'Fundo de destaque', kind: 'destaque', wall: '#7b2ff0', floor: '#5a16c4', accent: '#ffd23f' }
];
for (const x of BUILTIN.scripts) x.mode = 'real';
BUILTIN.scripts.push(
  { id: 'd-familia', mode: 'anim', name: 'Desenho: confusão em família', use: 'História engraçada em casa, com virada no fim', beats: 'gancho | 3 | Alguém reclama alto | Lá em casa, todo mundo reclamava: {dor}!\nproblema | 3 | Mostrar a confusão | E ninguém fazia nada.\nproblema | 3 | Tentativa que dá errado | Tentaram resolver na gambiarra. Piorou.\nvirada | 3 | O produto chega | Até que chegou o {produto}.\nprova | 3 | O desconfiado duvida | Olharam torto: isso aí funciona?\nsolucao | 4 | Mostrar como funciona | {solucao}.\nprova | 4 | Reação ao benefício | {beneficio}.\nvirada | 3 | Piada final: quem duvidou não larga | Agora quem duvidou não empresta para ninguém.\ncta | 3 | Carrinho | Toca no carrinho aqui embaixo.' },
  { id: 'd-vizinha', mode: 'anim', name: 'Desenho: a vizinha curiosa', use: 'Produtos de casa que dão vontade de mostrar', beats: 'gancho | 3 | A vizinha percebe algo diferente | A vizinha parou na porta e perguntou: o que é isso?\nproblema | 3 | Ela conta o problema dela | Na casa dela era sempre {dor}.\nsolucao | 4 | Apresentar o produto | Eu mostrei o {produto}.\nsolucao | 4 | Como funciona | {solucao}.\nprova | 3 | Ela fica de boca aberta | {beneficio}.\nvirada | 3 | Piada: ela tenta levar embora | Quando eu vi, ela já estava saindo com ele.\ncta | 3 | Carrinho | Pega o seu no carrinho.' },
  { id: 'd-duelo', mode: 'anim', name: 'Desenho: do jeito antigo', use: 'Comparar o jeito difícil com o prático', beats: 'gancho | 3 | Personagem sofrendo | Tem gente que ainda sofre com {dor}.\nproblema | 3 | O jeito difícil | Faz força, perde tempo, e ainda se irrita.\nvirada | 2 | O outro personagem ri | Enquanto isso, do outro lado...\nsolucao | 4 | O jeito prático | {produto}: {solucao}.\nprova | 3 | Vantagem | {beneficio}.\ncta | 3 | Carrinho | Está no carrinho aqui embaixo.' }
);
FONTS.push('Archivo Black');
BUILTIN.visuals.push({ id: 'desenho', name: 'Desenho animado', font: 'Archivo Black', color: '#ffffff', hi: '#ffd23f', bg: '#2a1450', style: 'contorno', upper: 'sim', size: 80, pos: 72, motion: 'nenhum' });
SCHEMA.scripts.fields.splice(2, 0, ['mode', 'Formato', 'sel', { real: 'Fotos e vídeos reais', anim: 'Animação' }]);
SCHEMA.visuals.fields.find(f => f[0] === 'font')[3]['Archivo Black'] = 'Archivo Black';
SCHEMA.cast = { one: 'boneco', fields: [['name', 'Nome e jeito', 'text'], ['skin', 'Pele', 'color'], ['hair', 'Cabelo', 'sel', HAIR], ['hairColor', 'Cor do cabelo ou boné', 'color'], ['shirt', 'Camisa', 'color'], ['pants', 'Calça', 'color'], ['glasses', 'Óculos', 'sel', { 'não': 'Não', sim: 'Sim' }], ['beard', 'Barba', 'sel', { nenhum: 'Sem barba', bigode: 'Bigode', barba: 'Barba' }], ['voice', 'Voz no modo diálogo', 'sel', {}], ['size', 'Altura (%)', 'num', 'Entre 60 (criança) e 115 (alto)']] };
SCHEMA.sets = { one: 'cenário', fields: [['name', 'Nome', 'text'], ['kind', 'Ambiente', 'sel', KINDS], ['wall', 'Parede ou céu', 'color'], ['floor', 'Chão', 'color'], ['accent', 'Cor de destaque', 'color']] };

const INK = '#1c1526', hexOk = (s, d) => /^#[0-9a-f]{6}$/i.test(s || '') ? s : d;
const shade = (hex, k) => { const n = parseInt(hexOk(hex, '#888888').slice(1), 16); return '#' + [16, 8, 0].map(s => { const v = n >> s & 255; return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join(''); };
function box(c, x, y, w, h, f, r = 6, lw = 7) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
function oval(c, x, y, a, b, f, lw = 7) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fillStyle = f; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
function line(c, pts, col, lw) { c.beginPath(); c.moveTo(pts[0], pts[1]); pts.length > 4 ? c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]) : c.lineTo(pts[2], pts[3]); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); }

const FLOOR = 1060;
function drawSet(c, st, t) {
  const w = hexOk(st.wall, '#9ad7f5'), f = hexOk(st.floor, '#c98f5f'), a = hexOk(st.accent, '#ff8a1f'), k = st.kind;
  c.fillStyle = w; c.fillRect(-600, -600, 2300, 2900);
  if (k === 'destaque') {
    c.save(); c.translate(540, 900); c.rotate(t * .12); c.fillStyle = shade(w, .14); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-190, -2100); c.lineTo(190, -2100); c.fill(); } c.restore();
    c.fillStyle = f; c.fillRect(-600, 1200, 2300, 1400); oval(c, 540, 1235, 470, 70, a, 0); return;
  }
  c.fillStyle = f; c.fillRect(-600, FLOOR, 2300, 1500); c.strokeStyle = shade(f, -.16); c.lineWidth = 6;
  if (k === 'cozinha' || k === 'banheiro') { for (let i = -8; i < 20; i++) { c.beginPath(); c.moveTo(540 + (i - 6) * 120, FLOOR); c.lineTo(540 + (i - 6) * 420, 2300); c.stroke(); } for (const y of [1130, 1240, 1410, 1660, 2000]) { c.beginPath(); c.moveTo(-600, y); c.lineTo(1700, y); c.stroke(); } }
  else if (k !== 'rua') for (let i = -5; i < 6; i++) { c.beginPath(); c.moveTo(540 + i * 210, FLOOR); c.lineTo(540 + i * 520, 2300); c.stroke(); }
  if (k !== 'rua') { c.fillStyle = shade(w, .45); c.fillRect(-600, FLOOR - 34, 2300, 34); }
  const win = (x, y, s = 1) => { box(c, x, y, 270 * s, 290 * s, '#fff8ea', 8); box(c, x + 22, y + 22, 270 * s - 44, 290 * s - 44, '#5cc8ff', 4, 5); c.fillStyle = '#c9efff'; c.fillRect(x + 40, y + 40, 26, 290 * s - 80); line(c, [x + 135 * s, y + 22, x + 135 * s, y + 290 * s - 22], '#fff8ea', 14); };
  const pic = (x, y) => { box(c, x, y, 150, 120, '#fff8ea'); c.fillStyle = a; c.beginPath(); c.moveTo(x + 18, y + 100); c.lineTo(x + 62, y + 38); c.lineTo(x + 92, y + 78); c.lineTo(x + 108, y + 58); c.lineTo(x + 134, y + 100); c.fill(); };
  const plant = (x, y) => { for (const [dx, dy, r] of [[-45, -90, 48], [40, -100, 52], [0, -145, 58]]) oval(c, x + dx, y + dy, r, r, '#35a35c'); box(c, x - 50, y - 60, 100, 100, a, 12); };
  if (k === 'quarto') { win(620, 360); pic(330, 430); box(c, -60, 620, 60, 440, shade(f, -.3)); box(c, -40, 890, 460, 150, shade(f, -.2), 16); box(c, -40, 830, 460, 95, a, 26); box(c, -10, 780, 170, 80, '#fff', 30); box(c, 950, 460, 330, 610, shade(f, .12), 8); line(c, [1115, 470, 1115, 1060], INK, 6); oval(c, 1090, 770, 11, 11, a, 5); }
  if (k === 'sala') { win(120, 330); pic(560, 380); pic(760, 440); box(c, 330, 740, 560, 240, a, 50); box(c, 280, 850, 660, 170, shade(a, -.12), 40); for (const x of [330, 860]) box(c, x, 1010, 34, 60, INK, 4, 0); plant(1010, 1040); }
  if (k === 'cozinha') { win(400, 330); for (const x of [-60, 170, 730, 960]) box(c, x, 300, 215, 270, a, 10), oval(c, x + 185, 510, 9, 9, '#fff', 5); box(c, -80, 850, 1260, 210, shade(a, .15), 4); for (const x of [150, 380, 610, 840]) line(c, [x, 900, x, 1050], INK, 5); box(c, -100, 810, 1300, 52, '#f5f2ea', 8); box(c, 820, 690, 170, 118, '#aeb6bf', 14); line(c, [500, 810, 500, 700, 570, 730], '#8d97a3', 18); }
  if (k === 'banheiro') { c.strokeStyle = shade(w, -.1); c.lineWidth = 4; for (let y = 100; y < FLOOR; y += 120) { c.beginPath(); c.moveTo(-600, y); c.lineTo(1700, y); c.stroke(); } for (let x = -580; x < 1700; x += 160) { c.beginPath(); c.moveTo(x, -500); c.lineTo(x, FLOOR - 34); c.stroke(); } oval(c, 540, 480, 160, 190, '#e9fbff', 16); line(c, [470, 400, 420, 480], '#fff', 14); box(c, 300, 800, 480, 60, '#fff', 20); box(c, 350, 850, 380, 210, a, 8); line(c, [540, 800, 540, 720, 590, 745], '#8d97a3', 18); plant(110, 1040); }
  if (k === 'escritorio') { win(90, 330); for (const [i, h] of [120, 150, 105, 140, 125].entries()) box(c, 640 + i * 48, 560 - h, 44, h, [a, '#ffd23f', '#e5484d', '#35a35c', '#2f7de1'][i], 3, 5); box(c, 610, 560, 320, 26, shade(f, -.3), 4); box(c, 420, 840, 700, 38, '#e8b377', 6); for (const x of [450, 1060]) box(c, x, 878, 30, 185, '#c98f5f', 2); box(c, 720, 650, 240, 160, '#2b2f3a', 12); box(c, 738, 668, 204, 120, '#74d3ff', 4, 0); box(c, 825, 808, 30, 32, '#2b2f3a', 0); }
  if (k === 'rua') { oval(c, 860, 330, 85, 85, '#ffe26b', 0); for (const [x, y] of [[170, 360], [600, 250]]) for (const d of [-60, 0, 60]) oval(c, x + d + Math.sin(t * .4) * 18, y - (d ? 0 : 24), 62, 46, '#fff', 0); [[-60, 520, '#ffb7a1'], [230, 430, a], [560, 560, '#b7e37b'], [840, 470, '#c5a7ff']].forEach(([x, y, q]) => { box(c, x, y, 270, FLOOR - y, q); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(c, x + 40 + i * 110, y + 50 + j * 140, 75, 85, '#fff3bf', 4, 5); }); c.fillStyle = '#5b606c'; c.fillRect(-600, 1330, 2300, 900); c.fillStyle = '#fff'; for (let i = -2; i < 7; i++) c.fillRect(i * 240, 1590, 130, 22); }
}

// Boneco com os pés em (0,0) olhando para a direita. m = { emo, pose, talk 0..1, t, seed, hold }
function drawActor(c, a, m) {
  const sk = hexOk(a.skin, '#c98a5b'), hc = hexOk(a.hairColor, '#2b1b14'), sh = hexOk(a.shirt, '#ff8a1f'), pa = hexOk(a.pants, '#27408b'), t = m.t + m.seed * 1.7;
  const k = clamp(num(a.size) || 100, 50, 120) / 100, jump = m.pose === 'festejando' ? Math.abs(Math.sin(t * 7)) * 34 : 0, br = Math.sin(t * 2.6) * .009 + (m.talk > .4 ? Math.sin(t * 17) * .007 : 0);
  c.save(); c.scale(k, k); c.fillStyle = 'rgba(20,10,30,.22)'; c.beginPath(); c.ellipse(0, 6, 135 - jump, 24, 0, 0, 7); c.fill(); c.translate(0, -jump); c.scale(1 - br, 1 + br); c.lineJoin = 'round';
  const arm = (sx, sy, ex, ey, x, y, kind) => { line(c, [sx, sy, ex, ey, x, y], INK, 48); line(c, [sx, sy, ex, ey, x, y], sh, 34); if (kind) { const [dx, dy] = kind === 'down' ? [0, 48] : [50, -4]; line(c, [x, y, x + dx, y + dy], INK, 30); line(c, [x, y, x + dx, y + dy], sk, 17); } oval(c, x, y, 27, 27, sk); };
  const w = Math.sin(t * 6), P = { parado: [[-96, -330, -135, -250, -112, -172], [96, -330, 135, -250, 112, -172 + w * 4]], apontando: [[-96, -330, -160, -250, -88, -215], [96, -330, 160, -290, 212, -340 + w * 6, 'side']], festejando: [[-96, -330, -190, -380, -178, -520 + w * 18], [96, -330, 190, -380, 178, -520 - w * 18]], segurando: [[-96, -330, -135, -250, -112, -172], [96, -330, 165, -220, 190, -330 + w * 4]], pensando: [[-96, -330, -140, -215, 0, -225], [96, -330, 150, -230, 74, -392 + w * 3]], cintura: [[-96, -330, -205, -270, -96, -212], [96, -330, 205, -270, 96, -212]], carrinho: [[-96, -330, -160, -250, -88, -215], [96, -330, 185, -290, 170, -200 + w * 12, 'down']] }[m.pose] || [[-96, -330, -135, -250, -112, -172], [96, -330, 135, -250, 112, -172]];
  arm(...P[0]);
  if (a.hair === 'longo') { c.beginPath(); c.roundRect(-162, -620, 306, 330, [130, 130, 50, 50]); c.fillStyle = hc; c.fill(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); }
  if (a.hair === 'coque') oval(c, -14, -705, 58, 52, hc, 8);
  for (const s of [-1, 1]) { box(c, s * 46 - 30, -170, 60, 150, pa, 8, 8); c.beginPath(); c.roundRect(s * 46 - 32, -36, 84, 38, [24, 30, 8, 8]); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); }
  c.beginPath(); c.moveTo(-92, -375); c.quadraticCurveTo(0, -400, 92, -375); c.quadraticCurveTo(122, -270, 112, -148); c.quadraticCurveTo(0, -128, -112, -148); c.quadraticCurveTo(-122, -270, -92, -375); c.closePath(); c.fillStyle = sh; c.fill();
  c.save(); c.clip(); c.fillStyle = shade(sh, -.2); c.fillRect(-140, -400, 58, 280); c.restore(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
  // cabeça
  c.save(); c.translate(0, -505); c.rotate((m.talk > .4 ? Math.sin(t * 9) * .025 : 0) + (m.emo === 'triste' ? .07 : m.emo === 'desconfiado' ? -.06 : 0) + Math.sin(t * 1.9) * .012);
  oval(c, -140, 12, 26, 34, sk, 8); c.beginPath(); c.roundRect(-142, -148, 284, 290, 112); c.fillStyle = sk; c.fill(); c.save(); c.clip(); c.fillStyle = shade(sk, -.12); c.beginPath(); c.ellipse(-120, 20, 60, 190, 0, 0, 7); c.fill();
  if (a.beard === 'barba') { c.fillStyle = shade(a.hair === 'bone' ? '#5a3a22' : hc, .05); c.beginPath(); c.moveTo(-150, 20); c.quadraticCurveTo(20, 60, 150, 20); c.lineTo(150, 160); c.lineTo(-150, 160); c.fill(); }
  c.fillStyle = hc; if (a.hair === 'curto' || a.hair === 'longo' || a.hair === 'coque') { c.beginPath(); c.moveTo(-160, -160); c.lineTo(160, -160); c.lineTo(150, -62); c.quadraticCurveTo(70, -112, 10, -84); c.quadraticCurveTo(-80, -60, -118, 6); c.lineTo(-160, 6); c.fill(); } if (a.hair === 'topete') { c.fillRect(-160, -160, 320, 74); c.fillRect(-160, -160, 40, 150); } if (a.hair === 'careca') { c.fillRect(-160, -30, 40, 60); } c.restore();
  c.beginPath(); c.roundRect(-142, -148, 284, 290, 112); c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
  if (a.hair === 'topete') { c.beginPath(); c.moveTo(-122, -92); c.quadraticCurveTo(-150, -200, -20, -196); c.quadraticCurveTo(110, -240, 158, -150); c.quadraticCurveTo(110, -78, -122, -92); c.fillStyle = hc; c.fill(); c.stroke(); }
  if (a.hair === 'cacheado') { const q = [[-128, -58], [-116, -124], [-62, -164], [4, -176], [68, -160], [118, -112]]; q.forEach(([x, y]) => oval(c, x, y, 50, 50, hc, 8)); q.forEach(([x, y]) => oval(c, x, y, 45, 45, hc, 0)); }
  if (a.hair === 'bone') { c.beginPath(); c.moveTo(-146, -66); c.quadraticCurveTo(-140, -196, 0, -196); c.quadraticCurveTo(140, -196, 146, -66); c.closePath(); c.fillStyle = hc; c.fill(); c.stroke(); box(c, 50, -92, 176, 34, shade(hc, -.18), 16, 8); }
  // rosto
  const blink = (t % 3.1) < .13, e = m.emo, eyes = [[-28, 82], [-28, 82]], closed = blink || e === 'aliviado';
  for (const x of [-16, 84]) { if (closed) { c.beginPath(); c.arc(x, e === 'aliviado' ? -22 : -14, 24, e === 'aliviado' ? 3.5 : .35, e === 'aliviado' ? 5.9 : 2.8); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); } else { const ry = e === 'surpreso' ? 44 : e === 'desconfiado' ? 20 : 33; oval(c, x, -18, 29, ry, '#fff', 6); oval(c, x + 8, -16 + (e === 'triste' ? 8 : 0), e === 'surpreso' ? 9 : 12, e === 'desconfiado' ? 11 : e === 'surpreso' ? 9 : 14, INK, 0); } }
  const by = { bravo: [-78, -52, -52, -78], triste: [-58, -78, -78, -58], surpreso: [-94, -98, -98, -94], desconfiado: [-56, -46, -92, -84], feliz: [-72, -80, -80, -72] }[e] || [-68, -70, -70, -68]; line(c, [-44, by[0], 10, by[1]], INK, 13); line(c, [58, by[2], 112, by[3]], INK, 13);
  if (a.glasses === 'sim') { c.strokeStyle = '#3a2b52'; c.lineWidth = 9; for (const x of [-16, 84]) { c.beginPath(); c.arc(x, -16, 45, 0, 7); c.stroke(); } line(c, [29, -20, 39, -20], '#3a2b52', 9); line(c, [-61, -18, -132, -8], '#3a2b52', 9); }
  line(c, [42, 12, 62, 34, 38, 36], shade(sk, -.35), 8);
  if (e === 'feliz') for (const x of [-52, 118]) oval(c, x, 40, 18, 11, 'rgba(240,90,90,.35)', 0);
  const mx = 34, my = 82, op = m.talk; c.strokeStyle = INK; c.lineWidth = 8;
  if (op > .12 || e === 'surpreso') { const ry = e === 'surpreso' && op < .12 ? 24 : 10 + op * 30, rx = e === 'surpreso' ? 24 : 40; c.save(); c.beginPath(); c.ellipse(mx, my, rx, ry, 0, 0, 7); c.fillStyle = '#6b1524'; c.fill(); c.clip(); oval(c, mx, my + ry, rx * .8, ry * .7, '#ff7d86', 0); c.fillStyle = '#fff'; c.fillRect(mx - rx, my - ry - 2, rx * 2, Math.min(12, ry * .5)); c.restore(); c.beginPath(); c.ellipse(mx, my, rx, ry, 0, 0, 7); c.stroke(); }
  else { const q = { feliz: 34, aliviado: 28, bravo: -22, triste: -26, desconfiado: 0 }[e] ?? 10; line(c, [mx - 42, my - q * .3, mx, my + q, mx + 42, my - q * .3 - (e === 'desconfiado' ? 14 : 0)], INK, 9); }
  if (a.beard === 'bigode') { c.beginPath(); c.moveTo(mx - 62, 68); c.quadraticCurveTo(mx - 26, 34, mx, 50); c.quadraticCurveTo(mx + 26, 34, mx + 62, 68); c.quadraticCurveTo(mx + 26, 66, mx, 62); c.quadraticCurveTo(mx - 26, 66, mx - 62, 68); c.fillStyle = hc; c.fill(); c.lineWidth = 6; c.stroke(); }
  c.restore();
  if (e === 'bravo') { c.save(); c.translate(150, -665); c.rotate(Math.sin(t * 9) * .1); for (const r of [0, 1.57, 3.14, 4.71]) { c.save(); c.rotate(r); line(c, [8, 24, 10, 10, 24, 8], '#e5202b', 9); c.restore(); } c.restore(); }
  if (e === 'surpreso') for (const q of [-.5, 0, .5]) line(c, [Math.sin(q) * 190, -505 - Math.cos(q) * 205, Math.sin(q) * 225, -505 - Math.cos(q) * 245], INK, 10);
  if (e === 'triste') { const d = (t * 90) % 90; oval(c, 84, -478 + d, 10, 15, '#5cc8ff', 5); }
  m.hold?.(c, P[1][4], P[1][5]); arm(...P[1]); c.restore();
}

function drawProduct(c, im, x, base, hgt, maxW) { // im: canvas recortado, ou nada (caixa neutra)
  let w, q = hgt; if (im) { w = im.width / im.height * q; if (w > maxW) { q *= maxW / w; w = maxW; } c.drawImage(im, x - w / 2, base - q, w, q); return q; }
  w = Math.min(maxW, q); q = w; box(c, x - w / 2, base - q * .8, w, q * .8, '#e0a968', 8, 8); box(c, x - w * .56, base - q, w * 1.12, q * .26, '#c98a45', 8, 8); c.fillStyle = '#fff3bf'; c.fillRect(x - w * .09, base - q + 5, w * .18, q - 10); return q;
}
// Tira o fundo liso da foto do produto. Fundo com detalhes vira um cartão com moldura.
function cutout(im, on = true) {
  const mw = im.naturalWidth || im.videoWidth || im.width, mh = im.naturalHeight || im.videoHeight || im.height, k = Math.min(1, 700 / Math.max(mw, mh)), w = Math.max(2, Math.round(mw * k)), H2 = Math.max(2, Math.round(mh * k));
  const o = document.createElement('canvas'); o.width = w; o.height = H2; const c = o.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0, w, H2); const D = c.getImageData(0, 0, w, H2), d = D.data;
  const px = i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]], cs = [0, w - 1, (H2 - 1) * w, H2 * w - 1].map(px), alpha = cs.some(p => p[3] < 200), avg = [0, 1, 2].map(j => cs.reduce((s, p) => s + p[j], 0) / 4), flat = cs.every(p => Math.hypot(p[0] - avg[0], p[1] - avg[1], p[2] - avg[2]) < 26);
  if (!alpha && !(flat && on)) { const m = 14, f = document.createElement('canvas'); f.width = w + m * 2; f.height = H2 + m * 2; const g = f.getContext('2d'); g.fillStyle = INK; g.beginPath(); g.roundRect(0, 0, f.width, f.height, 34); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(6, 6, f.width - 12, f.height - 12, 28); g.fill(); g.beginPath(); g.roundRect(m, m, w, H2, 22); g.clip(); g.drawImage(o, m, m); return f; }
  if (!alpha) { const seen = new Uint8Array(w * H2), st = []; for (let x = 0; x < w; x++) st.push(x, (H2 - 1) * w + x); for (let y = 0; y < H2; y++) st.push(y * w, y * w + w - 1); while (st.length) { const i = st.pop(); if (seen[i]) continue; seen[i] = 1; const q = Math.hypot(d[i * 4] - avg[0], d[i * 4 + 1] - avg[1], d[i * 4 + 2] - avg[2]); if (q > 34) continue; d[i * 4 + 3] = 0; const x = i % w; if (x) st.push(i - 1); if (x < w - 1) st.push(i + 1); if (i >= w) st.push(i - w); if (i < (H2 - 1) * w) st.push(i + w); } c.putImageData(D, 0, 0); }
  let a = w, b = H2, e = 0, f = 0; for (let y = 0; y < H2; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; }
  if ((e - a) * (f - b) < w * H2 * .02) return cutout(im, false); // apagou quase tudo: usa a moldura
  const r = document.createElement('canvas'); r.width = e - a + 1; r.height = f - b + 1; r.getContext('2d').drawImage(o, -a, -b); return r;
}

const ease = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3), pop = x => x >= 1 ? 1 : 1 + 1.7 * Math.pow(x - 1, 3) + .7 * Math.pow(x - 1, 2);
// Preenche a direção de cena a partir do tipo, com variação previsível.
function stageOf(s, i, V, ids) {
  const [a, b] = [V.actorA || ids.cast[0], V.actorB ?? ids.cast[2] ?? ''], home = V.setId || ids.sets[0];
  const d = { gancho: ['bravo', 'festejando', 'surpreso', 'parado', 'nao', 'tremor', 'b'], problema: ['triste', 'pensando', 'bravo', 'cintura', 'nao', 'aproxima', 'a'], virada: ['surpreso', 'apontando', 'desconfiado', 'cintura', 'cena', 'aproxima', 'a'], solucao: ['feliz', 'segurando', 'surpreso', 'parado', 'cena', 'aproxima', 'a'], prova: ['feliz', 'apontando', i % 2 ? 'feliz' : 'desconfiado', i % 2 ? 'festejando' : 'pensando', 'cena', 'closeb', 'b'], oferta: ['feliz', 'apontando', 'surpreso', 'festejando', 'destaque', 'aproxima', 'a'], cta: ['feliz', 'carrinho', 'feliz', 'festejando', 'cena', 'parada', 'a'] }[s.type] || ['neutro', 'parado', 'neutro', 'parado', 'nao', 'parada', 'a'];
  const ok = (v, set, f) => Object.hasOwn(set, v) ? v : f, id = (v, xs, f) => v === '' || xs.includes(v) ? v : f;
  const o = { ...s, set: ids.sets.includes(s.set) ? s.set : s.type === 'cta' && ids.sets.includes('destaque') ? 'destaque' : home, a: id(s.a, ids.cast, a), b: id(s.b, ids.cast, b), ea: ok(s.ea, EMO, d[0]), pa: ok(s.pa, POSE, d[1]), eb: ok(s.eb, EMO, d[2]), pb: ok(s.pb, POSE, d[3]), prod: ok(s.prod, PROD, d[4]), cam: ok(s.cam, CAM, d[5]), who: ['a', 'b', 'n'].includes(s.who) ? s.who : d[6] };
  if (o.a === o.b) o.b = ''; if (!o.b && o.who === 'b') o.who = 'a'; return o;
}
function drawStage(c, t, s, i, r) {
  const { cast, sets, cut, psize } = r.anim, lt = t - s.start, p = clamp(lt / Math.max(.1, s.end - s.start), 0, 1), A = cast[s.a], B = cast[s.b], st = sets[s.set] || Object.values(sets)[0], big = s.prod === 'destaque', show = s.prod !== 'nao';
  const held = show && !big && psize === 'pequeno' && (s.pa === 'segurando' && A || s.pb === 'segurando' && B), floorP = show && !big && !held;
  let ax = 300, bx = 760, px = 535; if (!B) { ax = floorP ? 320 : 500; px = 720; } if (!A) { bx = floorP ? 740 : 560; px = 360; } const base = 1265;
  const focus = s.cam === 'closea' && A ? [ax + 40, base - 440 * num(A.size || 100) / 100, 1.55] : s.cam === 'closeb' && B ? [bx - 40, base - 440 * num(B.size || 100) / 100, 1.55] : [540, 860, 1]; let z = focus[2] + (s.cam === 'aproxima' ? ease(p) * .13 : s.cam === 'parada' ? 0 : p * .04), dx = 0, dy = 0;
  if (s.cam === 'tremor' && lt < .7) { dx = Math.sin(lt * 70) * 16 * (1 - lt / .7); dy = Math.cos(lt * 83) * 12 * (1 - lt / .7); }
  c.save(); c.translate(540 + dx, (z > 1.4 ? 800 : 860) + dy); c.scale(z, z); c.translate(-focus[0], -focus[1]); drawSet(c, st, t);
  const w = s.words.find(q => t >= q.start && t < q.end), talk = w ? .25 + .75 * Math.abs(Math.sin((t - w.start) * 15 + 1)) : 0, enter = pop(lt / .28);
  const im = cut[0], hold = (k, x, y) => { k.save(); k.translate(x, y); drawProduct(k, im, 6, 14, 190, 150); k.restore(); };
  if (big) { c.save(); c.translate(540, 1240); c.scale(enter, enter); drawProduct(c, im, 0, 0, 640 + Math.sin(t * 3) * 10, 640); c.restore(); }
  const act = (a, x, dir, e, pose, me) => { if (!a) return; c.save(); c.translate(x, base); c.scale(dir * (big ? .72 : 1), (big ? .72 : 1) * (.94 + .06 * enter)); drawActor(c, a, { emo: e, pose, talk: s.who === me ? talk : 0, t, seed: me === 'a' ? 1 : 2, hold: held && pose === 'segurando' ? hold : null }); c.restore(); };
  act(A, big ? 180 : ax, 1, s.ea, s.pa, 'a'); act(B, big ? 860 : bx, -1, s.eb, s.pb, 'b');
  if (floorP) { const small = psize === 'pequeno', H1 = { pequeno: 190, medio: 360, grande: 560 }[psize] || 360, mw = A && B ? (small ? 170 : 330) : 440; c.save(); c.translate(px, base + 40); if (small) { box(c, -115, -190, 230, 28, '#e8b377', 6, 8); for (const x of [-90, 68]) box(c, x, -162, 22, 166, '#c98f5f', 2, 7); c.translate(0, -192); } c.scale(1, enter); drawProduct(c, im, 0, 0, H1, mw); c.restore(); }
  c.restore();
  if (s.type === 'cta') { const y = 540 + Math.sin(t * 6) * 16; c.save(); c.translate(540, y); c.scale(enter, enter); oval(c, 0, 0, 92, 92, '#ff6a1a', 9); c.strokeStyle = '#fff'; c.lineWidth = 13; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-54, -34); c.lineTo(-34, -34); c.lineTo(-18, 22); c.lineTo(34, 22); c.lineTo(48, -18); c.lineTo(-28, -18); c.stroke(); oval(c, -10, 44, 10, 10, '#fff', 0); oval(c, 28, 44, 10, 10, '#fff', 0); c.restore(); }
  const g = c.createRadialGradient(540, 900, 620, 540, 960, 1250); g.addColorStop(0, 'rgba(20,8,40,0)'); g.addColorStop(1, 'rgba(20,8,40,.5)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
