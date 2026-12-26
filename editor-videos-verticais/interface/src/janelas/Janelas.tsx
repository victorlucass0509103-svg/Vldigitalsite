import { JanelaComandos } from '../editor/Pedir.tsx';
import { usar } from '../nucleo/estado.ts';
import { JanelaAssistir } from './Assistir.tsx';
import { JanelaExportar, JanelaFila } from './Exportar.tsx';
import { JanelaContinuo, JanelaMidias, JanelaPonto, JanelaRecorte } from './Fotos.tsx';
import { JanelaGravarVideo } from './GravarVideo.tsx';
import { JanelaGravarVoz } from './GravarVoz.tsx';
import { JanelaCopias, JanelaProjetos } from './Projetos.tsx';
import { JanelaVozes } from './Vozes.tsx';
export function Janelas() {
  const j = usar((e) => e.janela); if (!j) return null;
  switch (j.tipo) {
    case 'projetos': return <JanelaProjetos />; case 'copias': return <JanelaCopias />; case 'vozes': return <JanelaVozes />; case 'fila': return <JanelaFila />; case 'comandos': return <JanelaComandos />;
    case 'exportar': return <JanelaExportar ids={j.versoes} />; case 'assistir': return <JanelaAssistir key={j.versaoId} id={j.versaoId} />;
    case 'gravar-voz': return <JanelaGravarVoz key={j.falaId} falaId={j.falaId} />; case 'gravar-video': return <JanelaGravarVideo key={j.cenaId} cenaId={j.cenaId} />;
    case 'recorte': return <JanelaRecorte produtoId={j.produtoId} midiaId={j.midiaId} />; case 'ponto': return <JanelaPonto produtoId={j.produtoId} funcaoId={j.funcaoId} />;
    case 'midias': return <JanelaMidias cenaId={j.cenaId} />; case 'continuo': return <JanelaContinuo midiaId={j.midiaId} cenas={j.cenas} />;
  }
}
