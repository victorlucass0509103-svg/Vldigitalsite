import { useEffect } from 'react';
import { montagem } from '../../../motor/tempo.ts';
import { Previa } from '../componentes/Quadro.tsx';
import { Botao, Dialogo, fecharJanela } from '../componentes/ui.tsx';
import { Percurso, Transporte } from '../editor/Transporte.tsx';
import { abrirJanela, irPara, usar } from '../nucleo/estado.ts';
import { tocador } from '../nucleo/tocador.ts';
export function JanelaAssistir({ id }: { id: string }) {
  const pr = usar((e) => e.projeto), v = pr.versoes.find((x) => x.id === id); useEffect(() => { const t = setTimeout(() => void tocador.tocar(0), 60); return () => { clearTimeout(t); tocador.pausar(); }; }, [id]); if (!v) return null; const total = montagem(v).duracao, n = pr.versoes.findIndex((x) => x.id === id), ir = (d: number) => { const x = pr.versoes[n + d]; if (x) abrirJanela({ tipo: 'assistir', versaoId: x.id }); };
  return <Dialogo className="assistir" titulo={v.nome} fechar={fecharJanela} rodape={<>{pr.versoes.length > 1 && <><Botao tom="leve" icone="esquerda" disabled={n <= 0} onClick={() => ir(-1)}>Anterior</Botao><Botao tom="leve" disabled={n >= pr.versoes.length - 1} onClick={() => ir(1)}>Próxima</Botao></>}<Botao tom="cheio" onClick={() => { fecharJanela(); irPara('editor', id); }}>Editar esta</Botao></>}><div className="assistir-tela"><Previa key={id} projeto={pr} versao={v} /></div><div className="junto"><Transporte total={total} simples /><Percurso total={total} /></div></Dialogo>;
}
