// Motor do Safari (WebKit) para os testes da versão do iPhone. Precisa de WebKitGTK e WebKitWebDriver instalados
// (no Linux: pacote webkit2gtk-driver e um servidor gráfico, como o Xvfb). Sem eles, os testes que dependem disso são pulados.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const JANELA = path.join(import.meta.dirname, 'janela.py');
export const disponivel = () => !!process.env.WEBKIT && spawnSync('which', ['WebKitWebDriver']).status === 0;

/** Abre o site no motor do Safari e devolve funções para dirigi-lo. */
export async function abrirSafari(url, { largura = 390, altura = 844, tela = ':91', porta = 9191 } = {}) {
  const filhos = [];
  filhos.push(spawn('Xvfb', [tela, '-screen', '0', '1400x1000x24', '-nolisten', 'tcp'], { stdio: 'ignore' }));
  filhos.push(spawn('WebKitWebDriver', [`--port=${porta}`], { stdio: 'ignore', env: { ...process.env, L: String(largura), A: String(altura), DISPLAY: tela, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', GDK_BACKEND: 'x11', LIBGL_ALWAYS_SOFTWARE: '1', http_proxy: '', https_proxy: '', HTTP_PROXY: '', HTTPS_PROXY: '', no_proxy: '*' } }));
  const W = `http://127.0.0.1:${porta}`;
  const cmd = async (m, p, b) => {
    const r = await fetch(`${W}${p}`, { method: m, headers: { 'content-type': 'application/json' }, body: b === undefined ? (m === 'POST' ? '{}' : undefined) : JSON.stringify(b) });
    const j = await r.json(); if (j.value?.error) throw new Error(`${p}: ${j.value.error} ${j.value.message ?? ''}`.slice(0, 300)); return j.value;
  };
  let ses = null;
  // primeiro encerra os processos (o driver pode demorar para responder ao fim da sessão)
  const fechar = async () => { for (const f of filhos) try { f.kill('SIGKILL'); } catch { /* já saiu */ } if (ses) await Promise.race([cmd('DELETE', ses).catch(() => {}), esperar(3000)]); };
  try {
    for (let i = 0; i < 60; i++) { try { await cmd('GET', '/status'); break; } catch { await esperar(200); } }
    const cap = await cmd('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: JANELA, args: ['--automation'] } } } });
    ses = `/session/${cap.sessionId}`;
    await cmd('POST', `${ses}/url`, { url });
    const exec = (script, args = []) => cmd('POST', `${ses}/execute/sync`, { script, args });
    const execAsync = (script, args = []) => cmd('POST', `${ses}/execute/async`, { script, args });
    const achar = async (css) => Object.values(await cmd('POST', `${ses}/element`, { using: 'css selector', value: css }))[0];
    return {
      exec, execAsync, achar,
      async esperar(script, ms = 30000) { const t0 = Date.now(); for (;;) { const v = await exec(`return (${script})() ?? null`).catch(() => null); if (v) return v; if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + script.slice(0, 80)); await esperar(200); } },
      async clicar(css) { await cmd('POST', `${ses}/element/${await achar(css)}/click`); },
      async clicarTexto(texto) { await exec(`[...document.querySelectorAll('button,a,label')].filter((b) => b.offsetParent && b.innerText.trim() === arguments[0]).pop()?.click()`, [texto]); },
      async enviarArquivos(css, caminhos) { await cmd('POST', `${ses}/element/${await achar(css)}/value`, { text: caminhos.join('\n') }); },
      fechar,
    };
  } catch (e) { await fechar(); throw e; }
}
