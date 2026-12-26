// Histórias originais. Cada fala vem como “quem|texto”; (1.1) é a pausa antes dela e * marca a piada.
// D = quem duvida ou se acha especialista, P = a outra pessoa, T = terceira pessoa, N = narração.
// {o} {um} {esse}… concordam com o produto; {F1} {F2} são as funções informadas na ficha.
import type { Gesto } from '../acoes/camera.ts';
import type { Icone } from '../desenho/aderecos.ts';

export interface Falas { d: string[]; n: string[]; /** Variantes para objetos de chão, em que a pessoa está sentada ou ao lado. */ dg?: string[]; ng?: string[] }
export interface Pessoa { modelo: string; papel: string; /** Como a narração chama. */ narr: string; /** Como a fala direta chama. */ direta: string }
export interface ArcoA {
  id: string; nome: string; cenario: string; quem: string; contexto: string; desfecho: string;
  D: Pessoa; P: Pessoa; T?: Pessoa;
  gancho: Falas & { acao: 'entra' | 'improviso'; variante?: number };
  duvida: Falas; acomoda: Falas; desculpa: Falas & { acao: 'esconde' | 'disputa' }; volta: Falas;
  final: Falas & { acao: 'barulho' | 'flagra' | 'bilhete'; placa?: string; bilhete?: string; quem?: 'p3' };
  testes: number[]; musica: string;
  /** Outro começo e outro fim para as mesmas pessoas. */
  alt: { nome: string; desfecho: string; gancho: ArcoA['gancho']; final: ArcoA['final'] };
}

