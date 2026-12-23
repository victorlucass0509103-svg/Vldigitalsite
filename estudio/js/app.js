/* Interface do estúdio. */
(function () {
  'use strict';
  const N = window.Nucleo, D = window.Desenho, { FORMATOS, TRANSICOES } = window.Motor, { MODELOS, MARCA, novaCena, novoProjeto, id } = window.Modelos;
  const raiz = document.getElementById('app');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- utilidades ---- */
  function el(tag, props = {}, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null) continue;
      if (k.startsWith('aria-')) { e.setAttribute(k, v); continue; }
      if (v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v;
      else if (k in e && k !== 'list' && k !== 'form') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...filhos.flat().filter(f => f !== null && f !== undefined && f !== false));
    return e;
  }
  const ICONES = {
    tocar: 'M7 4.5v15l12-7.5z', pausar: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', voltar: 'M15 5l-7 7 7 7', cima: 'M6 15l6-6 6 6', baixo: 'M6 9l6 6 6-6',
    copiar: 'M9 9h10v10H9zM5 15V5h10', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', mais: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', baixar: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  };
  function icone(n) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ic' + (n === 'tocar' || n === 'pausar' ? ' cheio' : ''));
    p.setAttribute('d', ICONES[n]); s.append(p); return s;
  }
  const btnIcone = (n, rot, fn, extra = {}) => el('button', { class: 'bi', type: 'button', title: rot, 'aria-label': rot, onclick: fn, ...extra }, icone(n));
  const seg = v => v.toFixed(1).replace('.', ',') + ' s';
  const relogio = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')},${Math.floor(t * 10 % 10)}`;

  let tAviso;
  function avisar(msg, acao) {
    document.querySelector('.aviso')?.remove(); clearTimeout(tAviso);
    const a = el('div', { class: 'aviso', role: 'status' }, el('span', {}, msg), acao && el('button', { type: 'button', onclick: () => { a.remove(); acao.fn(); } }, acao.rot));
    document.body.append(a); tAviso = setTimeout(() => a.remove(), acao ? 7000 : 4500);
  }
  /** Reduz a imagem enviada e devolve data URL (WebP preserva transparência). */
  async function lerImagem(arq) {
    const url = URL.createObjectURL(arq);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const w = img.naturalWidth || 1000, h = img.naturalHeight || 1000, s = arq.type === 'image/svg+xml' ? 1000 / Math.max(w, h) : Math.min(1, 1600 / w, 6000 / h);
      const c = el('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.92);
    } finally { URL.revokeObjectURL(url); }
  }

  /* ---- estado ---- */
  let P = null, sel = 0, aba = 'cena', t = 0, tocando = false, marcas = [], linha, tela, relogioAnt = 0, tSalvar = 0, pedido = 0, previaAte = null, tMarca = 0, saindo = () => {};
  const refs = {};

  async function salvarAgora() {
    clearTimeout(tSalvar); tSalvar = 0;
    if (!P) return;
    P.alterado = Date.now();
    try { await window.Banco.salvar('projetos', P); navigator.storage?.persist?.(); if (refs.salvo) refs.salvo.textContent = 'Salvo neste navegador'; }
    catch (e) { if (refs.salvo) refs.salvo.textContent = 'Não foi possível salvar'; }
  }
  function mudou() {
    if (!P) return;
    linha = N.linhaDoTempo(P.cenas); t = Math.min(t, linha.total);
    if (refs.salvo) refs.salvo.textContent = 'Salvando…';
    clearTimeout(tSalvar); tSalvar = setTimeout(() => { salvarAgora(); conferirLeitura(); }, 600);
    desenharTrilha(); pintar();
  }
  /** Avisa no painel quando o texto da cena aberta ficou pequeno demais neste formato. */
  function conferirLeitura() {
    const cena = P && P.cenas[sel], alvo = refs.painel && refs.painel.querySelector('.leitura');
    if (!cena || !alvo) return;
    const F = FORMATOS[P.formato], c = el('canvas', { width: F.W / 8, height: F.H / 8 }).getContext('2d'), so = { ...P, cenas: [cena] };
    const ruim = D.temMiudo(() => [0.4, 0.95].forEach(f => window.Motor.desenhar(c, so, cena.duracao * f, P.formato)));
    alvo.textContent = ruim ? 'Tem texto comprido demais nesta cena: ele encolheu e fica difícil de ler no celular. Encurte para ganhar impacto.' : '';
  }
  addEventListener('pagehide', () => { if (tSalvar) salvarAgora(); });

  /* ---- prévia ---- */
  function pintar() { if (!pedido) pedido = requestAnimationFrame(quadro); }
  function quadro(agora) {
    pedido = 0;
    if (!P || !tela || !tela.isConnected) return;
    if (tocando) {
      const som = P.musica ? window.Som.tempo() : null;
      t = som === null ? t + Math.min(0.1, (agora - relogioAnt) / 1000) : som; relogioAnt = agora;
      if (previaAte !== null && t >= previaAte) { t = previaAte; tocar(false); }
      else if (t >= linha.total) { t = 0; if (P.musica) window.Som.tocar(P.musica, 0, linha.total); }
      pintar();
    }
    window.Motor.desenhar(tela.getContext('2d'), P, t, P.formato, linha);
    refs.agulha.style.left = (linha.total ? t / linha.total * 100 : 0) + '%';
    refs.tempo.textContent = `${relogio(t)} / ${relogio(linha.total)}`;
    refs.trilha.setAttribute('aria-valuenow', t.toFixed(1)); refs.trilha.setAttribute('aria-valuemax', linha.total.toFixed(1));
    refs.trilha.setAttribute('aria-valuetext', `${seg(t)} de ${seg(linha.total)}`);
  }
  function tocar(sim, ate = null) {
    previaAte = ate; tocando = sim && linha.total > 0; relogioAnt = performance.now();
    if (tocando && P.musica) window.Som.tocar(P.musica, t, linha.total); else window.Som.parar();
    refs.play.replaceChildren(icone(tocando ? 'pausar' : 'tocar')); refs.play.setAttribute('aria-label', tocando ? 'Pausar' : 'Tocar');
    pintar();
  }
  function irPara(v) { t = N.limitar(v, 0, linha.total); if (tocando && P.musica) window.Som.tocar(P.musica, t, linha.total); pintar(); }
  function selecionar(i, pular = true) {
    sel = N.limitar(i, 0, P.cenas.length - 1);
    if (pular && linha.itens[sel]) { if (tocando) tocar(false); const it = linha.itens[sel]; irPara(it.ini + (it.fim - it.ini) * 0.72); }
    desenharCenas(); desenharTrilha(); desenharPainel();
  }
  function ajustarTela() {
    if (!tela) return;
    const F = FORMATOS[P.formato], esc = Math.min(1, (devicePixelRatio > 1.25 ? 1280 : 960) / Math.max(F.W, F.H));
    tela.width = Math.round(F.W * esc); tela.height = Math.round(F.H * esc);
    refs.palco.dataset.formato = P.formato; pintar();
  }

  /* ---- campos de formulário ---- */
  let nCampo = 0;
  function campo(def, obj, aoMudar, refazer) {
    const cid = 'c' + (++nCampo), v = obj[def.id], poe = x => { obj[def.id] = x; aoMudar(); };
    if (def.tipo === 'opcoes') {
      return el('fieldset', { class: 'campo' + (def.meio ? ' meio' : '') }, el('legend', {}, def.rot),
        el('div', { class: 'opcoes' }, def.op.map(([val, rot]) => el('label', {}, el('input', { type: 'radio', name: cid, checked: v === val, onchange: () => { poe(val); if (def.refaz && refazer) refazer(); } }), el('span', {}, rot)))));
    }
    if (def.tipo === 'imagem') return campoImagem(def, v, x => { poe(x); if (refazer) refazer(); });
    const props = { id: cid, value: v || '', oninput: e => poe(e.target.value) };
    return el('div', { class: 'campo' + (def.meio ? ' meio' : '') }, el('label', { htmlFor: cid }, def.rot),
      def.tipo === 'area' ? el('textarea', { ...props, rows: 3 }) : el('input', { ...props, type: 'text' }), def.dica && el('p', { class: 'dica' }, def.dica));
  }
  function campoImagem(def, v, poe) {
    const entrada = el('input', { type: 'file', accept: 'image/*', class: 'oculto', 'aria-label': def.rot, onchange: async e => {
      const arq = e.target.files[0]; if (!arq) return;
      try { poe(await lerImagem(arq)); } catch (err) { avisar('Não consegui abrir essa imagem. Tente PNG, JPG ou WebP.'); }
    } });
    return el('div', { class: 'campo' }, el('span', { class: 'rot' }, def.rot),
      el('div', { class: 'imagem' }, v ? el('img', { src: D.resolver(v), alt: '' }) : el('span', { class: 'vazia' }),
        el('label', { class: 'botao leve' }, entrada, v ? 'Trocar' : 'Enviar imagem'), v && el('button', { type: 'button', class: 'botao leve', onclick: () => poe('') }, 'Remover')),
      def.dica && el('p', { class: 'dica' }, def.dica));
  }
  function campoLista(def, obj, aoMudar) {
    const lista = obj[def.id] = obj[def.id] || [], caixa = el('div', { class: 'campo' });
    const refaz = () => {
      caixa.replaceChildren(el('span', { class: 'rot' }, def.rot), ...lista.map((it, i) => el('div', { class: 'item' },
        el('div', { class: 'item-topo' }, el('b', {}, `${def.item} ${i + 1}`),
          btnIcone('cima', 'Mover para antes', () => { lista.splice(i - 1, 0, lista.splice(i, 1)[0]); aoMudar(); refaz(); }, { disabled: !i }),
          btnIcone('lixo', 'Remover', () => { lista.splice(i, 1); aoMudar(); refaz(); }, { disabled: lista.length < 2 })),
        el('div', { class: 'grade' }, def.sub.map(s => campo(s, it, aoMudar, refaz))))),
      lista.length < 8 && el('button', { type: 'button', class: 'botao leve cheia', onclick: () => {
        const novo = {}; def.sub.forEach(s => { novo[s.id] = s.tipo === 'opcoes' ? s.op[lista.length % s.op.length][0] : s.tipo === 'imagem' ? '' : 'Novo'; });
        lista.push(novo); aoMudar(); refaz();
      } }, icone('mais'), `Adicionar ${def.item.toLowerCase()}`));
    };
    refaz(); return caixa;
  }
  function deslizante(rot, v, min, max, passo, fmt, fn) {
    const cid = 'c' + (++nCampo), out = el('output', { htmlFor: cid }, fmt(v));
    return el('div', { class: 'campo' }, el('div', { class: 'linha-rot' }, el('label', { htmlFor: cid }, rot), out),
      el('input', { type: 'range', id: cid, min, max, step: passo, value: v, oninput: e => { out.textContent = fmt(+e.target.value); fn(+e.target.value); } }));
  }

  /* ---- painéis ---- */
  function desenharPainel() {
    refs.abas.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.aba === aba));
    refs.editor.dataset.aba = aba;
    const cx = refs.painel;
    if (aba === 'marca') cx.replaceChildren(...painelMarca());
    else if (aba === 'musica') cx.replaceChildren(...painelMusica());
    else { cx.replaceChildren(...painelCena()); conferirLeitura(); }
  }
  function painelCena() {
    const c = P.cenas[sel];
    if (!c) return [el('p', { class: 'vazio' }, 'Adicione uma cena para começar.')];
    const def = window.Cenas[c.tipo], mexeu = () => { mudou(); rotuloCena(sel); };
    return [
      el('h2', {}, def.nome),
      el('p', { class: 'leitura alerta', role: 'status' }),
      el('div', { class: 'grade' }, def.campos.filter(f => !f.se || f.se(c.dados)).map(f => (f.tipo === 'lista' ? campoLista(f, c.dados, mexeu) : campo(f, c.dados, mexeu, desenharPainel)))),
      el('hr'),
      deslizante('Duração', c.duracao, 1.2, 10, 0.1, seg, v => { c.duracao = v; mudou(); rotuloCena(sel); const it = linha.itens[sel]; irPara(it.ini + (it.fim - it.ini) * 0.72); }),
      sel > 0 && campo({ id: 'transicao', rot: 'Entrada da cena', tipo: 'opcoes', op: TRANSICOES }, c, () => {
        mudou(); tocar(false); const ini = linha.itens[sel].ini; // mostra só o trecho da transição
        irPara(ini - 0.6); tocar(true, Math.min(ini + 1.2, linha.total - 0.02));
      }),
    ].filter(Boolean);
  }
  async function guardarMarca() {
    const i = marcas.findIndex(m => m.id === P.marca.id), copia = structuredClone(P.marca);
    if (i < 0) marcas.push(copia); else marcas[i] = copia;
    clearTimeout(tMarca); tMarca = 0;
    try { await window.Banco.salvar('marcas', copia); } catch (e) { avisar('Não foi possível salvar a marca neste navegador.'); }
  }
  function painelMarca() {
    const m = P.marca, mexeu = () => { mudou(); clearTimeout(tMarca); tMarca = setTimeout(guardarMarca, 500); };
    const hexa = el('input', { type: 'text', value: m.cor, maxLength: 7, 'aria-label': 'Código da cor', oninput: e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { m.cor = cor.value = e.target.value; mexeu(); } } });
    const cor = el('input', { type: 'color', value: m.cor, id: 'cor-marca', oninput: e => { m.cor = hexa.value = e.target.value; mexeu(); } });
    return [
      el('h2', {}, 'Marca'),
      el('div', { class: 'campo' }, el('label', { htmlFor: 'sel-marca' }, 'Marca deste vídeo'),
        el('select', { id: 'sel-marca', onchange: async e => {
          if (tMarca) await guardarMarca();
          if (e.target.value === '+') { P.marca = { ...structuredClone(MARCA), id: id(), nome: 'Nova marca', cor: '#0f7a5a' }; await guardarMarca(); }
          else P.marca = structuredClone(marcas.find(x => x.id === e.target.value));
          mudou(); desenharPainel();
        } }, marcas.map(x => el('option', { value: x.id, selected: x.id === m.id }, x.nome || 'Sem nome')), el('option', { value: '+' }, 'Criar nova marca…')),
        el('p', { class: 'dica' }, 'O que você mudar aqui fica salvo para os próximos vídeos. Vídeos antigos não mudam.')),
      campo({ id: 'nome', rot: 'Nome', tipo: 'texto' }, m, mexeu),
      el('div', { class: 'campo' }, el('label', { htmlFor: 'cor-marca' }, 'Cor principal'), el('div', { class: 'cor' }, cor, hexa)),
      el('fieldset', { class: 'campo' }, el('legend', {}, 'Fonte'), el('div', { class: 'fontes' }, Object.entries(D.FONTES).map(([k, f]) => el('label', {},
        el('input', { type: 'radio', name: 'fonte', checked: m.fonte === k, onchange: async () => { m.fonte = k; await window.Motor.preparar(P); mexeu(); } }),
        el('span', { style: `font-family:"${f.familia}";font-weight:${f.peso}` }, f.nome))))),
      campoImagem({ rot: 'Logo', dica: 'PNG com fundo transparente. Sem logo, usamos as iniciais e o nome.' }, m.logo, v => { m.logo = v; mexeu(); desenharPainel(); }),
      m.logo && el('label', { class: 'chave' }, el('input', { type: 'checkbox', checked: m.logoUmaCor, onchange: e => { m.logoUmaCor = e.target.checked; mexeu(); } }), el('span', {}, 'Logo em uma cor só, que muda conforme o fundo')),
      marcas.length > 1 && el('button', { type: 'button', class: 'botao leve perigo', onclick: async () => {
        const velha = structuredClone(P.marca); marcas = marcas.filter(x => x.id !== velha.id); await window.Banco.apagar('marcas', velha.id);
        P.marca = structuredClone(marcas[0]); mudou(); desenharPainel();
        avisar(`Marca "${velha.nome}" apagada.`, { rot: 'Desfazer', fn: async () => { P.marca = velha; await guardarMarca(); mudou(); desenharPainel(); } });
      } }, 'Apagar esta marca'),
    ].filter(Boolean);
  }
  /** Leva cada corte para a batida mais próxima, com opção de desfazer. */
  function encaixar(msg, meia = P.musica.meia) {
    const m = P.musica, meiaAntes = m.meia, antes = new Map(P.cenas.map(c => [c, c.duracao])), duracoes = [...antes.values()];
    // Deslocar meia batida move todos os cortes juntos: basta mexer na primeira cena.
    if (meia !== meiaAntes) { m.meia = meia; duracoes[0] += (meia ? 30 : -30) / m.bpm; }
    N.ajustarCortes(duracoes, window.Som.batidasDoVideo(m)).forEach((d, i) => { P.cenas[i].duracao = d; });
    mudou(); desenharCenas();
    avisar(msg, { rot: 'Desfazer', fn: () => { m.meia = meiaAntes; antes.forEach((d, c) => { c.duracao = d; }); mudou(); desenharCenas(); desenharPainel(); } });
  }
  function painelMusica() {
    const m = P.musica;
    const entrada = el('input', { type: 'file', accept: 'audio/*', class: 'oculto', 'aria-label': 'Arquivo de música', onchange: async e => {
      const arq = e.target.files[0]; if (!arq) return;
      avisar('Analisando a música…'); tocar(false);
      const proj = P;
      try {
        const nova = await window.Som.criar(arq);
        if (P !== proj) return;
        P.musica = nova; mudou();
        if (nova.bpm) encaixar(`Música pronta (${nova.bpm} BPM). ${nova.clareza < 0.2 ? 'A batida é pouco marcada: confira de ouvido.' : 'Cortes encaixados na batida.'}`);
        else avisar('Música pronta, mas não achei uma batida clara. Os cortes ficaram como estavam.');
        desenharPainel();
      }
      catch (err) { avisar('Não consegui abrir esse áudio. Tente MP3, WAV ou M4A.'); }
    } });
    if (!m) return [el('h2', {}, 'Música'), el('p', { class: 'texto' }, 'Envie um áudio que você tenha direito de usar. O estúdio encontra a batida e pode encaixar os cortes nela.'), el('label', { class: 'botao cheia' }, entrada, 'Enviar música')];
    return [
      el('h2', {}, 'Música'),
      el('div', { class: 'faixa' }, el('b', {}, m.nome), el('span', {}, `${relogio(m.duracao).split(',')[0]} · ${m.bpm ? m.bpm + ' BPM' : 'sem batida clara'}`)),
      m.bpm ? el('button', { type: 'button', class: 'botao cheia', onclick: () => encaixar('Cortes encaixados na batida.') }, 'Encaixar cortes na batida') : null,
      m.bpm ? el('p', { class: 'dica' }, 'Ajusta a duração das cenas para cada corte cair em uma batida.') : null,
      m.bpm ? el('button', { type: 'button', class: 'botao leve cheia', onclick: () => encaixar('Cortes deslocados meia batida.', !m.meia) }, 'Deslocar meia batida') : null,
      m.bpm ? el('p', { class: 'dica' }, 'Use se, ao tocar, os cortes caírem entre as batidas.') : null,
      deslizante('Começar a música em', m.inicio, 0, Math.max(0, Math.floor(m.duracao - 3)), 0.1, seg, v => { m.inicio = v; mudou(); if (tocando) tocar(true); }),
      deslizante('Volume', m.volume, 0, 1, 0.05, v => Math.round(v * 100) + '%', v => { m.volume = v; mudou(); if (tocando) tocar(true); }),
      m.duracao - m.inicio < linha.total && el('p', { class: 'dica alerta' }, 'A música é mais curta que o vídeo: o final fica sem som.'),
      el('div', { class: 'linha' }, el('label', { class: 'botao leve' }, entrada, 'Trocar'), el('button', { type: 'button', class: 'botao leve', onclick: () => { tocar(false); P.musica = null; mudou(); desenharPainel(); } }, 'Remover')),
    ].filter(Boolean);
  }

  /* ---- cenas e trilha ---- */
  const resumo = c => { const d = c.dados; return String(d.texto || d.titulo || d.titulo1 || d.chamada || (d.valor && `${d.prefixo || ''}${d.valor}${d.sufixo || ''}`) || d.digitado || (d.itens && d.itens[0] && d.itens[0].texto) || '').replace(/\*/g, ''); };
  function rotuloCena(i) { const li = refs.cenas.children[i]; if (li) { li.querySelector('.res').textContent = resumo(P.cenas[i]); li.querySelector('.dur').textContent = seg(P.cenas[i].duracao); } }
  function mover(i, j) { if (j < 0 || j >= P.cenas.length || i === j) return; P.cenas.splice(j, 0, P.cenas.splice(i, 1)[0]); mudou(); selecionar(j); }
  function desenharCenas() {
    refs.cenas.replaceChildren(...P.cenas.map((c, i) => {
      const li = el('li', { class: i === sel ? 'ativa' : '', draggable: true,
        ondragstart: e => { e.dataTransfer.setData('text/plain', i); e.dataTransfer.effectAllowed = 'move'; }, ondragover: e => { e.preventDefault(); li.classList.add('alvo'); },
        ondragleave: () => li.classList.remove('alvo'), ondrop: e => { e.preventDefault(); li.classList.remove('alvo'); const de = parseInt(e.dataTransfer.getData('text/plain'), 10); if (P.cenas[de]) mover(de, i); } },
        el('button', { type: 'button', class: 'cena', 'aria-current': i === sel ? 'true' : null, onclick: () => { aba = 'cena'; selecionar(i); } },
          el('span', { class: 'num' }, i + 1), el('span', { class: 'txt' }, el('b', {}, window.Cenas[c.tipo].nome), el('span', { class: 'res' }, resumo(c))), el('span', { class: 'dur' }, seg(c.duracao))),
        i === sel && el('div', { class: 'acoes' },
          btnIcone('cima', 'Mover para antes', () => mover(i, i - 1), { disabled: i === 0 }), btnIcone('baixo', 'Mover para depois', () => mover(i, i + 1), { disabled: i === P.cenas.length - 1 }),
          btnIcone('copiar', 'Duplicar cena', () => { const n = structuredClone(c); n.id = id(); P.cenas.splice(i + 1, 0, n); mudou(); selecionar(i + 1); }),
          btnIcone('lixo', 'Apagar cena', () => { P.cenas.splice(i, 1); mudou(); selecionar(i); avisar('Cena apagada.', { rot: 'Desfazer', fn: () => { P.cenas.splice(i, 0, c); mudou(); selecionar(i); } }); }, { disabled: P.cenas.length < 2 })));
      return li;
    }));
  }
  function desenharTrilha() {
    if (!refs.blocos) return;
    refs.blocos.replaceChildren(...linha.itens.map(it => el('span', { class: 'bloco' + (it.i === sel ? ' ativa' : ''), style: `flex-grow:${it.fim - it.ini}` }, String(it.i + 1))));
    refs.batidas.replaceChildren(...window.Som.batidasDoVideo(P.musica).filter(b => b < linha.total).map(b => el('i', { style: `left:${b / linha.total * 100}%` })));
  }
  function escolherCena() {
    const d = el('dialog', { class: 'janela', onclose: () => d.remove() },
      el('div', { class: 'janela-topo' }, el('h2', {}, 'Adicionar cena'), btnIcone('x', 'Fechar', () => d.close())),
      el('div', { class: 'tipos' }, Object.entries(window.Cenas).map(([k, c]) => el('button', { type: 'button', onclick: () => { d.close(); P.cenas.splice(sel + 1, 0, novaCena(k)); mudou(); aba = 'cena'; selecionar(sel + 1); } }, el('b', {}, c.nome), el('span', {}, c.dica)))));
    document.body.append(d); d.showModal();
  }

  /* ---- exportação ---- */
  function baixar(blob, nome) { const u = URL.createObjectURL(blob); el('a', { href: u, download: nome }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  const arquivo = (f, ext) => `${(P.nome || 'video').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'video'}-${FORMATOS[f].prop.replace(':', 'x')}.${ext}`;
  function janelaExportar() {
    tocar(false);
    let ctl = null; const urls = [];
    const op = { formatos: new Set([P.formato]), fps: 30, desfoque: true };
    const corpo = el('div', { class: 'corpo' });
    const d = el('dialog', { class: 'janela exportar', oncancel: e => { if (ctl) e.preventDefault(); }, onclose: () => { if (ctl) ctl.abort(); urls.forEach(u => URL.revokeObjectURL(u)); d.remove(); } },
      el('div', { class: 'janela-topo' }, el('h2', {}, 'Exportar vídeo'), btnIcone('x', 'Fechar', () => d.close())), corpo);
    function opcoes(erro) {
      const ir = el('button', { type: 'button', class: 'botao forte cheia', onclick: gravar }, 'Exportar MP4');
      corpo.replaceChildren(...[
        erro && el('p', { class: 'erro', role: 'alert' }, erro),
        el('fieldset', { class: 'campo' }, el('legend', {}, 'Formatos'), el('div', { class: 'formatos' }, Object.entries(FORMATOS).map(([k, f]) => el('label', {},
          el('input', { type: 'checkbox', checked: op.formatos.has(k), onchange: e => { op.formatos[e.target.checked ? 'add' : 'delete'](k); ir.disabled = !op.formatos.size; } }),
          el('span', {}, el('i', { class: 'prop ' + k }), el('b', {}, `${f.nome} ${f.prop}`), el('small', {}, f.uso)))))),
        campo({ id: 'fps', rot: 'Fluidez', tipo: 'opcoes', op: [[30, '30 quadros/s'], [60, '60 quadros/s']] }, op, () => {}),
        el('label', { class: 'chave' }, el('input', { type: 'checkbox', checked: op.desfoque, onchange: e => { op.desfoque = e.target.checked; } }), el('span', {}, 'Desfoque de movimento (mais profissional, exporta mais devagar)')), ir].filter(Boolean));
    }
    async function gravar() {
      ctl = new AbortController(); const minha = ctl, proj = structuredClone(P), fila = [...op.formatos], prontos = [], ini = performance.now();
      const barra = el('progress', { max: 1, value: 0 }), rot = el('p', { class: 'texto', role: 'status' }, 'Preparando…'), falta = el('p', { class: 'dica' });
      corpo.replaceChildren(rot, barra, falta, el('p', { class: 'dica' }, 'Deixe esta aba aberta até terminar.'), el('button', { type: 'button', class: 'botao leve cheia', onclick: () => minha.abort() }, 'Cancelar'));
      const acordada = await navigator.wakeLock?.request('screen').catch(() => null); // a tela não apaga no meio
      try {
        for (let i = 0; i < fila.length; i++) {
          rot.textContent = `Gravando ${FORMATOS[fila[i]].nome.toLowerCase()} (${i + 1} de ${fila.length})`;
          const r = await window.Exportador.exportar(proj, { formato: fila[i], fps: op.fps, desfoque: op.desfoque, sinal: minha.signal, aoProgredir: p => {
            const g = (i + p) / fila.length; barra.value = g;
            if (g > 0.04) { const s = Math.ceil((performance.now() - ini) / 1000 * (1 - g) / g); falta.textContent = s > 90 ? `Faltam cerca de ${Math.round(s / 60)} min` : `Faltam cerca de ${s} s`; }
          } });
          prontos.push({ f: fila[i], ...r });
        }
        ctl = null; if (d.isConnected) resultado(prontos);
      } catch (e) {
        ctl = null; if (!d.isConnected) return;
        if (e.name === 'AbortError') opcoes(); else { console.error(e); opcoes('A exportação falhou: ' + (e.message || 'erro desconhecido')); }
      } finally { acordada?.release().catch(() => {}); }
    }
    function resultado(prontos) {
      corpo.replaceChildren(...prontos.map(r => { const u = URL.createObjectURL(r.blob); urls.push(u);
        return el('div', { class: 'pronto' }, el('video', { src: u, controls: true, playsInline: true }), el('div', {}, el('b', {}, `${FORMATOS[r.f].nome} ${FORMATOS[r.f].prop}`), el('span', {}, (r.blob.size / 1048576).toFixed(1).replace('.', ',') + ' MB'),
          el('button', { type: 'button', class: 'botao forte', onclick: () => baixar(r.blob, arquivo(r.f, 'mp4')) }, icone('baixar'), 'Baixar'))); }),
        ...[...new Set(prontos.flatMap(r => r.avisos))].map(a => el('p', { class: 'dica alerta' }, a)), el('button', { type: 'button', class: 'botao leve cheia', onclick: () => opcoes() }, 'Exportar de novo'));
    }
    opcoes(window.Exportador.suportado() ? null : 'Este navegador não grava vídeo. Abra o estúdio no Chrome ou no Edge atualizado.');
    document.body.append(d); d.showModal();
  }
  async function baixarCapa() {
    const proj = P, f = P.formato, F = FORMATOS[f], c = el('canvas'); c.width = F.W; c.height = F.H;
    await window.Motor.preparar(proj); window.Motor.desenhar(c.getContext('2d'), proj, t, f, linha);
    c.toBlob(b => { baixar(b, arquivo(f, 'png')); pintar(); }, 'image/png');
  }

  /* ---- telas ---- */
  async function abrirEditor(proj) {
    saindo(); document.querySelector('.aviso')?.remove(); P = proj; sel = 0; aba = 'cena'; tocando = false; linha = N.linhaDoTempo(P.cenas);
    tela = el('canvas', { role: 'img', 'aria-label': 'Prévia do vídeo', onclick: () => tocar(!tocando) });
    refs.salvo = el('span', { class: 'salvo', role: 'status' }, P.alterado ? 'Salvo neste navegador' : '');
    refs.play = el('button', { type: 'button', class: 'play', 'aria-label': 'Tocar', onclick: () => tocar(!tocando) }, icone('tocar'));
    refs.tempo = el('span', { class: 'tempo' }); refs.agulha = el('i', { class: 'agulha' }); refs.blocos = el('div', { class: 'blocos' }); refs.batidas = el('div', { class: 'batidas' });
    let retomar = false; // arrastar na trilha pausa e depois continua
    const buscar = e => { const r = refs.trilha.getBoundingClientRect(), v = N.limitar((e.clientX - r.left) / r.width) * linha.total; irPara(v); return v; };
    refs.trilha = el('div', { class: 'trilha', role: 'slider', tabIndex: 0, 'aria-label': 'Posição no vídeo', 'aria-valuemin': 0,
      onpointerup: () => { if (retomar) tocar(true); retomar = false; }, onpointercancel: () => { retomar = false; },
      onpointerdown: e => { refs.trilha.setPointerCapture(e.pointerId); retomar = tocando; if (tocando) tocar(false); const v = buscar(e), i = linha.itens.findIndex(x => v < x.fim); if (i >= 0 && i !== sel) selecionar(i, false); },
      onpointermove: e => { if (e.buttons) buscar(e); },
      onkeydown: e => { const k = { ArrowRight: 0.1, ArrowLeft: -0.1 }[e.key]; if (k) { e.preventDefault(); irPara(t + k); } } }, refs.blocos, refs.batidas, refs.agulha);
    refs.palco = el('div', { class: 'palco' }, tela);
    refs.cenas = el('ol', { class: 'cenas' }); refs.painel = el('div', { class: 'painel', role: 'tabpanel' });
    refs.abas = el('div', { class: 'abas', role: 'tablist' }, [['cenas', 'Cenas'], ['cena', 'Editar'], ['marca', 'Marca'], ['musica', 'Música']].map(([k, r]) => el('button', { type: 'button', role: 'tab', 'data-aba': k, onclick: () => { aba = k; desenharPainel(); } }, r)));
    refs.editor = el('div', { class: 'editor' },
      el('header', { class: 'topo' }, btnIcone('voltar', 'Voltar para os vídeos', inicio),
        el('div', { class: 'nome' }, el('input', { type: 'text', value: P.nome, 'aria-label': 'Nome do vídeo', oninput: e => { P.nome = e.target.value; mudou(); } }), refs.salvo),
        el('div', { class: 'formato', role: 'group', 'aria-label': 'Formato' }, Object.entries(FORMATOS).map(([k, f]) => el('button', { type: 'button', 'aria-pressed': P.formato === k, title: `${f.nome}: ${f.uso}`, onclick: e => {
          P.formato = k; e.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); ajustarTela(); mudou();
        } }, el('i', { class: 'prop ' + k }), f.prop))),
        el('button', { type: 'button', class: 'botao forte', onclick: janelaExportar }, 'Exportar')),
      el('aside', { class: 'esq' }, refs.cenas, el('button', { type: 'button', class: 'botao leve cheia', onclick: escolherCena }, icone('mais'), 'Adicionar cena')),
      el('main', { class: 'meio-tela' }, refs.palco, el('div', { class: 'controles' }, refs.play, refs.tempo, el('button', { type: 'button', class: 'botao leve capa', onclick: baixarCapa }, 'Baixar capa')), refs.trilha),
      el('aside', { class: 'dir' }, refs.abas, refs.painel));
    raiz.replaceChildren(refs.editor);
    ajustarTela(); desenharCenas(); desenharTrilha(); desenharPainel();
    const tecla = e => { if (e.code === 'Space' && !e.target.closest('input,textarea,select,button,dialog')) { e.preventDefault(); tocar(!tocando); } };
    addEventListener('keydown', tecla); saindo = () => { removeEventListener('keydown', tecla); saindo = () => {}; };
    await window.Motor.preparar(P);
    if (P !== proj) return;
    if (!calmo) tocar(true); else irPara(1.2);
  }

  async function inicio() {
    saindo(); window.Som.parar(); tocando = false; document.querySelector('.aviso')?.remove();
    if (P && tMarca) await guardarMarca();
    if (P && tSalvar) await salvarAgora(); // só guarda o que foi alterado
    P = null; tela = null; scrollTo(0, 0);
    let projetos = [];
    try { projetos = (await window.Banco.listar('projetos')).sort((a, b) => (b.alterado || 0) - (a.alterado || 0)); marcas = await window.Banco.listar('marcas'); }
    catch (e) { avisar('Este navegador bloqueou o armazenamento: seus vídeos não ficarão salvos.'); }
    if (!marcas.length) { marcas = [structuredClone(MARCA)]; window.Banco.salvar('marcas', marcas[0]).catch(() => {}); }
    let marcaId = marcas[0].id;
    if (projetos[0] && marcas.some(m => m.id === projetos[0].marca.id)) marcaId = projetos[0].marca.id;

    const amostras = [];
    const cartoes = Object.keys(MODELOS).map(k => {
      const c = el('canvas', { width: 324, height: 576 }), a = { c, proj: null, t: 1.6 }; a.k = k; amostras.push(a);
      return el('button', { type: 'button', class: 'modelo', onclick: () => abrirEditor(novoProjeto(k, marcas.find(m => m.id === marcaId))) }, el('span', {}, el('b', {}, MODELOS[k].nome), el('span', {}, MODELOS[k].desc)), c);
    });
    const aplicar = async () => { for (const a of amostras) { a.proj = novoProjeto(a.k, marcas.find(m => m.id === marcaId)); await window.Motor.preparar(a.proj); a.linha = N.linhaDoTempo(a.proj.cenas); window.Motor.desenhar(a.c.getContext('2d'), a.proj, a.t, 'v', a.linha); } };
    const lista = el('ul', { class: 'projetos' });
    const listar = () => lista.replaceChildren(...projetos.map(p => {
      const c = el('canvas', { width: 108, height: 108 });
      window.Motor.preparar(p).then(() => { const g = el('canvas', { width: 216, height: 216 }).getContext('2d'); window.Motor.desenhar(g, p, Math.min(1.6, N.linhaDoTempo(p.cenas).total * 0.7), 'q'); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(g.canvas, 0, 0, 108, 108); });
      return el('li', {}, el('button', { type: 'button', class: 'projeto', onclick: () => abrirEditor(p) }, c, el('span', {}, el('b', {}, p.nome || 'Sem nome'), el('span', {}, `${p.marca.nome} · ${seg(N.linhaDoTempo(p.cenas).total)} · ${new Date(p.alterado).toLocaleDateString('pt-BR')}`))),
        btnIcone('copiar', `Duplicar ${p.nome}`, async () => { const n = { ...structuredClone(p), id: id(), nome: p.nome + ' (cópia)', alterado: Date.now() }; await window.Banco.salvar('projetos', n); projetos.unshift(n); listar(); }),
        btnIcone('lixo', `Apagar ${p.nome}`, async () => { await window.Banco.apagar('projetos', p.id); projetos = projetos.filter(x => x !== p); listar(); avisar('Vídeo apagado.', { rot: 'Desfazer', fn: async () => { await window.Banco.salvar('projetos', p); inicio(); } }); }));
    }));
    listar();
    const casa = el('div', { class: 'casa' },
      el('header', {}, el('img', { src: 'icone.svg', alt: '', width: 36, height: 36 }), el('b', {}, 'Modo rápido'), el('a', { class: 'botao leve', href: 'index.html', style: 'margin-left:auto' }, 'Abrir o Motion Studio X')),
      el('main', {}, el('div', { class: 'chamada' }, el('h1', {}, 'Que vídeo vamos fazer?'),
        el('label', { class: 'marca-sel' }, 'Marca', el('select', { onchange: e => { marcaId = e.target.value; aplicar(); } }, marcas.map(m => el('option', { value: m.id, selected: m.id === marcaId }, m.nome || 'Sem nome'))))),
        el('div', { class: 'modelos' }, cartoes),
        projetos.length ? el('section', {}, el('h2', {}, 'Seus vídeos'), lista) : null));
    raiz.replaceChildren(casa);
    await aplicar();
    // Anima um cartão por quadro, em rodízio, para não pesar.
    let vez = 0, ant = performance.now();
    const girar = agora => {
      if (!casa.isConnected) return;
      const dt = Math.min(0.1, (agora - ant) / 1000); ant = agora;
      amostras.forEach(a => { a.t = (a.t + dt) % a.linha.total; });
      const a = amostras[vez++ % amostras.length], r = a.c.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) window.Motor.desenhar(a.c.getContext('2d'), a.proj, a.t, 'v', a.linha);
      requestAnimationFrame(girar);
    };
    if (!calmo) requestAnimationFrame(girar);
  }

  D.aoCarregar(() => { if (P) pintar(); });
  inicio();
})();
