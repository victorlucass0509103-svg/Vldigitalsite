import { useEffect, useRef, useState } from 'react';
import * as Ed from '../../../motor/edicao.ts';
import { duracaoEstimada } from '../../../motor/fala.ts';
import { Icone } from '../componentes/icones.tsx';
import { Botao, Dialogo, fecharJanela, seg } from '../componentes/ui.tsx';
import { ouvirFala } from '../nucleo/acoes.ts';
import { abrirJanela, avisar, naVersao, usar, versaoDe } from '../nucleo/estado.ts';
import { enviarArquivo, escolherArquivos } from '../nucleo/envios.ts';
import { TIPO_AUDIO, extensaoDe, useGravador } from '../nucleo/gravador.ts';
import { tocador } from '../nucleo/tocador.ts';

const RESTRICOES: MediaStreamConstraints = { audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } };
export function Medidor({ nivel }: { nivel: React.RefObject<number> }) { const r = useRef<HTMLElement>(null); useEffect(() => { let q = 0; const f = () => { if (r.current) r.current.style.transform = `scaleX(${nivel.current ?? 0})`; q = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(q); }, [nivel]); return <div className="medidor" aria-hidden="true"><i ref={r} /></div>; }
export function JanelaGravarVoz({ falaId }: { falaId: string }) {
  const v = usar((e) => versaoDe(e)), a = v && Ed.acharFala(v, falaId), [oc, setOc] = useState(false), alvo = a ? (a.fala.origem === 'sem-voz' ? duracaoEstimada(a.fala.texto) : a.fala.duracao) : 2, g = useGravador({ restricoes: RESTRICOES, oque: 'microfone', tipo: TIPO_AUDIO, contagem: 2, limite: Math.max(12, alvo * 4) }); useEffect(() => { tocador.pausar(); }, []);
  if (!v || !a) return null; const quem = a.fala.quem === 'narrador' ? 'Narração' : v.elenco.find((e) => e.id === a.fala.quem)?.nome ?? 'Fala', it = v.elenco.find((e) => e.id === a.fala.quem), todas = v.cenas.filter((c) => !c.travada).flatMap((c) => c.falas).filter((f) => f.texto), prox = todas.slice(todas.findIndex((f) => f.id === falaId) + 1).find((f) => f.origem === 'sem-voz');
  const usarVoz = async (b: Blob, origem: 'gravada' | 'importada', seguir?: boolean) => { setOc(true); try { const m = await enviarArquivo(b instanceof File ? b : new File([b], `Fala de ${quem}.${extensaoDe(b.type)}`, { type: b.type }), { papel: 'voz', origem: origem === 'gravada' ? 'gravada' : 'enviada' }); if (!m) return; const r = naVersao('voz gravada', (x) => Ed.definirAudio(x, falaId, m, origem)); if (seguir && prox) { abrirJanela({ tipo: 'gravar-voz', falaId: prox.id }); return; } fecharJanela(); if (!r?.aviso) avisar('Voz no lugar. A cena se ajustou ao tempo da gravação.'); setTimeout(() => ouvirFala(falaId), 250); } finally { setOc(false); } };
  return <Dialogo titulo={`Gravar: ${quem}`} fechar={fecharJanela}>
    <blockquote className="ponto-texto">{a.fala.texto}</blockquote><p className="dica">{it?.jeito ? `${it.jeito} ` : ''}Tempo previsto: {seg(alvo)}. {a.fala.piada ? 'Faça uma pausa curta antes: é aqui que a piada fecha. ' : ''}Se passar um pouco, a cena estica junto.</p>
    {g.fase === 'problema' && g.problema ? <div className="aviso-caixa"><Icone nome="alerta" /><div><b>{g.problema.titulo}</b><p>{g.problema.texto}</p><div className="junto"><Botao tam="p" onClick={g.reabrir}>Tentar de novo</Botao><Botao tam="p" icone="importar" ocupado={oc} onClick={() => void escolherArquivos({ aceita: 'audio/*,video/*,.m4a' }).then(([f]) => f && usarVoz(f, 'importada'))}>Importar áudio</Botao></div></div></div>
      : g.fase === 'revisao' && g.url ? <div className="gravar-revisao"><audio src={g.url} controls autoPlay /><div className="junto junto-quebra"><Botao tom="cheio" icone="certo" ocupado={oc} onClick={() => void usarVoz(g.arquivo!, 'gravada')}>Usar esta</Botao>{prox && <Botao ocupado={oc} onClick={() => void usarVoz(g.arquivo!, 'gravada', true)}>Usar e gravar a próxima</Botao>}<Botao tom="leve" icone="girar" disabled={oc} onClick={g.refazer}>Gravar de novo</Botao></div></div>
        : <div className="gravar-area"><Medidor nivel={g.nivel} />{g.fase === 'gravando' ? <><p className="num gravando"><i />{seg(g.tempo)}</p><Botao tom="cheio" tam="g" icone="parar" onClick={g.parar}>Parar</Botao></> : g.fase === 'contando' ? <p className="contagem num" aria-live="assertive">{g.conta}</p> : <Botao tom="agora" tam="g" icone="microfone" disabled={g.fase !== 'pronto'} onClick={g.comecar}>{g.fase === 'abrindo' ? 'Abrindo o microfone…' : 'Gravar'}</Botao>}</div>}
  </Dialogo>;
}