export const ARCOS_A: ArcoA[] = [
  {
    id: 'reuniao', nome: 'Tô em reunião', cenario: 'escritorio', quem: 'Seu Jorge e Téo, pai e filho', contexto: 'Escritório em casa, no meio da tarde', desfecho: 'O pai se tranca com {o} e jura que está em reunião', musica: 'musica-curiosa', testes: [0, 4, 6],
    D: { modelo: 'jorge', papel: 'pai', narr: 'o Seu Jorge', direta: 'meu pai' }, P: { modelo: 'teo', papel: 'filho', narr: 'o Téo', direta: 'meu irmão' },
    gancho: { acao: 'entra', d: ['D|Opa. O que é isso {onde}?', 'P|É {omeu}, pai. Chegou hoje.', 'D|E desde quando a gente precisa disso?'], n: ['N|{D} entrou no escritório e travou na porta.', 'N|Tinha {um} {onde}.', 'N|A cara dele já dizia tudo.'] },
    duvida: { d: ['D|Tá, mas isso aí é coisa de gente nova.', 'P|Então solta, pai.', 'D|Tô só conferindo.'], n: ['N|Ele decretou: isso é coisa de gente nova.', 'N|Falou sem soltar.', 'N|Estava só conferindo.'] },
    acomoda: { d: ['D|Deixa eu testar só mais uma vez.', 'P|O senhor já testou cinco.', 'D|Essa é pra ter certeza.'], n: ['N|Pediu só mais um teste.', 'N|Já era o quinto.', 'N|Esse, segundo ele, era pra ter certeza.'] },
    desculpa: { acao: 'esconde', d: ['P|Pai, agora eu preciso usar.', 'D|(1.2)*Usar o quê?', 'P|{O}, pai.', 'D|Ah, {essep}. Tá ocupado.'], n: ['N|Pediram {o} de volta.', 'N|(1.1)Ele olhou para o teto.', 'N|*E perguntou: que {curto}?'], dg: ['P|Pai, agora eu preciso usar.', 'D|(1.2)*Usar o quê?', 'P|{O}, pai.', 'D|Ah, {essep}. Tá com gente.'] },
    alt: { nome: 'Era só poeira', desfecho: 'O pai é flagrado com {o} e diz que estava limpando', gancho: { acao: 'entra', variante: 0, d: ['D|Téo, alguém esqueceu isso aqui?', 'P|Ninguém esqueceu, pai. É {omeu}.', 'D|Isso vai juntar poeira, hein.'], n: ['N|{D} achou que era engano.', 'N|Não era. Era {um}.', 'N|Avisou que ia juntar poeira.'] }, final: { acao: 'flagra', d: ['D|*Eu tava limpando. Tinha poeira.'], n: ['N|Acenderam a luz.', 'N|*Estava tirando a poeira, ele disse.'] } },
    volta: { d: ['P|Ué.', 'P|Tava aqui agora mesmo.'], n: ['N|Cinco minutos depois, só tinha o lugar vazio.'] },
    final: { acao: 'barulho', placa: 'Em reunião', d: ['D|*Não entra! Tô em reunião!'], n: ['N|Atrás da porta, um barulho.', 'N|*E uma voz: não entra, tô em reunião!'] },
  },
  {
    id: 'emprestimo', nome: 'Empréstimo de avó', cenario: 'sala', quem: 'Dona Cida e Nina, avó e neta', contexto: 'Sala de casa, antes da novela', desfecho: 'A luz acende e a avó é flagrada agarrada {ao}', musica: 'musica-leve', testes: [1, 3, 5],
    D: { modelo: 'cida', papel: 'avó', narr: 'a Dona Cida', direta: 'minha avó' }, P: { modelo: 'nina', papel: 'neta', narr: 'a Nina', direta: 'minha irmã' },
    gancho: { acao: 'entra', d: ['D|Menina, quem deixou isso {onde}?', 'P|Fui eu, vó. É {omeu}.', 'D|Na minha época a gente se virava.'], n: ['N|{D} parou a casa inteira por causa {do}.', 'N|Na época dela, ninguém precisava disso.', 'N|E cruzou os braços pra provar.'] },
    duvida: { d: ['D|Muito moderno pro meu gosto.', 'P|A senhora não tira a mão, vó.', 'D|É só pra ver o acabamento.'], n: ['N|Achou moderno demais.', 'N|Falou isso sem tirar a mão.', 'N|Era só pra ver o acabamento.'] },
    acomoda: { d: ['D|Deixa aqui pertinho de mim.', 'P|Mas vó, é {meup}.', 'D|Eu sei. Eu só vigio.'], n: ['N|Pediu pra deixar pertinho.', 'N|Não era pra usar, não.', 'N|Era só pra vigiar.'] },
    desculpa: { acao: 'esconde', d: ['P|Vó, posso levar agora?', 'D|(1.2)Leva a televisão.', 'P|A televisão?', 'D|*Leva as novelas também.'], n: ['N|{P} pediu de volta.', 'N|(1.1)Ela ofereceu a televisão no lugar.', 'N|*Com as novelas junto.'] },
    alt: { nome: 'Tô cochilando', desfecho: 'A avó finge que está cochilando com {o} no quarto', gancho: { acao: 'entra', variante: 1, d: ['D|Nina, que novidade é essa {onde}?', 'P|É {omeu}, vó. Quer ver?', 'D|Ver, não. Mas mostra.'], n: ['N|{D} disse que não queria nem ver.', 'N|Depois pediu pra mostrar.', 'N|Só pra não fazer desfeita.'] }, final: { acao: 'barulho', placa: 'Cochilando', d: ['D|*Tô cochilando, minha filha!'], n: ['N|Do quarto dela, um barulho.', 'N|*Tô cochilando, ela respondeu.'] } },
    volta: { d: ['P|Vó?', 'P|Cadê {o}?'], n: ['N|De noite, a casa ficou em silêncio.', 'N|E {o} {sumiu}.'] },
    final: { acao: 'flagra', d: ['D|*É empréstimo. De avó.'], n: ['N|Acenderam a luz.', 'N|*É empréstimo, ela jurou. De avó.'] },
  },
  {
    id: 'bilhete', nome: 'Levei pro trabalho', cenario: 'cozinha', quem: 'Beto e Lia, casados', contexto: 'Cozinha, no meio de uma receita', desfecho: 'Beto leva {o} para o trabalho e deixa um bilhete', musica: 'musica-cozinha', testes: [2, 0, 7],
    D: { modelo: 'beto', papel: 'marido', narr: 'o Beto', direta: 'meu cunhado' }, P: { modelo: 'lia', papel: 'esposa', narr: 'a Lia', direta: 'minha irmã' },
    gancho: { acao: 'improviso', d: ['D|Posso tirar {esseImp} daqui?', 'P|Não! Era isso que segurava tudo!', 'D|Agora não segura mais.'], n: ['N|{D} só queria tirar {aImp} do caminho.', 'N|Era {aImp} que segurava tudo.', 'N|Agora não segura mais.'] },
    duvida: { d: ['D|Eu acho que a gente nem precisava.', 'P|Fala isso pra {aImp}.', 'D|A gente não tá se falando.'], n: ['N|Ele garantiu que nem precisava.', 'N|{P} só olhou pra {aImp}.', 'N|Ele mudou de assunto.'] },
    acomoda: { d: ['D|Deixa eu ficar com {ele} um pouquinho.', 'P|Um pouquinho quanto?', 'D|Até sexta.'], n: ['N|Pediu emprestado um pouquinho.', 'N|Perguntaram quanto era um pouquinho.', 'N|Ele disse: até sexta.'] },
    desculpa: { acao: 'esconde', d: ['P|Beto, agora é a minha vez.', 'D|(1.2)A sua vez foi ontem.', 'P|Ontem a gente nem tinha isso.', 'D|*Por isso que passou rápido.'], n: ['N|{P} disse que era a vez dela.', 'N|(1.1)Ele disse que a vez dela tinha sido ontem.', 'N|*Ontem nem tinha {curto}.'] },
    alt: { nome: 'Só lavando a mão', desfecho: 'Beto se tranca com {o} e diz que está lavando a mão', gancho: { acao: 'improviso', d: ['D|Deixa que eu arrumo isso aqui.', 'P|Não encosta {naImp}!', 'D|Eu não encostei. Eu puxei.'], n: ['N|{D} resolveu arrumar as coisas.', 'N|Pediram pra não encostar {naImp}.', 'N|Ele não encostou. Ele puxou.'] }, final: { acao: 'barulho', placa: 'Já volto', d: ['D|*Tô só lavando a mão!'], n: ['N|Da porta fechada, um barulho.', 'N|*Tô só lavando a mão, ele gritou.'] } },
    volta: { d: ['P|Beto?', 'P|Cadê {o}?'], n: ['N|No dia seguinte, nem ele, nem {o}.'] },
    final: { acao: 'bilhete', bilhete: 'Levei pro trabalho. Com amor, Beto.', d: ['P|*“Levei pro trabalho. Com amor, Beto.”'], n: ['N|Ficou só um bilhete.', 'N|*Levei pro trabalho. Com amor, Beto.'] },
  },
  {
    id: 'geladeira', nome: 'É a geladeira', cenario: 'varanda', quem: 'Davi e Rosa, vizinhos', contexto: 'Varanda, numa visita que era para ser rápida', desfecho: 'O vizinho some com {o} e culpa a geladeira pelo barulho', musica: 'musica-animada', testes: [6, 1, 4],
    D: { modelo: 'davi', papel: 'vizinho', narr: 'o Davi', direta: 'meu vizinho' }, P: { modelo: 'rosa', papel: 'dona da casa', narr: 'a Rosa', direta: 'minha tia' },
    gancho: { acao: 'entra', variante: 1, d: ['D|Rosa, vim só devolver o açúcar.', 'P|Pode entrar, Davi.', 'D|Peraí. O que é isso {onde}?'], n: ['N|{D} veio só devolver o açúcar.', 'N|Aí ele viu {o}.', 'N|E esqueceu do açúcar.'] },
    duvida: { d: ['D|Com todo respeito, eu ainda duvido.', 'P|Com todo respeito, continua testando.', 'D|Se você insiste.'], n: ['N|Com todo respeito, ele ainda duvidava.', 'N|Com todo respeito, continuou testando.', 'N|Só porque insistiram.'] },
    acomoda: { d: ['D|Rosa, vai olhar o feijão.', 'P|Que feijão?', 'D|Vai que tem um.'], n: ['N|Mandou a dona da casa olhar o feijão.', 'N|Não tinha feijão nenhum.', 'N|Mas vai que tem.'] },
    desculpa: { acao: 'esconde', d: ['P|Davi, o que tem aí atrás?', 'D|(1.2)*As minhas costas.', 'P|E atrás das costas?', 'D|A sua varanda.'], n: ['N|Perguntaram o que ele escondia.', 'N|(1.1)*As minhas costas, ele disse.', 'N|Estava escondendo mal.'], dg: ['P|Davi, você não ia embora?', 'D|(1.2)*Tô esperando esfriar.', 'P|Esfriar o quê?', 'D|A rua.'], ng: ['N|Perguntaram se ele não ia embora.', 'N|(1.1)*Estava esperando a rua esfriar.', 'N|Eram dez da manhã.'] },
    alt: { nome: 'Levei uma coisinha', desfecho: 'O vizinho devolve o açúcar e leva {o}', gancho: { acao: 'entra', variante: 0, d: ['D|Rosa, esse barulho é aqui?', 'P|Que barulho, Davi?', 'D|Nenhum. O que é isso {onde}?'], n: ['N|{D} veio reclamar de um barulho.', 'N|Não tinha barulho nenhum.', 'N|Mas tinha {um}.'] }, final: { acao: 'bilhete', bilhete: 'Devolvi o açúcar. Levei uma coisinha. Davi.', d: ['P|*“Devolvi o açúcar. Levei uma coisinha.”'], n: ['N|No lugar, só um bilhete.', 'N|*Devolvi o açúcar. Levei uma coisinha.'] } },
    volta: { d: ['P|Ué.', 'P|{SumiuC} {o}. E o açúcar também.'], n: ['N|Quando ela voltou, não tinha mais nada.', 'N|Nem o açúcar.'] },
    final: { acao: 'barulho', placa: 'Davi', d: ['D|*É a geladeira, Rosa!'], n: ['N|Do apartamento ao lado, um barulho.', 'N|*É a geladeira, ele gritou.'] },
  },
  {
    id: 'irmaos', nome: 'Quem briga fica sem', cenario: 'quarto', quem: 'Téo e Nina, irmãos', contexto: 'Quarto dividido, depois da escola', desfecho: 'Os irmãos brigam e a mãe fica com {o}', musica: 'musica-animada', testes: [5, 7, 2],
    D: { modelo: 'teo', papel: 'irmão', narr: 'o Téo', direta: 'meu filho' }, P: { modelo: 'nina', papel: 'irmã', narr: 'a Nina', direta: 'minha filha' }, T: { modelo: 'lia', papel: 'mãe', narr: 'a mãe', direta: 'minha esposa' },
    gancho: { acao: 'entra', d: ['D|Nina, tira isso do meu lado do quarto.', 'P|Isso é {meup}. É {um}.', 'D|Parece brinquedo.'], n: ['N|O quarto tem uma linha no meio.', 'N|E {o} estava do lado errado.', 'N|Pelo menos segundo {d}.'] },
    duvida: { d: ['D|Aposto que você nem sabe usar direito.', 'P|Aposto que você quer {um}.', 'D|Querer é uma palavra forte.'], n: ['N|Ele disse que não queria.', 'N|Só perguntou quanto faltava pra vez dele.', 'N|Mas querer, não queria.'] },
    acomoda: { d: ['D|Tá. Agora é a minha vez.', 'P|Cinco minutos.', 'D|Cinco minutos de quem?'], n: ['N|Combinaram de dividir.', 'N|Cinco minutos pra cada um.', 'N|Na vez dele, o relógio parou.'] },
    desculpa: { acao: 'disputa', d: ['P|Larga, Téo!', 'D|Larga você!', 'P|Eu vou contar até três.', 'D|(0.8)*Um, dois, quatro.'], n: ['N|A negociação foi muito madura.', 'N|Cada um puxou de um lado.', 'N|(0.8)*Contaram até três. Umas oito vezes.'] },
    alt: { nome: 'Boa noite, gente', desfecho: 'A mãe se tranca com {o} e dá boa noite', gancho: { acao: 'entra', variante: 1, d: ['D|Nina, me empresta seu carregador?', 'P|Não.', 'D|E {esse}?'], n: ['N|{D} entrou pra pedir um carregador.', 'N|Ouviu um não.', 'N|Aí ele viu {o}.'] }, final: { acao: 'barulho', placa: 'Dormindo', d: ['T|*Já é tarde, gente. Boa noite!'], n: ['N|Do outro quarto, um barulho conhecido.', 'N|*Boa noite, gente, {t} respondeu.'] } },
    volta: { d: ['P|Téo!', 'P|Cadê {o}?'], n: ['N|Viraram as costas por um segundo.', 'N|Um segundo.'] },
    final: { acao: 'flagra', quem: 'p3', d: ['T|*Quem briga, fica sem.'], n: ['N|{T} resolveu do jeito dela.', 'N|*Quem briga, fica sem.'] },
  },
  {
    id: 'presente', nome: 'Que presente?', cenario: 'sala', quem: 'Tia Rosa e Beto, tia e sobrinho', contexto: 'Sala, na véspera de um aniversário', desfecho: 'A tia fica com o presente e recomenda um perfume', musica: 'musica-caixinha', testes: [3, 6, 0],
    D: { modelo: 'rosa', papel: 'tia', narr: 'a tia Rosa', direta: 'minha tia' }, P: { modelo: 'beto', papel: 'sobrinho', narr: 'o Beto', direta: 'meu irmão' },
    gancho: { acao: 'entra', variante: 1, d: ['D|Beto, esse presente é pra quem?', 'P|Pra minha mãe, tia. É {um}.', 'D|Ih. Ela não vai usar.'], n: ['N|Era pra ser um presente.', 'N|{D} olhou e avisou: ela não vai usar.', 'N|Ninguém tinha perguntado.'] },
    duvida: { d: ['D|Sua mãe é difícil com essas coisas.', 'P|E a senhora?', 'D|Eu me adapto.'], n: ['N|Disse que a irmã era difícil com essas coisas.', 'N|Já ela se adaptava.', 'N|E foi se adaptando cada vez mais.'] },
    acomoda: { d: ['D|Ela não vai dar valor.', 'P|Tia, é presente.', 'D|Por isso mesmo. Eu valorizo.'], n: ['N|A irmã não ia dar valor.', 'N|Ela dava.', 'N|Dava tanto valor que não soltava.'] },
    desculpa: { acao: 'esconde', d: ['P|Tia, cadê o laço?', 'D|(1.2)Que laço?', 'P|O do presente.', 'D|*Que presente?'], n: ['N|Primeiro sumiu o laço.', 'N|(1.1)Que laço, ela perguntou.', 'N|*Depois perguntou: que presente?'] },
    alt: { nome: 'Nem embrulha', desfecho: 'A tia é flagrada experimentando {o} pela irmã', gancho: { acao: 'entra', variante: 0, d: ['D|Beto, já embrulhou o presente?', 'P|Ainda não. É {um}.', 'D|Então nem embrulha.'], n: ['N|{D} veio ajudar a embrulhar.', 'N|Olhou bem para {o}.', 'N|E mandou guardar o papel.'] }, final: { acao: 'flagra', d: ['D|*Eu tava experimentando por ela.'], n: ['N|Acenderam a luz.', 'N|*Estava experimentando pela irmã, ela explicou.'] } },
    volta: { d: ['P|Tia?', 'P|Cadê {o}?'], n: ['N|Depois do laço, {sumiu} {o}.'] },
    final: { acao: 'bilhete', bilhete: 'Dá um perfume pra ela. Beijo, tia Rosa.', d: ['P|*“Dá um perfume pra ela. Beijo, tia Rosa.”'], n: ['N|Ficou só um recado.', 'N|*Dá um perfume pra ela. Beijo, tia Rosa.'] },
  },
];

