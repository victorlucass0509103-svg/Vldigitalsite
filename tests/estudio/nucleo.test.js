const test = require('node:test');
const assert = require('node:assert');
const N = require('../../estudio/js/nucleo.js');

const cenas = [{ duracao: 2 }, { duracao: 3, transicao: 'zoom' }, { duracao: 1.5, transicao: 'corte' }];

test('a duração do vídeo é a soma das cenas', () => {
  assert.equal(N.linhaDoTempo(cenas).total, 6.5);
});
test('a transição fica centrada no corte', () => {
  const l = N.linhaDoTempo(cenas);
  assert.deepEqual(N.quadroEm(l, 2), { a: 0, b: 1, p: 0.5, trans: 'zoom' });
  assert.equal(N.quadroEm(l, 1).b, null);
  assert.equal(N.quadroEm(l, 2.5).a, 1);
});
test('corte seco troca de cena sem mistura', () => {
  const l = N.linhaDoTempo(cenas);
  assert.equal(N.quadroEm(l, 4.99).a, 1);
  assert.deepEqual([N.quadroEm(l, 5).a, N.quadroEm(l, 5).b], [2, null]);
});
test('tempo além do fim mostra a última cena; projeto vazio não quebra', () => {
  assert.equal(N.quadroEm(N.linhaDoTempo(cenas), 99).a, 2);
  assert.equal(N.quadroEm(N.linhaDoTempo([]), 0), null);
});
test('texto legível sobre a cor da marca', () => {
  assert.equal(N.textoSobre('#ffe94d'), '#0b0b0c');
  assert.equal(N.textoSobre('#1b2a8a'), '#ffffff');
});

function clique(bpm, seg, inicio, taxa = 44100) {
  const s = new Float32Array(seg * taxa);
  for (let b = inicio; b < seg; b += 60 / bpm) {
    const k = Math.round(b * taxa);
    for (let j = 0; j < 4000 && k + j < s.length; j++) s[k + j] += Math.sin(j * 0.012) * Math.exp(-j / 900);
  }
  for (let i = 0; i < s.length; i++) s[i] += 0.05 * Math.sin(i * 0.05);
  return s;
}
for (const [bpm, ini] of [[90, 0.3], [120, 0], [128, 0.21], [150, 0.1]]) {
  test(`detecta ${bpm} BPM e não escorrega em 30 s`, () => {
    const r = N.detectarBatidas(clique(bpm, 30, ini), 44100);
    assert.ok(Math.abs(r.bpm - bpm) <= 1, `achou ${r.bpm}`);
    for (const b of r.batidas) {
      const f = (b - ini) / (60 / bpm);
      assert.ok(Math.abs(f - Math.round(f)) * 60 / bpm < 0.04, `batida ${b} fora`);
    }
  });
}
/** Mixagem parecida com a de uma música: bumbo na batida, palma na 2 e na 4, chimbal aberto no contratempo
    e um acorde que abaixa no bumbo e volta depois. O volume geral sobe entre as batidas, não nelas.
    O chimbal tem o corte de graves de um chimbal real, e há um chão de som, como em qualquer gravação. */
