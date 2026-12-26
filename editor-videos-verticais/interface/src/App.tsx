import { useEffect } from 'react';
import { usarArquivos } from './local/arquivos.ts';
import { Avisos } from './componentes/ui.tsx';
import { Editor } from './editor/Editor.tsx';
import { abrirDoEndereco, usar } from './nucleo/estado.ts';
import { lerFila } from './nucleo/fila.ts';
import { lerVozes } from './nucleo/vozes.ts';
import { retomarPreparos } from './nucleo/envios.ts';
import { Janelas } from './janelas/Janelas.tsx';
import { Cabecalho, FaixaConflito } from './telas/Cabecalho.tsx';
import { Ficha } from './telas/Ficha.tsx';
import { Pedido } from './telas/Pedido.tsx';
import { Versoes } from './telas/Versoes.tsx';

export function App() {
  const tela = usar((e) => e.tela), id = usar((e) => e.projeto.id);
  usarArquivos((e) => e.versao); // quando um arquivo chega do armazenamento, a tela é refeita para mostrá-lo
  useEffect(() => { void abrirDoEndereco(); void lerFila(); void lerVozes(); }, []);
  useEffect(() => { retomarPreparos(); }, [id]);
  return <div className={`app app-${tela}`}><Cabecalho /><FaixaConflito />{tela === 'pedido' && <Pedido key={id} />}{tela === 'ficha' && <Ficha key={id} />}{tela === 'versoes' && <Versoes key={id} />}{tela === 'editor' && <Editor key={id} />}<Janelas /><Avisos /></div>;
}
