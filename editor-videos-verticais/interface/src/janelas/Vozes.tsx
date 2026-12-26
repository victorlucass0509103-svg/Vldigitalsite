import { useEffect } from 'react';
import { Icone } from '../componentes/icones.tsx';
import { Botao, Dialogo, Etiqueta, Progresso, fecharJanela } from '../componentes/ui.tsx';
import { type Pacote, lerVozes, pacote, usarVozes } from '../nucleo/vozes.ts';

function CartaoPacote({ p }: { p: Pacote }) {
  const andando = p.estado === 'baixando' || p.estado === 'instalando', mb = (n: number) => Math.round(n / 1e6);
  return <li className="pacote"><div><p><b>{p.nome}</b>{p.estado === 'instalado' && <Etiqueta tom="certo" icone="certo">Instalada</Etiqueta>}</p><p>{p.resumo}</p><small>{p.licenca} · baixa {p.baixaMB} MB, ocupa {p.ocupaMB} MB</small>{andando && <><Progresso valor={p.feito / Math.max(1, p.total)} rotulo={`Instalação: ${p.nome}`} /><small className="num">{p.estado === 'baixando' ? `Baixando ${mb(p.feito)} de ${mb(p.total)} MB` : 'Descompactando. Leva cerca de um minuto.'}</small></>}{p.estado === 'erro' && <p className="dica-erro">{p.erro}</p>}</div>{andando ? <Botao tam="p" onClick={() => void pacote(p.id, 'cancelar')}>Cancelar</Botao> : p.estado === 'instalado' ? <Botao tam="p" tom="leve" onClick={() => void pacote(p.id, 'remover')}>Remover</Botao> : <Botao tam="p" tom={p.id === 'kokoro' ? 'cheio' : 'linha'} icone="baixar" onClick={() => void pacote(p.id, 'instalar')}>{p.estado === 'erro' ? 'Tentar de novo' : 'Instalar'}</Botao>}</li>;
}
export function JanelaVozes() {
  const ps = usarVozes((e) => e.pacotes), motor = usarVozes((e) => e.motor), lido = usarVozes((e) => e.lido); useEffect(() => { void lerVozes(); }, []);
  return <Dialogo largo titulo="Vozes e integrações" fechar={fecharJanela}>
    <section className="integracao"><h3>Vozes que rodam neste computador</h3><p>Opcionais e grátis. Depois de instaladas, funcionam sem internet e podem ser usadas no vídeo final. A instalação só baixa arquivos: nenhum texto, foto ou gravação é enviado.</p>{lido && !motor && <p className="aviso-caixa"><Icone nome="alerta" tam={18} />O programa de voz não foi instalado neste computador. Gravar e importar áudio continuam funcionando. Para tentar de novo, feche o editor e abra o INICIAR.bat.</p>}<ul className="pacotes">{ps.map((p) => <CartaoPacote key={p.id} p={p} />)}</ul></section>
    <section className="integracao"><h3>O que cada recurso produz e envia</h3><table className="tabela"><thead><tr><th>Recurso</th><th>Produz</th><th>Custo</th><th>O que sai do computador</th></tr></thead><tbody><tr><td>Vozes locais</td><td>Falas em português, no arquivo final</td><td>Nenhum</td><td>Nada</td></tr><tr><td>Microfone e câmera</td><td>Sua voz e suas tomadas</td><td>Nenhum</td><td>Nada</td></tr><tr><td>Voz do sistema</td><td>Leitura só na prévia; não entra no arquivo</td><td>Nenhum</td><td>Depende do navegador: algumas vozes “online” leem o texto pela internet</td></tr><tr><td>Copiar instruções da cena</td><td>Um texto para usar em outra ferramenta de vídeo</td><td>O da ferramenta que você escolher</td><td>Só o que você colar lá</td></tr></tbody></table><p>Este editor não tem serviço de IA na internet ligado. Roteiros, desenhos, legendas e comandos escritos funcionam com modelos locais.</p></section>
  </Dialogo>;
}
