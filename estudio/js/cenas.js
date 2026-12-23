/* Cenas: cada tipo declara os campos do formulário, os valores iniciais e o desenho.
   g = { ctx, W, H, t, dur, pal, fonte, marca, esc, formato: 'v' | 'q' | 'h' } */
(function () {
  'use strict';
  const { prog, curva, mistura, limitar, comAlfa } = window.Nucleo;
  const D = window.Desenho;
  const VERDE = '#1fa84f';
  const por = (g, v, q, h) => (g.formato === 'v' ? v : g.formato === 'q' ? q : h);
  const itensDe = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);

  function aparelho(g, tipo, src, cx, cy, h, url, rolar) {
    const ctx = g.ctx;
    if (tipo === 'celular') {
      const w = h * 0.48, x = cx - w / 2, y = cy - h / 2, b = w * 0.035, r = w * 0.15;
      return { x, y, w, h, pinta(k) {
        D.cartao(k, x, y, w, h, r, { cor: '#0b0b0c', borda: false });
        k.ctx.strokeStyle = 'rgba(150,150,165,.55)'; k.ctx.lineWidth = 2; D.caixa(k.ctx, x, y, w, h, r); k.ctx.stroke();
        D.foto(k, src, x + b, y + b, w - b * 2, h - b * 2, { r: r - b, topo: true, rolar });
        k.ctx.fillStyle = '#0b0b0c'; D.caixa(k.ctx, cx - w * 0.14, y + b + w * 0.03, w * 0.28, w * 0.07, 99); k.ctx.fill();
      } };
    }
    const w = h * 1.5, x = cx - w / 2, y = cy - h / 2, barra = h * 0.085;
    return { x, y, w, h, pinta(k) {
      const c = k.ctx;
      D.cartao(k, x, y, w, h, 26, { cor: '#ffffff', borda: false });
      c.save(); D.caixa(c, x, y, w, h, 26); c.clip();
      D.foto(k, src, x, y + barra, w, h - barra, { topo: true, rolar });
      c.fillStyle = '#ececef'; c.fillRect(x, y, w, barra); c.restore();
      ['#ff5f57', '#febc2e', '#28c840'].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.arc(x + 30 + i * 26, y + barra / 2, 7.5, 0, 7); c.fill(); });
      c.fillStyle = '#fff'; D.caixa(c, cx - w * 0.22, y + barra * 0.2, w * 0.44, barra * 0.6, 99); c.fill();
      if (url) D.texto(k, url, { x: cx, y: y + barra / 2, tam: barra * 0.36, max: w * 0.4, linhas: 1, apoio: true, cor: '#55555f' });
    } };
  }

  const FUNDO = { id: 'fundo', rot: 'Fundo', tipo: 'opcoes', op: [['claro', 'Claro'], ['escuro', 'Escuro'], ['marca', 'Cor da marca']] };
  const dicaDestaque = 'Use *asteriscos* para destacar uma palavra.';

  const CENAS = {
    frase: {
      nome: 'Frase de impacto', dica: 'Texto grande, palavra por palavra',
      dur: 2.4, padrao: { fundo: 'claro', texto: 'Sua ideia merece *movimento*', apoio: '', efeito: 'sublinhar' },
      campos: [
        { id: 'texto', rot: 'Frase', tipo: 'area', dica: dicaDestaque },
        { id: 'apoio', rot: 'Texto de apoio (opcional)', tipo: 'texto' },
        { id: 'efeito', rot: 'Efeito no destaque', tipo: 'opcoes', op: [['sublinhar', 'Sublinhar'], ['colchetes', 'Moldura'], ['nenhum', 'Só cor']] }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, cx = W / 2, max = por(g, 920, 920, 1500);
        const z = 1 + 0.05 * t / g.dur;
        ctx.translate(cx, H / 2); ctx.scale(z, z); ctx.translate(-cx, -H / 2);
        const op = { tam: por(g, 158, 140, 168), max, linhas: 4 };
        const alt = D.compor(g, c.texto, op).alt;
        const apo = c.apoio ? D.compor(g, c.apoio, { tam: 46, max: max * 0.85, linhas: 3, apoio: true }).alt + 44 : 0;
        const topo = H / 2 - (alt + apo) / 2;
        const b = D.texto(g, c.texto, { ...op, x: cx, y: topo, base: 'topo', ini: 0.05 });
        const n = c.texto.split(/\s+/).length, ini = 0.05 + n * 0.055 + 0.28;
        const grupos = [];
        b.destaques.forEach(d => { const u = grupos[grupos.length - 1]; if (u && u.y === d.y) u.w = d.x + d.w - u.x; else grupos.push({ ...d }); });
        grupos.forEach((d, i) => {
          const p = prog(t, ini + i * 0.12, 0.6);
          if (p <= 0) return;
          ctx.save(); ctx.strokeStyle = ctx.fillStyle = g.pal.destaque;
          if (c.efeito === 'sublinhar') { D.caixa(ctx, d.x, d.y + d.h * 0.96, d.w * p, b.tam * 0.055, 9); ctx.fill(); }
          if (c.efeito === 'colchetes') {
            const f = b.tam * 0.07 + (1 - p) * 70, r = b.tam * 0.16, L = b.tam * 0.24;
            const x0 = d.x - f, x1 = d.x + d.w + f, y0 = d.y + d.h * 0.03, y1 = d.y + d.h * 1.03;
            ctx.globalAlpha = p; ctx.lineWidth = b.tam * 0.045; ctx.lineCap = 'round';
            for (const [x, s] of [[x0, 1], [x1, -1]]) {
              ctx.beginPath(); ctx.moveTo(x + s * L * 0.7, y0); ctx.arcTo(x, y0, x, y0 + r, r); ctx.lineTo(x, y1 - r); ctx.arcTo(x, y1, x + s * L * 0.7, y1, r); ctx.lineTo(x + s * L * 0.7, y1); ctx.stroke();
            }
          }
          ctx.restore();
        });
        if (c.apoio) D.texto(g, c.apoio, { x: cx, y: topo + alt + 44, base: 'topo', tam: 46, max: max * 0.85, linhas: 3, apoio: true, cor: g.pal.fraco, ini: ini - 0.1, passo: 0.03 });
      },
    },

    palavras: {
      nome: 'Palavras em sequência', dica: 'Uma cápsula que troca de palavra',
      dur: 3.2, padrao: { fundo: 'claro', titulo: 'Criamos', lista: 'Sites\nAplicativos\nVídeos' },
      campos: [{ id: 'titulo', rot: 'Texto fixo', tipo: 'texto' }, { id: 'lista', rot: 'Palavras (uma por linha)', tipo: 'area' }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, cx = W / 2, its = itensDe(c.lista);
        if (!its.length) return;
        const tam = por(g, 128, 118, 140), max = por(g, 800, 800, 1200), alt = tam * 1.62;
        D.texto(g, c.titulo, { x: cx, y: H / 2 - alt * 0.98, tam: tam * 0.62, max: max + 80, linhas: 1, ini: 0 });
        const ini = 0.35, passo = Math.max(0.35, (g.dur - ini - 0.5) / its.length);
        const pos = its.slice(1).reduce((s, _, i) => s + prog(t, ini + (i + 1) * passo, 0.5, curva.forte), 0);
        const med = its.map(s => D.compor(g, s, { tam, max, linhas: 1 }));
        const a = Math.floor(pos), f = pos - a, b = Math.min(a + 1, its.length - 1);
        const p = prog(t, ini - 0.15, 0.8, curva.mola);
        const w = (mistura(med[a].larg, med[b].larg, f) + tam * 1.1) * p, y = H / 2 - alt / 2 + 40;
        ctx.save(); ctx.fillStyle = g.pal.destaque; D.caixa(ctx, cx - w / 2, y, w, alt, 999); ctx.fill(); ctx.clip();
        for (const i of new Set([a, b])) D.texto(g, its[i], { x: cx, y: y + alt / 2 + (i - pos) * alt, tam, max, linhas: 1, cor: g.pal.sobreDestaque, alfa: p });
        ctx.restore();
        its.forEach((_, i) => {
          const s = 1 - limitar(Math.abs(i - pos)), larg = 15 + s * 30, x0 = cx - (its.length * 32 + 14) / 2 + i * 32 + limitar(i - pos) * 30;
          ctx.fillStyle = comAlfa(g.pal.texto, (0.25 + 0.75 * s) * p); D.caixa(ctx, x0, y + alt + 46, larg, 15, 9); ctx.fill();
        });
      },
    },

    busca: {
      nome: 'Barra de busca', dica: 'Digita, clica e mostra o resultado',
      dur: 4, padrao: { fundo: 'claro', digitado: 'criação de sites', titulo: 'VL Digital', descricao: 'Sites profissionais e landing pages sob medida' },
      campos: [{ id: 'digitado', rot: 'Texto digitado', tipo: 'texto' }, { id: 'titulo', rot: 'Título do resultado', tipo: 'texto' }, { id: 'descricao', rot: 'Descrição', tipo: 'texto' }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, w0 = por(g, 900, 900, 1100), h = 140, cx = W / 2;
        const clique = g.dur * 0.52, res = prog(t, clique + 0.15, 0.8, curva.mola);
        const y = H / 2 - h / 2 - res * 150, p = prog(t, 0, 0.8, curva.mola), w = mistura(h, w0, p), x = cx - w / 2;
        if (c.titulo && t > clique + 0.1) {
          const rh = 270, ry = y + h + 34 + (1 - res) * 70;
          ctx.save(); ctx.globalAlpha = limitar(res); D.cartao(g, cx - w0 / 2, ry, w0, rh, 44);
          const s = 130, ix = cx - w0 / 2 + 56, iy = ry + (rh - s) / 2;
          ctx.fillStyle = g.pal.destaque; D.caixa(ctx, ix, iy, s, s, 36); ctx.fill();
          D.texto(g, c.titulo.trim()[0], { x: ix + s / 2, y: iy + s / 2, tam: 74, max: s, linhas: 1, cor: g.pal.sobreDestaque });
          const tx = ix + s + 42, mw = w0 - s - 56 * 2 - 42;
          const d = D.compor(g, c.descricao, { tam: 36, max: mw, linhas: 2, apoio: true });
          const topo = ry + (rh - (64 + d.alt)) / 2;
          D.texto(g, c.titulo, { x: tx, y: topo, base: 'topo', tam: 58, max: mw, linhas: 1, alinha: 'esquerda', ini: clique + 0.3 });
          D.texto(g, c.descricao, { x: tx, y: topo + 68, base: 'topo', tam: 36, max: mw, linhas: 2, apoio: true, alinha: 'esquerda', cor: g.pal.fraco, ini: clique + 0.4, passo: 0.03 });
          ctx.restore();
        }
        D.cartao(g, x, y, w, h, 99);
        ctx.save(); ctx.globalAlpha = limitar((p - 0.6) * 3);
        const bx = x + w - h / 2, by = y + h / 2, ap = 1 - 0.1 * Math.max(0, 1 - Math.abs(t - clique) / 0.12);
        ctx.fillStyle = g.pal.destaque; ctx.beginPath(); ctx.arc(bx, by, 52 * ap, 0, 7); ctx.fill();
        ctx.strokeStyle = g.pal.sobreDestaque; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(bx - 5, by - 5, 17, 0, 7); ctx.moveTo(bx + 8, by + 8); ctx.lineTo(bx + 21, by + 21); ctx.stroke();
        const i0 = 0.65, n = Math.round(limitar((t - i0) / Math.max(0.3, clique - 0.55 - i0)) * c.digitado.length);
        const mw = w0 - h - 100, tam = D.compor(g, c.digitado, { tam: 58, max: mw, linhas: 1, peso: 500 }).tam;
        const parte = c.digitado.slice(0, n);
        let fim = x + 58;
        if (parte.trim()) { const b = D.texto(g, parte, { x: x + 58, y: by, tam, max: 9999, linhas: 1, peso: 500, alinha: 'esquerda' }); fim = b.x + b.w + 8; }
        if (t < clique && ((n > 0 && n < c.digitado.length) || t % 0.8 < 0.45)) { ctx.fillStyle = g.pal.destaque; ctx.fillRect(fim, by - 32, 5, 64); }
        ctx.restore();
        D.cursor(g, [cx + 120, y + h + 420], [bx, by], clique - 0.75, clique);
      },
    },

    app: {
      nome: 'Cartão de aplicativo', dica: 'Tela com botão que é clicado',
      dur: 4.4, padrao: { fundo: 'claro', titulo: 'Seu horário', apoio: 'Agende em poucos toques', rot1: 'Serviço', val1: 'Corte e barba', rot2: 'Quando', val2: 'Sexta, 14h30', imagem: '', botao: 'Agendar', confirma: 'Agendado' },
      campos: [
        { id: 'titulo', rot: 'Título', tipo: 'texto' }, { id: 'apoio', rot: 'Subtítulo', tipo: 'texto' },
        { id: 'rot1', rot: 'Linha 1: rótulo', tipo: 'texto', meio: true }, { id: 'val1', rot: 'Linha 1: valor', tipo: 'texto', meio: true },
        { id: 'rot2', rot: 'Linha 2: rótulo', tipo: 'texto', meio: true }, { id: 'val2', rot: 'Linha 2: valor', tipo: 'texto', meio: true },
        { id: 'imagem', rot: 'Imagem (opcional)', tipo: 'imagem' },
        { id: 'botao', rot: 'Botão', tipo: 'texto', meio: true }, { id: 'confirma', rot: 'Depois do clique', tipo: 'texto', meio: true }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, w = 860, h = 700, x = W / 2 - w / 2, y = H / 2 - h / 2;
        const clique = g.dur * 0.5, z = por(g, 1.09, 1, 1.12) * (1 + 0.03 * t / g.dur), e = prog(t, 0, 1, curva.sair);
        ctx.translate(W / 2, H / 2 + (1 - e) * 260); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
        ctx.globalAlpha = limitar(t * 5);
        const q = prog(t, clique, 1.1, curva.linear);
        const ang = (1 - e) * 0.85 - Math.sin(q * Math.PI) * 0.26 + Math.sin(t * 1.1) * 0.025;
        const carga = Math.min(0.7, g.dur * 0.14), feito = prog(t, clique + carga, 0.5, curva.mola);
        const bx = x + 56, by = y + 522, bw = w - 112, bh = 122;
        D.girar(g, ang, { x, y, w, h }, k => {
          const a = k.ctx;
          D.cartao(k, x, y, w, h, 52);
          D.texto(k, c.titulo, { x: W / 2, y: y + 92, tam: 72, max: w - 120, linhas: 1, ini: 0.2 });
          D.texto(k, c.apoio, { x: W / 2, y: y + 160, tam: 36, max: w - 120, linhas: 1, apoio: true, cor: k.pal.fraco, ini: 0.3, passo: 0.03 });
          const lw = c.imagem ? 450 : bw;
          [[c.rot1, c.val1], [c.rot2, c.val2]].forEach(([r, v], i) => {
            if (!r && !v) return;
            const p = prog(t, 0.4 + i * 0.12, 0.7), ly = y + 218 + i * 140 + (1 - p) * 50;
            a.save(); a.globalAlpha *= p; a.fillStyle = k.pal.sutil; D.caixa(a, bx, ly, lw, 122, 28); a.fill();
            a.fillStyle = i ? k.pal.texto : k.pal.destaque; a.beginPath(); a.arc(bx + 50, ly + 61, 13, 0, 7); a.fill();
            D.texto(k, r, { x: bx + 88, y: ly + 38, tam: 27, max: lw - 110, linhas: 1, apoio: true, alinha: 'esquerda', cor: k.pal.fraco });
            D.texto(k, v, { x: bx + 88, y: ly + 78, tam: 38, max: lw - 110, linhas: 1, apoio: true, peso: 650, alinha: 'esquerda' });
            a.restore();
          });
          if (c.imagem) {
            const p = prog(t, 0.45, 0.9, curva.mola); a.save(); a.globalAlpha *= limitar(p);
            D.foto(k, c.imagem, bx + lw + 24 + (1 - p) * 80, y + 218, bw - lw - 24, 262, { r: 28 }); a.restore();
          }
          const ap = 1 - 0.05 * Math.max(0, 1 - Math.abs(t - clique) / 0.14);
          a.save(); a.translate(W / 2, by + bh / 2); a.scale(ap, ap); a.translate(-W / 2, -by - bh / 2);
          a.fillStyle = window.Nucleo.misturaCor(k.pal.destaque, VERDE, limitar(feito)); D.caixa(a, bx, by, bw, bh, 34); a.fill();
          const cor = feito > 0.5 ? '#ffffff' : k.pal.sobreDestaque;
          if (t < clique + 0.05) D.texto(k, c.botao, { x: W / 2, y: by + bh / 2, tam: 52, max: bw - 60, linhas: 1, cor });
          else if (feito <= 0) {
            a.strokeStyle = cor; a.lineWidth = 8; a.lineCap = 'round'; a.beginPath(); a.arc(W / 2, by + bh / 2, 25, t * 9, t * 9 + 4); a.stroke();
          } else {
            const lb = D.compor(k, c.confirma, { tam: 52, max: bw - 180, linhas: 1 }).larg, ex = W / 2 - (lb + 74) / 2;
            D.check(a, ex + 24, by + bh / 2, 32, prog(t, clique + carga, 0.45, curva.entrarSair), cor, 9);
            D.texto(k, c.confirma, { x: ex + 74, y: by + bh / 2, tam: 52, max: bw - 180, linhas: 1, alinha: 'esquerda', cor, ini: clique + carga });
          }
          a.restore();
        });
        D.cursor(g, [W / 2 + 330, y + h + 240], [W / 2 + 90, by + bh / 2 + 6], clique - 0.85, clique);
      },
    },

    progresso: {
      nome: 'Processando e aprovado', dica: 'Barra que enche e confirma',
      dur: 3.4, padrao: { fundo: 'claro', titulo1: 'Confirmando', apoio1: 'Só um instante', titulo2: 'Tudo certo', apoio2: 'Você recebe a confirmação na hora' },
      campos: [{ id: 'titulo1', rot: 'Enquanto carrega', tipo: 'texto' }, { id: 'apoio1', rot: 'Apoio', tipo: 'texto' }, { id: 'titulo2', rot: 'Quando conclui', tipo: 'texto' }, { id: 'apoio2', rot: 'Apoio', tipo: 'texto' }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, w = 900, vira = g.dur * 0.5;
        const e = prog(t, 0, 0.9, curva.sair), v = prog(t, vira, 0.7, curva.forte), dep = v > 0.5;
        const h = 330 + v * 110, x = W / 2 - w / 2, y = H / 2 - h / 2, z = por(g, 1.05, 1.02, 1.2) * mistura(0.85, 1, e);
        ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
        ctx.globalAlpha = limitar(t * 5);
        const ang = (1 - e) * 0.6 + (dep ? -(1 - v) * 1.35 * 2 : v * 1.35 * 2);
        D.girar(g, limitar(ang, -1.45, 1.45), { x, y, w, h }, k => {
          const a = k.ctx;
          D.cartao(k, x, y, w, h, 52);
          if (!dep) {
            D.texto(k, c.titulo1, { x: W / 2, y: y + 98, tam: 78, max: w - 120, linhas: 1, ini: 0.1 });
            D.texto(k, c.apoio1, { x: W / 2, y: y + 172, tam: 38, max: w - 120, linhas: 1, apoio: true, cor: k.pal.fraco, ini: 0.2, passo: 0.03 });
            const p = prog(t, 0.35, vira - 0.4, curva.entrarSair), bw = w - 140;
            a.fillStyle = k.pal.sutil; D.caixa(a, x + 70, y + 240, bw, 20, 10); a.fill();
            a.fillStyle = k.pal.destaque; if (p > 0) { D.caixa(a, x + 70, y + 240, Math.max(20, bw * p), 20, 10); a.fill(); }
          } else {
            const q = prog(t, vira + 0.38, 0.6, curva.mola);
            a.fillStyle = VERDE; a.beginPath(); a.arc(W / 2, y + 118, 62 * limitar(q, 0, 1.2), 0, 7); a.fill();
            D.check(a, W / 2, y + 118, 56, prog(t, vira + 0.55, 0.4, curva.entrarSair), '#fff', 11);
            D.texto(k, c.titulo2, { x: W / 2, y: y + 254, tam: 78, max: w - 100, linhas: 1, ini: vira + 0.4 });
            D.texto(k, c.apoio2, { x: W / 2, y: y + 334, tam: 38, max: w - 120, linhas: 2, apoio: true, cor: k.pal.fraco, ini: vira + 0.5, passo: 0.03 });
          }
        });
      },
    },

    produtos: {
      nome: 'Carrossel de produtos', dica: 'Passa produto por produto com preço',
      dur: 4.6, padrao: { fundo: 'claro', titulo: 'Os mais pedidos', itens: [{ imagem: '', nome: 'Produto 1', preco: 'R$ 99' }, { imagem: '', nome: 'Produto 2', preco: 'R$ 129' }, { imagem: '', nome: 'Produto 3', preco: 'R$ 149' }] },
      campos: [{ id: 'titulo', rot: 'Título', tipo: 'texto' }, { id: 'itens', rot: 'Produtos', tipo: 'lista', item: 'Produto', sub: [{ id: 'imagem', rot: 'Foto', tipo: 'imagem' }, { id: 'nome', rot: 'Nome', tipo: 'texto', meio: true }, { id: 'preco', rot: 'Preço', tipo: 'texto', meio: true }] }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, its = c.itens || [], cx = W / 2;
        if (!its.length) return;
        const L = por(g, 640, 470, 500), cy = H / 2 + por(g, 20, 10, 20), ini = 0.5;
        const passo = Math.max(0.5, (g.dur - ini - 0.35) / its.length);
        const pos = its.slice(1).reduce((s, _, i) => s + prog(t, ini + (i + 1) * passo, 0.65, curva.forte), 0);
        D.texto(g, c.titulo, { x: cx, y: cy - L / 2 - por(g, 280, 200, 205), tam: por(g, 104, 80, 92), max: W - 130, linhas: por(g, 2, 1, 1), ini: 0 });
        const at = Math.round(pos), foco = 1 - limitar(Math.abs(pos - at) * 2.2);
        const ord = its.map((_, i) => i).sort((a, b) => Math.abs(b - pos) - Math.abs(a - pos));
        for (const i of ord) {
          const d = i - pos, p = prog(t, 0.12 + i * 0.09, 0.9);
          if (Math.abs(d) > 3.2 || p <= 0) continue;
          const s = L * mistura(1, 0.78, limitar(Math.abs(d))), x = cx + d * L * 0.98 + (1 - p) * 500;
          ctx.save(); ctx.globalAlpha = p * mistura(1, 0.6, limitar(Math.abs(d)));
          D.cartao(g, x - s / 2, cy - s / 2, s, s, 48);
          D.foto(g, its[i].imagem, x - s / 2 + 14, cy - s / 2 + 14, s - 28, s - 28, { r: 36, zoom: 1.02 });
          ctx.restore();
        }
        const it = its[at], pe = prog(t, 0.4, 0.6);
        ctx.save(); ctx.globalAlpha = foco * pe;
        D.texto(g, it.nome, { x: cx, y: cy - L / 2 - 66, tam: 52, max: W - 200, linhas: 1, apoio: true, peso: 650 });
        if (it.preco) {
          const m = D.compor(g, it.preco, { tam: 74, max: 600, linhas: 1 }), pw = m.larg + 110, py = cy + L / 2 + por(g, 60, 46, 46);
          const q = mistura(0.85, 1, foco);
          ctx.translate(cx, py + 66); ctx.scale(q, q); ctx.translate(-cx, -py - 66);
          ctx.fillStyle = g.pal.destaque; D.caixa(ctx, cx - pw / 2, py, pw, 132, 99); ctx.fill();
          D.texto(g, it.preco, { x: cx, y: py + 66, tam: 74, max: 600, linhas: 1, cor: g.pal.sobreDestaque });
        }
        ctx.restore();
      },
    },

    destaque: {
      nome: 'Produto em destaque', dica: 'Foto grande, selo e preço',
      dur: 3.6, padrao: { fundo: 'marca', imagem: '', selo: 'Edição especial', titulo: 'Nome do produto', apoio: 'Uma frase curta sobre o que ele tem de melhor', de: '', preco: 'R$ 199' },
      campos: [{ id: 'imagem', rot: 'Foto', tipo: 'imagem', dica: 'PNG com fundo transparente fica melhor.' }, { id: 'selo', rot: 'Selo', tipo: 'texto' }, { id: 'titulo', rot: 'Nome', tipo: 'texto' }, { id: 'apoio', rot: 'Descrição', tipo: 'area' }, { id: 'de', rot: 'Preço antigo', tipo: 'texto', meio: true }, { id: 'preco', rot: 'Preço', tipo: 'texto', meio: true }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, hz = g.formato === 'h';
        const S = por(g, 800, 500, 760), fx = hz ? W * 0.27 : W / 2, fy = por(g, 640, 320, H / 2);
        const e = prog(t, 0, 1.1, curva.mola), flu = Math.sin(t * 1.6) * 12;
        if (D.imagem(c.imagem)) {
          ctx.save(); ctx.globalAlpha = 0.16 * limitar(t * 3); ctx.fillStyle = g.pal.texto;
          ctx.beginPath(); ctx.arc(fx, fy, S * 0.52 * e, 0, 7); ctx.fill(); ctx.restore();
        }
        ctx.save(); ctx.translate(fx, fy + flu + (1 - e) * 200); ctx.rotate((1 - e) * -0.5 + Math.sin(t * 0.9) * 0.02);
        ctx.scale(mistura(0.6, 1, e), mistura(0.6, 1, e)); ctx.globalAlpha = limitar(t * 5);
        D.foto(g, c.imagem, -S / 2, -S / 2, S, S, { modo: 'conter', r: 60 }); ctx.restore();
        const x = hz ? W * 0.53 : W / 2, al = hz ? 'esquerda' : undefined, max = hz ? W * 0.4 : 900;
        const tt = { tam: por(g, 118, 88, 118), max, linhas: 2 }, ta = { tam: por(g, 44, 36, 42), max: max * 0.92, linhas: 3, apoio: true };
        const hs = c.selo ? por(g, 112, 88, 108) : 0, ht = D.compor(g, c.titulo, tt).alt, ha = c.apoio ? D.compor(g, c.apoio, ta).alt + 26 : 0, hp = c.preco ? por(g, 170, 122, 160) : 0;
        let y = hz ? H / 2 - (hs + ht + ha + hp) / 2 : fy + S / 2 + por(g, 70, 24, 0);
        if (c.selo) {
          const m = D.compor(g, c.selo, { tam: 36, max: 700, linhas: 1, apoio: true, peso: 650 }), w = m.larg + 60, p = prog(t, 0.35, 0.6), sx = hz ? x : x - w / 2;
          ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = g.pal.texto; D.caixa(ctx, sx, y + (1 - p) * 40, w, 70, 99); ctx.fill();
          D.texto(g, c.selo, { x: sx + w / 2, y: y + 35 + (1 - p) * 40, tam: 36, max: 700, linhas: 1, apoio: true, peso: 650, cor: g.pal.inverso }); ctx.restore();
          y += hs;
        }
        D.texto(g, c.titulo, { ...tt, x, y, base: 'topo', alinha: al, ini: 0.45 }); y += ht;
        if (c.apoio) { D.texto(g, c.apoio, { ...ta, x, y: y + 26, base: 'topo', alinha: al, cor: g.pal.fraco, ini: 0.6, passo: 0.025 }); y += ha; }
        if (c.preco) {
          const tp = por(g, 112, 84, 108), py = y + hp - tp * 0.55;
          const md = c.de ? D.compor(g, c.de, { tam: tp * 0.46, max: 500, linhas: 1, apoio: true }).larg + 34 : 0;
          const mp = D.compor(g, c.preco, { tam: tp, max: max - md, linhas: 1 }), px = hz ? x : x - (md + mp.larg) / 2;
          if (c.de) {
            const b = D.texto(g, c.de, { x: px, y: py + 8, tam: tp * 0.46, max: 500, linhas: 1, apoio: true, alinha: 'esquerda', cor: g.pal.fraco, ini: 0.8 });
            const r = prog(t, 1.1, 0.4); ctx.fillStyle = g.pal.fraco; if (r > 0) ctx.fillRect(b.x - 4, py + 8, (b.w + 8) * r, 5);
          }
          D.texto(g, c.preco, { x: px + md, y: py, tam: tp, max: max - md, linhas: 1, alinha: 'esquerda', cor: g.pal.destaque, ini: 0.95 });
        }
      },
    },

    tela: {
      nome: 'Site ou app em ação', dica: 'Print dentro do celular ou navegador',
      dur: 4.2, padrao: { fundo: 'escuro', titulo: 'Rápido em qualquer tela', apoio: '', aparelho: 'celular', imagem: '', url: '' },
      campos: [{ id: 'titulo', rot: 'Título', tipo: 'texto', dica: dicaDestaque }, { id: 'apoio', rot: 'Texto de apoio', tipo: 'texto' }, { id: 'aparelho', rot: 'Aparelho', tipo: 'opcoes', refaz: true, op: [['celular', 'Celular'], ['navegador', 'Navegador']] }, { id: 'imagem', rot: 'Print da tela', tipo: 'imagem', dica: 'Print da página inteira rola sozinho.' }, { id: 'url', rot: 'Endereço na barra', tipo: 'texto', se: c => c.aparelho === 'navegador' }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, hz = g.formato === 'h', cel = c.aparelho === 'celular';
        const h = cel ? por(g, 1180, 900, 900) : por(g, 640, 640, 700), cx = hz ? W * (cel ? 0.72 : 0.66) : W / 2;
        const x = hz ? 130 : W / 2, al = hz ? 'esquerda' : undefined, max = hz ? (cel ? 860 : 560) : 920;
        const tt = { tam: por(g, 108, 84, cel ? 124 : 92), max, linhas: hz ? 4 : 2 }, ta = { tam: 42, max, linhas: 3, apoio: true };
        const ht = D.compor(g, c.titulo, tt).alt, ha = c.apoio ? D.compor(g, c.apoio, ta).alt + 28 : 0;
        const topo = hz ? H / 2 - (ht + ha) / 2 : por(g, cel ? 170 : 480, 90, 0);
        const cy = hz ? H / 2 : topo + ht + ha + por(g, 70, 56, 0) + h / 2;
        const e = prog(t, 0.1, 1.2), rolar = prog(t, 0.9, Math.max(0.6, g.dur - 1.1), curva.entrarSair) * (cel ? 0.55 : 0.75);
        ctx.save(); ctx.translate(0, (1 - e) * 420); ctx.globalAlpha = limitar((t - 0.1) * 5);
        const a = aparelho(g, c.aparelho, c.imagem, cx, cy, h, c.url, rolar);
        D.girar(g, (1 - e) * 0.9 + (hz ? -0.16 : 0) * e + Math.sin(t * 0.8) * 0.05, a, k => a.pinta(k)); ctx.restore();
        D.texto(g, c.titulo, { ...tt, x, y: topo, base: 'topo', alinha: al, ini: 0.1 });
        if (c.apoio) D.texto(g, c.apoio, { ...ta, x, y: topo + ht + 28, base: 'topo', alinha: al, cor: g.pal.fraco, ini: 0.35, passo: 0.03 });
      },
    },

    lista: {
      nome: 'Lista de novidades', dica: 'Itens com marca de concluído',
      dur: 3.8, padrao: { fundo: 'claro', titulo: 'O que mudou', lista: 'Página mais rápida\nNovo agendamento\nAtendimento no WhatsApp' },
      campos: [{ id: 'titulo', rot: 'Título', tipo: 'texto', dica: dicaDestaque }, { id: 'lista', rot: 'Itens (um por linha, até 5)', tipo: 'area' }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, its = itensDe(c.lista).slice(0, 5), hz = g.formato === 'h';
        const w = por(g, 900, 900, 860), ah = por(g, 156, 126, 136), gap = 24, al = its.length * (ah + gap) - gap;
        const tt = { tam: por(g, 124, 96, 124), max: hz ? 700 : 900, linhas: hz ? 3 : 2 }, ht = D.compor(g, c.titulo, tt).alt;
        const total = hz ? al : ht + 64 + al, y0 = H / 2 - total / 2;
        D.texto(g, c.titulo, { ...tt, x: hz ? 140 : W / 2, y: hz ? H / 2 : y0 + ht / 2, alinha: hz ? 'esquerda' : undefined, ini: 0.05 });
        const x = hz ? W - w - 120 : W / 2 - w / 2, yl = hz ? y0 : y0 + ht + 64;
        const passo = Math.min(0.4, Math.max(0.12, (g.dur - 1.4) / Math.max(1, its.length)));
        its.forEach((s, i) => {
          const ini = 0.35 + i * passo, p = prog(t, ini, 0.8, curva.mola), y = yl + i * (ah + gap) + (1 - p) * 110;
          if (t < ini) return;
          ctx.save(); ctx.globalAlpha = limitar(p * 1.4); D.cartao(g, x, y, w, ah, 40);
          const r = 32, cx = x + 44 + r, cy = y + ah / 2;
          ctx.fillStyle = g.pal.destaque; ctx.beginPath(); ctx.arc(cx, cy, r * prog(t, ini + 0.2, 0.5, curva.mola), 0, 7); ctx.fill();
          D.check(ctx, cx, cy, 30, prog(t, ini + 0.32, 0.35, curva.entrarSair), g.pal.sobreDestaque, 7);
          D.texto(g, s, { x: cx + r + 36, y: cy, tam: 50, max: w - 210, linhas: 2, lh: 1.1, apoio: true, peso: 600, alinha: 'esquerda' });
          ctx.restore();
        });
      },
    },

    mensagem: {
      nome: 'Conversa', dica: 'Balões de mensagem',
      dur: 3.6, padrao: { fundo: 'claro', itens: [{ texto: 'Vocês fazem site?', lado: 'cliente' }, { texto: 'Fazemos. E o seu pode ser o próximo.', lado: 'marca' }] },
      campos: [{ id: 'itens', rot: 'Mensagens', tipo: 'lista', item: 'Mensagem', sub: [{ id: 'texto', rot: 'Texto', tipo: 'texto' }, { id: 'lado', rot: 'Quem fala', tipo: 'opcoes', op: [['cliente', 'Cliente'], ['marca', 'Marca']] }] }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, its = (c.itens || []).filter(i => String(i.texto || '').trim()), lar = por(g, 900, 900, 1200), tam = por(g, 66, 60, 66), pad = 48, gap = 30;
        const passo = Math.max(0.5, (g.dur - 1) / Math.max(1, its.length));
        const med = its.map(i => D.compor(g, i.texto, { tam, max: lar * 0.78 - pad * 2, linhas: 4, lh: 1.2, apoio: true, peso: 550 }));
        const alts = med.map(m => m.alt + pad * 1.4), ent = its.map((_, i) => prog(t, 0.1 + i * passo, 0.7, curva.mola));
        // Enquanto "digita", o balão tem a altura de uma linha.
        its.forEach((it, i) => {
          if (it.lado === 'marca' && passo > 0.9) alts[i] = mistura(tam * 1.2 + pad * 1.4, alts[i], prog(t, 0.1 + i * passo + 0.5, 0.4));
        });
        const total = alts.reduce((s, a, i) => s + (a + gap) * limitar(ent[i]), 0) - gap;
        // Conversa maior que a tela: rola para cima, como no celular.
        const borda = por(g, 200, 70, 70);
        let y = total > H - borda * 2 ? H - borda - total : H / 2 - total / 2;
        its.forEach((it, i) => {
          const ini = 0.1 + i * passo; if (t < ini) return;
          const meu = it.lado === 'marca', dig = meu && passo > 0.9 ? 0.5 : 0, ab = prog(t, ini + dig, 0.4, dig ? curva.sair : curva.linear);
          const ok = dig ? ab : 1, w = mistura(190, med[i].larg + pad * 2, ok), h = alts[i], p = ent[i];
          const x = meu ? W / 2 + lar / 2 - w : W / 2 - lar / 2, cor = meu ? g.pal.destaque : g.pal.balao, ct = meu ? g.pal.sobreDestaque : g.pal.texto;
          ctx.save(); const ox = meu ? x + w : x; ctx.translate(ox, y + h); ctx.scale(p, p); ctx.translate(-ox, -y - h); ctx.globalAlpha = limitar(p * 2);
          ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(x, y, w, h, meu ? [54, 54, 14, 54] : [54, 54, 54, 14]); ctx.fill();
          if (ok < 0.3) for (let k = 0; k < 3; k++) { ctx.fillStyle = comAlfa(ct, 0.45 + 0.5 * Math.max(0, Math.sin(t * 9 - k))); ctx.beginPath(); ctx.arc(x + 58 + k * 37, y + h / 2, 11, 0, 7); ctx.fill(); }
          else D.texto(g, it.texto, { x: x + pad, y: y + h / 2, tam, max: lar * 0.78 - pad * 2, linhas: 4, lh: 1.2, apoio: true, peso: 550, alinha: 'esquerda', cor: ct, alfa: limitar((ok - 0.3) * 1.5) });
          ctx.restore(); y += (h + gap) * limitar(p);
        });
      },
    },

    numero: {
      nome: 'Número em destaque', dica: 'Contagem até o valor',
      dur: 2.8, padrao: { fundo: 'marca', prefixo: '', valor: '40', sufixo: '%', legenda: 'de desconto nesta semana' },
      campos: [{ id: 'prefixo', rot: 'Antes', tipo: 'texto', meio: true }, { id: 'valor', rot: 'Número', tipo: 'texto', meio: true }, { id: 'sufixo', rot: 'Depois', tipo: 'texto', meio: true }, { id: 'legenda', rot: 'Legenda', tipo: 'texto' }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, bruto = String(c.valor).trim();
        const { valor: alvo, casas } = window.Nucleo.numeroBr(bruto);
        const fmt = v => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
        const p = prog(t, 0.05, Math.min(1.5, g.dur * 0.6)), max = por(g, 960, 960, 1600);
        const vira = v => `${c.prefixo || ''}${v}${c.sufixo || ''}`;
        const m = D.compor(g, vira(bruto), { tam: por(g, 460, 400, 480), max, linhas: 1 });
        const e = prog(t, 0, 0.9, curva.mola), z = mistura(0.7, 1, e) * (1 + 0.03 * t / g.dur), y = H / 2 - 60;
        ctx.save(); ctx.globalAlpha = limitar(t * 5); ctx.translate(W / 2, y); ctx.scale(z, z); ctx.translate(-W / 2, -y);
        D.texto(g, vira(isNaN(alvo) || p >= 1 ? bruto : fmt(alvo * p)), { x: W / 2, y, tam: m.tam, max: 9999, linhas: 1 }); ctx.restore();
        D.texto(g, c.legenda, { x: W / 2, y: y + m.tam * 0.5 + 40, base: 'topo', tam: por(g, 66, 60, 66), max: max * 0.85, linhas: 2, apoio: true, peso: 600, lh: 1.2, ini: 0.5 });
      },
    },

    logo: {
      nome: 'Assinatura final', dica: 'Logo, chamada e contato',
      dur: 3.2, padrao: { fundo: 'escuro', chamada: 'Peça seu orçamento', contato: 'vldigitalsite.com.br' },
      campos: [{ id: 'chamada', rot: 'Botão (chamada)', tipo: 'texto' }, { id: 'contato', rot: 'Site, WhatsApp ou @', tipo: 'texto' }, FUNDO],
      desenhar(g, c) {
        const { ctx, W, H, t } = g, cx = W / 2, alt = por(g, 170, 150, 170);
        const sobe = prog(t, 0.95, 0.8, curva.entrarSair), tem = c.chamada || c.contato, y = H / 2 - (tem ? sobe * 130 : 0);
        const ponto = prog(t, 0, 0.35), abre = prog(t, 0.3, 0.8, curva.entrarSair), brilho = prog(t, 0.3, 1.2);
        if (brilho > 0 && brilho < 1) {
          const gr = ctx.createRadialGradient(cx, y, 0, cx, y, 700 * brilho + 1);
          gr.addColorStop(0, comAlfa(g.pal.destaque, 0.4 * (1 - brilho))); gr.addColorStop(1, comAlfa(g.pal.destaque, 0));
          ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
        }
        if (abre < 0.12) { ctx.fillStyle = g.pal.texto; ctx.globalAlpha = 1 - abre / 0.12; ctx.beginPath(); ctx.arc(cx, y, 22 * ponto, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        const z = mistura(1.18, 1, prog(t, 0.3, 1.2));
        ctx.save(); ctx.translate(cx, y); ctx.scale(z, z); ctx.translate(-cx, -y); if (abre > 0) D.marca(g, cx, y, alt, por(g, 860, 860, 1100), abre); ctx.restore();
        if (c.chamada) {
          const m = D.compor(g, c.chamada, { tam: 56, max: 760, linhas: 1 }), p = prog(t, 1.15, 0.8, curva.mola), w = m.larg + 120, by = H / 2 + 60;
          const pul = 1 + 0.02 * Math.sin(Math.max(0, t - 1.9) * 5);
          ctx.save(); ctx.globalAlpha = limitar(p * 1.5); ctx.translate(cx, by + 66); ctx.scale(mistura(0.6, 1, p) * pul, mistura(0.6, 1, p) * pul); ctx.translate(-cx, -by - 66);
          ctx.fillStyle = g.pal.destaque; D.caixa(ctx, cx - w / 2, by, w, 132, 99); ctx.fill();
          D.texto(g, c.chamada, { x: cx, y: by + 66, tam: 56, max: 760, linhas: 1, cor: g.pal.sobreDestaque }); ctx.restore();
        }
        if (c.contato) D.texto(g, c.contato, { x: cx, y: H / 2 + (c.chamada ? 268 : 90), tam: 46, max: W - 160, linhas: 1, apoio: true, cor: g.pal.fraco, ini: 1.35 });
      },
    },
  };
  window.Cenas = CENAS;
})();