/** Dúvidas que servem para qualquer função. {qmas} vira pergunta, {nega} nega, {conf} confirma. */
export const TESTES: Falas[] = [
  { d: ['D|{qmas}', 'P|Olha.', 'D|Hum. {conf}.'], n: ['N|Primeira dúvida: {qmin}', 'N|{conf}.'] },
  { d: ['D|Aposto que {nega}.', 'P|Apostado.', 'D|Perdi.'], n: ['N|A aposta foi: {nega}.', 'N|Perdeu a aposta.'] },
  { d: ['D|Tá, e o que mais isso faz?', 'P|{F}', 'D|Faz de novo.'], n: ['N|Quis saber o que mais fazia.', 'N|{F}', 'N|Pediu pra ver de novo.'] },
  { d: ['D|E isso aqui serve pra quê?', 'P|{F}', 'D|Ninguém me avisou disso.'], n: ['N|Perguntou pra que servia aquilo.', 'N|{F}', 'N|Silêncio total.'] },
  { d: ['D|Deixa eu ver esse negócio direito.', 'P|{F}', 'D|Rapaz.'], n: ['N|Chegou perto com cara de perito.', 'N|{F}', 'N|A cara mudou.'] },
  { d: ['D|Isso eu só acredito vendo.', 'P|Então vê.', 'D|Tá. Vi.'], n: ['N|Só acreditava vendo.', 'N|Viu.'] },
  { d: ['D|Eu continuo duvidando.', 'P|{F}', 'D|Agora eu duvido menos.'], n: ['N|A dúvida continuava.', 'N|{F}', 'N|A dúvida diminuiu.'] },
  { d: ['D|Você já testou isso?', 'P|Testa você.', 'D|Opa.'], n: ['N|Mandaram testar.', 'N|Testou.', 'N|E gostou da palavra.'] },
];
/** Depois que a gambiarra cai, o produto precisa ser apresentado. */
export const APRESENTA: Falas = { d: ['D|Tá. E agora?', 'P|Agora tem {um}. {F}', 'D|Olha só. {conf}.'], n: ['N|Foi aí que apareceu {um}.', 'N|{F}', 'N|Ele parou de reclamar por um segundo.'] };
/** Quando só há uma função informada, a segunda dúvida é ver outra vez. */
export const REPETE: Falas = { d: ['D|Eu pisquei. Mostra de novo?', 'P|Olha bem.', 'D|Só mais uma.'], n: ['N|Disse que piscou na hora.', 'N|Pediu pra ver outra vez.', 'N|E mais outra.'] };

