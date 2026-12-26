// Gera a versão para iPhone (pasta versao-iphone): o editor inteiro em arquivos estáticos, que qualquer hospedagem simples serve.
// Não precisa do programa do computador: o Safari processa fotos, vídeos e o MP4 no próprio aparelho.
import fs from 'node:fs';
import path from 'node:path';
import { build as construirInterface } from 'vite';

const RAIZ = path.resolve(import.meta.dirname, '..'), em = (...p) => path.join(RAIZ, ...p), SAIDA = em('versao-iphone');
fs.rmSync(SAIDA, { recursive: true, force: true });
await construirInterface({ configFile: em('interface/vite.config.ts'), mode: 'navegador', logLevel: 'warn' });
for (const pasta of ['sons', 'fontes', 'exemplo', 'licencas']) fs.cpSync(em('recursos', pasta), path.join(SAIDA, 'recursos', pasta), { recursive: true });
// as fontes são citadas pela raiz do site na folha de estilos; na versão do iPhone, apontam para a pasta de recursos ao lado
for (const f of fs.readdirSync(path.join(SAIDA, 'partes')).filter((x) => x.endsWith('.css'))) {
  const p = path.join(SAIDA, 'partes', f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll('url(/recursos/', 'url(../recursos/'));
}
const mb = (pasta) => (fs.readdirSync(pasta, { recursive: true }).reduce((a, f) => a + (fs.statSync(path.join(pasta, String(f))).isFile() ? fs.statSync(path.join(pasta, String(f))).size : 0), 0) / 1e6).toFixed(1);
console.log(`versao-iphone/ pronta: ${mb(SAIDA)} MB no total (site ${mb(path.join(SAIDA, 'partes'))} MB no código)`);