function mixagem(tempos, seg, taxa = 44100) {
  const s = new Float32Array(seg * taxa);
  const filtro = [0, 0, 0];
  let semente = 1, fundo = 0;
  const ruido = () => (semente = semente * 16807 % 2147483647) / 1073741823.5 - 1;
  tempos.forEach((b, i) => {
    const per = (tempos[i + 1] || b + 0.5) - b, k = Math.round(b * taxa);
    for (let j = 0; j < per * taxa && k + j < s.length; j++) {
      const t = j / taxa, contra = t - per / 2, r = ruido();
      let agudo = r / 3.2;
      for (let o = 0; o < 3; o++) { const z = agudo - filtro[o]; filtro[o] = agudo; agudo = z; }
      fundo += 0.2 * (ruido() - fundo);
      const bumbo = 0.5 * Math.sin(2 * Math.PI * (50 * t + 3 * (1 - Math.exp(-30 * t)))) * Math.exp(-10 * t) + 0.25 * r * Math.exp(-300 * t);
      const palma = i % 2 ? 0.25 * r * Math.exp(-30 * t) : 0, chimbal = contra > 0 ? 0.2 * agudo * Math.exp(-9 * contra) : 0;
      const acorde = [220, 277, 330, 440].reduce((x, f) => x + Math.sin(2 * Math.PI * f * (b + t)), 0) * 0.16 * Math.min(1, t / (per * 0.6)) ** 2;
      s[k + j] = Math.tanh(1.4 * (bumbo + palma + chimbal + acorde + 0.06 * fundo));
    }
  });
  return s;
}
const naBatida = (r, tempos, tol) => r.batidas.filter(b => tempos.some(t => Math.abs(t - b) <= tol)).length / r.batidas.length;
for (const bpm of [100, 124]) {
  test(`numa mixagem a ${bpm} BPM, acha o bumbo e não o contratempo`, () => {
    const tempos = Array.from({ length: Math.floor(29 * bpm / 60) }, (_, i) => 0.4 + i * 60 / bpm), r = N.detectarBatidas(mixagem(tempos, 30), 44100);
    assert.ok(Math.abs(r.bpm - bpm) <= 1, `achou ${r.bpm}`);
    assert.ok(naBatida(r, tempos, 0.04) > 0.95, `só ${Math.round(naBatida(r, tempos, 0.04) * 100)}% na batida`);
  });
}
test('acompanha um andamento que acelera aos poucos', () => {
  const tempos = [0.3]; while (tempos.at(-1) < 38) tempos.push(tempos.at(-1) + 60 / (98 + 8 * tempos.at(-1) / 38));
  const r = N.detectarBatidas(mixagem(tempos, 40), 44100);
  assert.ok(naBatida(r, tempos, 0.05) > 0.95, `só ${Math.round(naBatida(r, tempos, 0.05) * 100)}% na batida`);
});
test('separa pulso claro de som sem batida', () => {
  let semente = 7; const chiado = Float32Array.from({ length: 44100 * 20 }, () => (semente = semente * 16807 % 2147483647) / 1073741823.5 - 1);
  assert.ok(N.detectarBatidas(chiado, 44100).clareza < 0.1);
  assert.ok(N.detectarBatidas(clique(110, 20, 0.2), 44100).clareza > 0.3);
});
test('silêncio não inventa batidas', () => {
  assert.deepEqual(N.detectarBatidas(new Float32Array(44100 * 10), 44100), { bpm: 0, batidas: [], clareza: 0 });
});
test('cortes vão para a batida e respeitam o mínimo', () => {
  const batidas = Array.from({ length: 40 }, (_, i) => i * 0.5);
  assert.deepEqual(N.ajustarCortes([2.2, 0.6, 3.1], batidas), [2, 1.5, 2.5]);
});
test('depois que a música acaba, mantém a duração pedida', () => {
  assert.deepEqual(N.ajustarCortes([2, 5], [0, 1, 2]), [2, 5]);
});
test('lê números digitados à brasileira', () => {
  assert.deepEqual(N.numeroBr('1.500'), { valor: 1500, casas: 0 });
  assert.deepEqual(N.numeroBr('4,9'), { valor: 4.9, casas: 1 });
  assert.deepEqual(N.numeroBr('4.9'), { valor: 4.9, casas: 1 });
  assert.deepEqual(N.numeroBr('12.345,60'), { valor: 12345.6, casas: 2 });
  assert.ok(Number.isNaN(N.numeroBr('grátis').valor));
});
test('cores em BT.709 faixa limitada', () => {
  const cor = (r, g, b) => { const px = new Uint8Array(16); for (let i = 0; i < 4; i++) px.set([r, g, b, 255], i * 4); const s = N.paraI420(px, 2, 2, new Uint8Array(6)); return [s[0], s[4], s[5]]; };
  assert.deepEqual(cor(255, 255, 255), [235, 128, 128]);
  assert.deepEqual(cor(0, 0, 0), [16, 128, 128]);
  assert.deepEqual(cor(255, 0, 0), [63, 102, 240]);
  assert.deepEqual(cor(0, 0, 255), [32, 240, 118]);
});