export interface ArcoB {
  id: string; nome: string; cenario: string; quem: string; contexto: string; desfecho: string; frase: string; D: Pessoa; P: Pessoa; icones: Icone[]; moldura: 'balao' | 'celular'; musica: string; improviso: string;
  apresenta: Falas; supera: Falas; pensa: Falas; falha: Falas; gaveta: Falas; testa: Falas; troca: Falas;
}
export const ARCOS_B: ArcoB[] = [
  {
    id: 'ensino', nome: 'Deixa que eu te ensino', cenario: 'academia', quem: 'Téo e Dona Cida, neto e avó', contexto: 'Academia do bairro, primeiro dia', desfecho: 'A avó devolve a frase do neto: “Deixa que eu te ensino.”', frase: 'Deixa que eu te ensino.', icones: ['pergunta', 'relogio', 'trofeu'], moldura: 'balao', musica: 'musica-animada', improviso: 'tenis',
    D: { modelo: 'teo', papel: 'neto', narr: 'o Téo', direta: 'meu filho' }, P: { modelo: 'cida', papel: 'avó', narr: 'a avó', direta: 'minha mãe' },
    apresenta: { n: ['N|{D} tinha certeza de que ia ensinar {p} a treinar.', 'N|Estufou o peito e avisou:', 'N|Deixa que eu te ensino.'], d: ['D|Vó, presta atenção no profissional.', 'D|Não precisa ter medo.', 'D|Deixa que eu te ensino.'] },
    supera: { n: ['N|Só esqueceu de perguntar se ela já sabia.', 'N|Ela já sabia.', 'N|Fazia tempo.'], d: ['P|É assim, meu filho?', 'D|É... assim.', 'P|Ah, bom. Achei que eu tava enferrujada.'] },
    pensa: { n: ['N|Na cabeça dele, só cabiam três perguntas.', 'N|Quem ensinou?', 'N|Quando?', 'N|E cadê o troféu dela?'], d: ['D|Calma. Deixa eu pensar.', 'D|Quem ensinou?', 'D|Quando?', 'D|E cadê o troféu dela?'] },
    falha: { n: ['N|Ele tentou manter a pose.', 'N|(1.1)A pose não ajudou.'], d: ['D|Tá tudo sob controle.', 'D|(1.1)Quase tudo.'] },
    gaveta: { n: ['N|Aí ela abriu a gaveta, sem pressa.', 'N|E tirou {um} lá de dentro.'], ng: ['N|Aí ela puxou o pano, sem pressa.', 'N|Embaixo, tinha {um}.'], d: ['P|Calma, meu filho.', 'P|Olha o que eu guardo aqui.', 'D|{Um}?'] },
    testa: { n: ['N|Ele olhou.', 'N|Testou.', 'N|E ficou bem quietinho.'], d: ['D|Vó, como é que faz?', 'P|Devagar.', 'D|Bem devagar.'] },
    troca: { n: ['N|Foi ela quem colocou a mão na cintura.', 'N|E falou, sem pressa nenhuma:', 'N|(0.7)*Deixa que eu te ensino.'], d: ['D|E se eu errar de novo?', 'P|(1.1)*Deixa que eu te ensino.'] },
  },
  {
    id: 'profissional', nome: 'Coisa de profissional', cenario: 'cozinha', quem: 'Beto e Nina, pai e filha', contexto: 'Cozinha, domingo de manhã', desfecho: 'A filha responde com a frase do pai: “Isso é coisa de profissional.”', frase: 'Isso é coisa de profissional.', icones: ['estrela', 'livro', 'espelho'], moldura: 'celular', musica: 'musica-cozinha', improviso: 'fita',
    D: { modelo: 'beto', papel: 'pai', narr: 'o Beto', direta: 'meu marido' }, P: { modelo: 'nina', papel: 'filha', narr: 'a filha', direta: 'minha filha' },
    apresenta: { n: ['N|{D} entrou na cozinha como quem entra na televisão.', 'N|Mandou {p} só observar.', 'N|Isso é coisa de profissional.'], d: ['D|Filha, observa.', 'D|Nada de mexer.', 'D|Isso é coisa de profissional.'] },
    supera: { n: ['N|Ela observou.', 'N|E terminou antes dele.', 'N|Sem nem olhar.'], d: ['P|Pronto.', 'D|Pronto o quê?', 'P|Tudo.'] },
    pensa: { n: ['N|Ele procurou uma explicação.', 'N|Foi sorte?', 'N|Foi a receita?', 'N|Será que fui eu?'], d: ['D|Tem que ter uma explicação.', 'D|Foi sorte?', 'D|Foi a receita?', 'D|Será que fui eu?'] },
    falha: { n: ['N|Tentou repetir na frente dela.', 'N|(1.1)A cozinha não perdoou.'], d: ['D|É só fazer com confiança.', 'D|(1.1)Faz parte da receita.'] },
    gaveta: { n: ['N|Ela só abriu a gaveta.', 'N|E pegou {um}.'], ng: ['N|Ela só puxou o pano.', 'N|E mostrou {um}.'], d: ['P|Pai, respira.', 'P|Eu uso isto aqui.', 'D|{Um}?'] },
    testa: { n: ['N|Ele olhou para {o}.', 'N|Depois olhou para ela.', 'N|E pediu pra ver do começo.'], d: ['D|Filha, me explica?', 'P|Do começo?', 'D|Do começo.'] },
    troca: { n: ['N|Ela arrumou a postura.', 'N|E respondeu, sem rir:', 'N|(0.7)*Isso é coisa de profissional.'], d: ['D|Onde você aprendeu isso?', 'P|(1.1)*Isso é coisa de profissional.'] },
  },
  {
    id: 'vinte', nome: 'Vinte anos de prática', cenario: 'varanda', quem: 'Davi e Rosa, vizinhos', contexto: 'Varanda, num sábado de arrumação', desfecho: 'Os vinte anos dele perdem para os vinte minutos dela', frase: 'Faço isso há vinte anos.', icones: ['calendario', 'martelo', 'pergunta'], moldura: 'balao', musica: 'musica-curiosa', improviso: 'livros',
    D: { modelo: 'davi', papel: 'vizinho', narr: 'o Davi', direta: 'meu vizinho' }, P: { modelo: 'rosa', papel: 'vizinha', narr: 'a Rosa', direta: 'minha tia' },
    apresenta: { n: ['N|{D} chegou oferecendo ajuda.', 'N|Ninguém tinha pedido.', 'N|Pode deixar. Faço isso há vinte anos.'], d: ['D|Pode deixar comigo, Rosa.', 'D|Nem precisa agradecer.', 'D|Faço isso há vinte anos.'] },
    supera: { n: ['N|{P} já tinha terminado.', 'N|Estava só esperando ele acabar de falar.'], d: ['P|Que bom. Eu já terminei.', 'D|Já?', 'P|Enquanto você falava.'] },
    pensa: { n: ['N|Ele fez as contas.', 'N|Vinte anos.', 'N|Um monte de ferramenta.', 'N|E nenhuma resposta.'], d: ['D|Peraí. Deixa eu fazer as contas.', 'D|Vinte anos.', 'D|Um monte de ferramenta.', 'D|E ela terminou primeiro?'] },
    falha: { n: ['N|Insistiu em mostrar a técnica.', 'N|(1.1)A técnica foi parar no chão.'], d: ['D|O segredo é a firmeza.', 'D|(1.1)O chão que é torto.'] },
    gaveta: { n: ['N|Ela não comentou nada.', 'N|Só emprestou {um}.'], d: ['P|Toma.', 'P|Usa {esse} aqui.', 'D|Só pra testar.'], dg: ['P|Olha aqui.', 'P|Usa {esse}.', 'D|Só pra testar.'] },
    testa: { n: ['N|Ele usou uma vez.', 'N|Depois outra, só pra conferir.', 'N|Na terceira, parou de falar.'], d: ['D|E quando você aprendeu isso?', 'P|Hoje.', 'D|Hoje?'] },
    troca: { n: ['N|Perguntaram a experiência dela.', 'N|Ela conferiu o relógio.', 'N|(0.7)*Faço isso há vinte minutos.'], d: ['D|Fala a verdade. Quanto tempo de prática?', 'P|(1.1)*Faço isso há vinte minutos.'] },
  },
  {
    id: 'meu-tempo', nome: 'No meu tempo', cenario: 'escritorio', quem: 'Seu Jorge e Lia, pai e filha', contexto: 'Escritório em casa, começo do expediente', desfecho: 'A filha vira a frase do pai: “No meu tempo é melhor.”', frase: 'No meu tempo era melhor.', icones: ['ampulheta', 'engrenagem', 'poeira'], moldura: 'balao', musica: 'musica-leve', improviso: 'livros',
    D: { modelo: 'jorge', papel: 'pai', narr: 'o Seu Jorge', direta: 'meu pai' }, P: { modelo: 'lia', papel: 'filha', narr: 'a Lia', direta: 'minha irmã' },
    apresenta: { n: ['N|{D} entrou no escritório pronto pra dar conselho.', 'N|Arrumou a gola e soltou:', 'N|No meu tempo era melhor.'], d: ['D|Filha, escuta a voz da experiência.', 'P|Tô ouvindo, pai.', 'D|No meu tempo era melhor.'] },
    supera: { n: ['N|{P} concordou com a cabeça.', 'N|E resolveu tudo com as mãos.'], d: ['P|Era sim, pai.', 'D|Como é que você fez isso?', 'P|Fiz concordando.'] },
    pensa: { n: ['N|Ele lembrou do tempo dele.', 'N|Demorava.', 'N|Fazia barulho.', 'N|E levantava poeira.'], d: ['D|No meu tempo tinha emoção.', 'D|Demorava.', 'D|Fazia barulho.', 'D|Levantava poeira.'] },
    falha: { n: ['N|Quis provar que o jeito antigo funcionava.', 'N|(1.1)Funcionou por dois segundos.'], d: ['D|Olha só como se fazia.', 'D|(1.1)Isso acontecia muito.'] },
    gaveta: { n: ['N|Ela abriu a gaveta com calma.', 'N|E tirou {um}.'], ng: ['N|Ela puxou o pano com calma.', 'N|E apresentou {um}.'], d: ['P|Pai, deixa eu te mostrar uma coisa.', 'P|Olha só.', 'D|{Um}?'] },
    testa: { n: ['N|Ele pediu cinco minutinhos.', 'N|Passou meia hora.'], d: ['D|Me dá cinco minutinhos.', 'P|Pai, já faz meia hora.', 'D|Passa rápido, né?'] },
    troca: { n: ['N|Quando ele elogiou, ela não perdoou.', 'N|(0.7)*Viu? No meu tempo é melhor.'], d: ['D|Tá bom. Gostei.', 'P|(1.1)*Viu? No meu tempo é melhor.'] },
  },
  {
    id: 'observa', nome: 'Observa e aprende', cenario: 'quarto', quem: 'Nina e Téo, irmãos', contexto: 'Quarto, véspera de prova', desfecho: 'O irmão encerra a aula da irmã: “Observa e aprende.”', frase: 'Observa e aprende.', icones: ['lupa', 'foguete', 'pergunta'], moldura: 'celular', musica: 'musica-caixinha', improviso: 'almofadas',
    D: { modelo: 'nina', papel: 'irmã', narr: 'a Nina', direta: 'minha filha' }, P: { modelo: 'teo', papel: 'irmão', narr: 'o irmão', direta: 'meu filho' },
    apresenta: { n: ['N|{D} decidiu dar aula para o irmão mais velho.', 'N|Limpou a garganta e mandou:', 'N|Observa e aprende.'], d: ['D|Téo, presta atenção.', 'P|Sim, professora.', 'D|Observa e aprende.'] },
    supera: { n: ['N|Ele observou.', 'N|E fez melhor, de primeira.'], d: ['P|Tipo assim?', 'D|Tá. Mais ou menos.', 'P|E assim?'] },
    pensa: { n: ['N|Ela abriu uma investigação.', 'N|Seria treino?', 'N|Seria tecnologia?', 'N|Seria trapaça?'], d: ['D|Isso merece uma investigação.', 'D|É treino?', 'D|É tecnologia?', 'D|Ou é trapaça?'] },
    falha: { n: ['N|A parte prática da aula começou bem.', 'N|(1.1)Terminou no chão.'], d: ['D|Agora vem a parte prática.', 'D|(1.1)Foi de propósito.'] },
    gaveta: { n: ['N|Foi ele quem abriu a gaveta.', 'N|E mostrou {um}.'], ng: ['N|Foi ele quem puxou o pano.', 'N|E mostrou {um}.'], d: ['P|Quer saber o segredo?', 'P|{Um}.', 'D|Isso não vale.'] },
    testa: { n: ['N|Ela testou com cara de quem não ligava.', 'N|Ligava.'], d: ['D|É... dá pro gasto.', 'P|Então devolve.', 'D|Calma, tô avaliando.'] },
    troca: { n: ['N|Ela pediu pra ver mais uma vez.', 'N|Ele limpou a garganta e disse:', 'N|(0.7)*Observa e aprende.'], d: ['D|Mostra só mais uma vez?', 'P|(1.1)*Observa e aprende.'] },
  },
  {
    id: 'confia', nome: 'Confia em mim', cenario: 'sala', quem: 'Tia Rosa e Dona Cida, tia e avó', contexto: 'Sala, antes da visita chegar', desfecho: 'A avó devolve a promessa da tia: “Confia em mim.”', frase: 'Confia em mim.', icones: ['relogio', 'medalha', 'cafe'], moldura: 'balao', musica: 'musica-curiosa', improviso: 'pote',
    D: { modelo: 'rosa', papel: 'tia', narr: 'a Rosa', direta: 'minha tia' }, P: { modelo: 'cida', papel: 'avó', narr: 'a Dona Cida', direta: 'minha avó' },
    apresenta: { n: ['N|{D} disse que resolvia em dois minutos.', 'N|Nem olhou a instrução.', 'N|Confia em mim.'], d: ['D|Dois minutos e eu resolvo.', 'P|Olha lá, hein.', 'D|Confia em mim.'] },
    supera: { n: ['N|{P} confiou.', 'N|E resolveu em um.'], d: ['P|Já foi, minha filha.', 'D|Já foi o quê?', 'P|Tudo, ué.'] },
    pensa: { n: ['N|Ela refez as contas três vezes.', 'N|Um minuto.', 'N|Merecia até medalha.', 'N|Só podia ser o café.'], d: ['D|Não é possível.', 'D|Um minuto?', 'D|Merecia até medalha.', 'D|Só pode ser o café.'] },
    falha: { n: ['N|Na segunda tentativa, foram dois minutos mesmo.', 'N|(1.1)De barulho.'], d: ['D|Agora vai.', 'D|(1.1)Agora foi.'] },
    gaveta: { n: ['N|{P} esperou o silêncio.', 'N|E apresentou {um}.'], d: ['P|Posso dar um palpite?', 'P|Usa {um}.', 'D|É só um palpite, né?'] },
    testa: { n: ['N|Ela testou com a pontinha do dedo.', 'N|Depois testou de verdade.'], d: ['D|Me empresta {esse}?', 'P|E você devolve?', 'D|Devolvo. Um dia.'] },
    troca: { n: ['N|E se eu não souber usar, ela perguntou.', 'N|{P} nem piscou.', 'N|(0.7)*Confia em mim.'], d: ['D|E se eu não souber usar?', 'P|(1.1)*Confia em mim.'] },
  },
];

