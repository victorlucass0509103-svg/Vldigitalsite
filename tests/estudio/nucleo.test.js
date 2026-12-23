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
test('silêncio não inventa batidas', () => {
  assert.deepEqual(N.detectarBatidas(new Float32Array(44100 * 10), 44100), { bpm: 0, batidas: [] });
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