export interface ArcoC { id: string; nome: string; cenario: string; gesto: Gesto; modelo: string; quem: string; contexto: string; desfecho: string; t1: string[]; t2: string; fecho: string }
export const ARCOS_C: ArcoC[] = [
  { id: 'cafe', nome: 'Só um café', cenario: 'cozinha', gesto: 'caneca', modelo: 'lia', quem: 'Quem parou para tomar café', contexto: 'Cozinha, manhã com luz de janela', desfecho: 'O café que abriu o vídeo finalmente é tomado', t1: ['Eu ia só tomar um café.'], t2: 'Aí eu lembrei {desse} aqui.', fecho: 'Agora sim. Café.' },
  { id: 'roupa', nome: 'Achado na arrumação', cenario: 'quarto', gesto: 'pano', modelo: 'teo', quem: 'Quem está arrumando o quarto', contexto: 'Quarto, no meio da arrumação', desfecho: 'A pessoa volta para a pilha de roupa', t1: ['Arrumar o quarto sempre rende um achado.'], t2: 'Olha {esse}.', fecho: 'Tá. De volta pra roupa.' },
  { id: 'planta', nome: 'Calma, plantinha', cenario: 'varanda', gesto: 'planta', modelo: 'rosa', quem: 'Quem conversa com as plantas', contexto: 'Varanda, fim de tarde', desfecho: 'A planta ganha a vez dela', t1: ['Calma, já te dou atenção.'], t2: 'Deixa eu mostrar {esse} primeiro.', fecho: 'Pronto. Sua vez, plantinha.' },
  { id: 'reuniao', nome: 'Fim da reunião', cenario: 'escritorio', gesto: 'notebook', modelo: 'davi', quem: 'Quem acabou de sair de uma reunião', contexto: 'Escritório em casa, notebook na mesa', desfecho: 'Outra reunião começa', t1: ['Acabou a reunião. Respira.'], t2: 'Isto aqui é {um}.', fecho: 'Ih. Começou outra.' },
  { id: 'bolsa', nome: 'Tem de tudo na bolsa', cenario: 'sala', gesto: 'bolsa', modelo: 'cida', quem: 'Quem carrega a casa na bolsa', contexto: 'Sala, pouco antes de sair', desfecho: 'A chave perdida aparece', t1: ['Eu tenho de tudo nesta bolsa.'], t2: 'Mas hoje eu vim mostrar {esse}.', fecho: 'Olha. Achei até a chave.' },
  { id: 'pao', nome: 'Era só pão', cenario: 'cozinha', gesto: 'compras', modelo: 'beto', quem: 'Quem foi só comprar pão', contexto: 'Cozinha, voltando da rua', desfecho: 'O pão, enfim, é mostrado', t1: ['Era só pra comprar pão.'], t2: 'Só que eu voltei com {um}.', fecho: 'O pão? Tá aqui.' },
];
