// Conteúdo de estudo em português: módulos e objetivos.
// A estrutura (ids, links, cores) fica em src/data; aqui só o texto, por id.
// content.en.ts precisa ter as mesmas chaves e o mesmo número de itens em cada lista.
const ptContent = {
  modules: {
    ouvido: { name: 'Ouvido', short: 'Reconhecer o que soa' },
    instrumento: { name: 'Mapear o instrumento', short: 'Onde cada nota mora no braço e no teclado' },
    leitura: { name: 'Leitura', short: 'Da nota escrita ao som' },
    tecnica: { name: 'Técnica', short: 'Controle motor e regularidade' },
    teoria: { name: 'Teoria', short: 'Os nomes e as razões' },
  },
  instruments: {
    piano: 'Piano / teclado',
    violao: 'Violão / guitarra',
    baixo: 'Baixo',
  },
  // As nove entradas por objetivo (decisões 20, 79 e 80). Nenhuma linha diz nada sobre quem a pessoa
  // é: todas dizem o que há atrás da porta. Ver `src/catalog/portas.ts`.
  portas: {
    'notas-no-instrumento': { nome: 'Dominar as notas no instrumento', apoio: 'Saber onde cada nota está, sem procurar.' },
    ouvido: { nome: 'Melhorar o ouvido', apoio: 'Reconhecer o que você ouve — intervalos, acordes, escalas, graus.' },
    harmonia: { nome: 'Acompanhar e entender harmonia', apoio: 'Campo harmônico, cifras e condução: o que sustenta a música.' },
    teoria: { nome: 'Aprender teoria musical', apoio: 'Os nomes e as razões por trás do que você já toca.' },
    leitura: { nome: 'Aprender a ler partitura', apoio: 'Da nota escrita ao som, sem travar.' },
    ritmo: { nome: 'Ritmo e pulso interno', apoio: 'Subdivisão, leitura rítmica e tocar no tempo.' },
    tecnica: { nome: 'Melhorar técnica e precisão', apoio: 'Coordenação, independência dos dedos e controle do som.' },
    improviso: { nome: 'Improvisar e solar', apoio: 'O que prepara o improviso: escalas, arpejos, notas-alvo e vocabulário.' },
    comecar: { nome: 'Não sei por onde começar', apoio: 'Três perguntas e uma rotina sugerida. Dá para mudar tudo depois.' },
  },
  goals: {
    improvisar: 'Improvisar com fluidez',
    harmonia: 'Criar progressões bonitas',
    'tirar-de-ouvido': 'Tirar músicas de ouvido',
    'ler-partitura': 'Ler partitura',
    agilidade: 'Ganhar agilidade',
    jazz: 'Tocar jazz',
    repertorio: 'Aprender músicas',
  },
  // O Caminho (decisão 111): a ordem sugerida, a razão de cada passo. Estrutura em
  // `src/catalog/caminho.ts`; aqui só o texto.
  caminhos: {
    ouvido: {
      nome: 'Ouvido', apoio: 'Uma ordem que a gente sugere para quem está começando no assunto. Entre por onde quiser.',
      linhas: {
        funcao: {
          nome: 'A função dentro de uma tonalidade', apoio: 'O que cresce aqui é o contexto que você recebe antes de julgar: uma nota, um acorde, uma cadência.',
          secoes: {
            'contra-referencia': 'A nota contra uma referência',
            'contra-acorde': 'A nota contra um acorde',
            'desenho-contra-acorde': 'O desenho contra um acorde',
            'contra-cadencia': 'A melodia contra uma cadência',
            'grau-no-campo': 'O grau dentro do campo',
          },
        },
        acorde: {
          nome: 'O acorde como objeto', apoio: 'Aqui não há tonalidade: o acorde é o próprio contexto dele. Por isso esta linha é vizinha da primeira, e não continuação dela.',
          secoes: {
            qualidade: 'A qualidade',
            'nota-no-baixo': 'A nota no baixo',
            'fundamental-cantada': 'A fundamental, cantada',
            'nota-em-funcoes': 'A nota em várias funções',
          },
        },
        escala: {
          nome: 'A escala como cor', apoio: 'Nem função nem acorde: reconhecer a escala pelo que ela soa, inteira.',
          secoes: {
            escala: 'A escala',
          },
        },
        intervalo: {
          nome: 'Intervalo', apoio: 'Fica ao lado das três linhas porque não ancora em tônica nenhuma: é a distância entre dois sons, medida sem centro.',
          secoes: {
            intervalo: 'Intervalo',
          },
        },
        'sem-veredito': {
          nome: 'Sem veredito', apoio: 'Ambiente e tarefa: o app não confere nada aqui. Você liga, pratica, e para quando quiser.',
          secoes: {
            'sem-maos': 'Sem olhar e sem responder',
            'nota-sobre-campo': 'A nota contra o campo inteiro',
            acompanhamento: 'O que fica tocando',
          },
        },
        audiar: {
          nome: 'Audiar', apoio: 'Aqui você produz em vez de reconhecer, e quem julga é você — então o que sai daqui é autoavaliação, não medida.',
          secoes: {
            audiar: 'Audiar',
          },
        },
      },
      passos: {
        'ouvido-tecla': {
          'tonica-e-quinta': 'Dois graus só, e a quinta é a relação mais estável que existe.',
          'graus-da-maior': 'A mesma referência, agora com a escala inteira em jogo.',
          'no-meu-instrumento': 'Mesma pergunta, outra superfície: agora você também precisa saber onde a nota mora no seu braço.',
          'na-pauta': 'Mesma pergunta com a camada da notação por cima.',
          'audiar-grau': 'Leia o número, cante o grau, confira depois.',
        },
        'ouvido-celulas': {
          'uma-nota': 'A referência deixa de ser uma nota e passa a ser uma tríade. Mais apoio, e a resposta vira o grau.',
          menor: 'O mesmo, em campo menor.',
          'par-dois-acordes': 'A mesma nota contra dois acordes: a nota não muda, a função muda.',
          'par-campo-inteiro': 'O mesmo, com os sete graus como acorde de contexto.',
          'relacao-com-o-acorde': 'Muda o que você diz: não é o grau da tonalidade, é o que a nota é daquele acorde.',
          'quatro-alternativas': 'De volta a dizer os graus, mas entre quatro alternativas.',
          'tres-notas': 'Sem alternativas: você nomeia os três graus.',
          pentatonica: 'Cinco notas, na pentatônica — mais notas para reter, menos candidatas.',
          'cinco-notas': 'Cinco notas na escala maior.',
          'sobre-o-v': 'O acorde de contexto deixa de ser a tônica.',
          'acorde-sorteado': 'E passa a ser qualquer grau do campo.',
          'melodia-por-baixo': 'A melodia vai para baixo do acorde, onde é mais difícil separá-la.',
        },
        'reconhecer-padroes-escala': {
          'penta-tres': 'Três notas em vez de uma — e você só precisa dizer onde o desenho começou.',
          'penta-quatro': 'Uma nota a mais para reter.',
          'maior-quatro': 'Da pentatônica para a maior: de cinco candidatas para sete.',
          'so-tonica': 'O contexto encolhe: uma nota sozinha no lugar da tríade.',
          'audiar-penta': 'Um desenho de quatro notas, a partir de um grau pedido.',
          'audiar-maior': 'Na escala maior, de qualquer grau.',
        },
        'melodia-de-ouvido': {
          tres: 'O contexto vira uma cadência inteira — mais apoio tonal que tudo que veio antes.',
          graus: 'A mesma melodia, respondida por grau em vez de na superfície.',
          cinco: 'Cinco notas para reter.',
          aproximacoes: 'Entram notas de fora da escala, mas resolvendo.',
          'alteradas-soltas': 'E agora soltas, sem resolver.',
          'audiar-graus': 'Uma sequência de graus escrita, para cantar antes de ouvir.',
          'audiar-pauta': 'A mesma coisa, lida na pauta.',
        },
        'ouvido-campo': {
          'so-o-numero': 'Sai o acorde solto, entra a cadência — e a resposta é só o número do grau.',
          'maior-triades': 'A resposta passa a ser o acorde, não o número.',
          'maior-tetrades': 'Com sétima.',
          'menor-triades': 'O mesmo, em campo menor.',
          'menor-tetrades': 'Com sétima.',
          'menor-dominante': 'Entram o V7 e o vii° — os dois de fora que o menor sempre usa.',
          'maior-emprestimos': 'Empréstimos modais no campo maior.',
          'menor-emprestimos': 'E no campo menor.',
          'maior-alterados': 'Dominantes alterados.',
          'melodia-por-cima': 'Uma nota segurada por cima do acorde — duas coisas ao mesmo tempo.',
          'melodia-por-baixo': 'A mesma nota, por baixo.',
          'melodia-sorteada': 'E agora uma nota sorteada, que você também precisa achar.',
          'audiar-o-grau': 'Leia o grau e audie o arpejo inteiro.',
        },
        'ouvido-acorde': {
          'maior-menor': 'Duas qualidades. É a porta.',
          triades: 'As quatro tríades.',
          suspensos: 'Entram os suspensos, que não são nem maior nem menor.',
          'com-sexta': 'E as sextas.',
          tetrades: 'As cinco tétrades.',
          'com-nona': 'Com a nona.',
          voicings: 'As mesmas tétrades, espalhadas num voicing de piano em vez de empilhadas.',
          'dominantes-alterados': 'Os dominantes alterados.',
          tudo: 'As treze qualidades juntas — nó terminal, não se entra por ele.',
        },
        'baixo-de-ouvido': {
          'do-acorde': 'O acorde soa com uma nota dele no baixo, com som de baixo: diga que grau é. É reconhecer inversão de ouvido.',
          'do-acorde-tetrades': 'Com sétima: entra mais uma nota do acorde que pode estar embaixo.',
          'da-escala': 'Agora o baixo é uma nota da escala que não está no acorde — é a cifra com barra, tipo C/D.',
          'de-fora': 'E agora de fora da escala: pedal cromático, baixo de passagem.',
          'todas': 'Qualquer uma das doze — nó terminal, não se entra por ele.',
        },
        'tonica-de-ouvido': {
          triades: 'Deixa de reconhecer e passa a produzir: o acorde soa, você canta a fundamental. Quem julga é você.',
          tetrades: 'Com sétima.',
          coloridos: 'Com extensões e alterações, onde a fundamental fica mais escondida.',
          'sem-raiz': 'E agora a fundamental não soa, e o nome do acorde não aparece.',
        },
        'nota-comum': {
          'so-fundamental': 'Inverte o olhar: a nota fica parada e os acordes passam por baixo.',
          triades: 'Ela pode ser fundamental, terça ou quinta.',
          'com-setima': 'E sétima.',
          'com-sexta': 'E sexta.',
          tensoes: 'E nona, décima primeira, décima terceira.',
          invertidos: 'Com o baixo mudando de lugar.',
        },
        'ouvido-escala': {
          tres: 'Três escalas bem diferentes entre si.',
          modos: 'Os sete modos, que são a mesma escala vista de sete lugares.',
          'modos-harmonica': 'Os modos da menor harmônica.',
          'modos-melodica': 'Os da menor melódica.',
          'modos-todos': 'As três famílias misturadas.',
          todas: 'Tudo junto — nó terminal.',
          livre: 'O mesmo, transposto: aqui a tonalidade muda de verdade o que soa.',
        },
        'maos-livres': {
          intervalos: 'O mesmo material, sem olhar e sem responder: a pergunta toca, você pensa, a resposta vem.',
          acordes: 'Qualidades de acorde, no mesmo ciclo.',
          graus: 'Graus sobre o acorde.',
          escalas: 'Escalas e modos.',
          tudo: 'Tudo misturado, que é como aparece na música.',
        },
        'relacoes-melodia-harmonia': {
          'maior-triades': 'A nota fica parada e os sete acordes passam por baixo dela. Nada é conferido: você ouve e compara.',
          'maior-tetrades': 'Com sétima nos acordes.',
          menor: 'No campo menor.',
          harmonica: 'No campo da menor harmônica, onde a sensível muda tudo.',
          cromatico: 'Com notas de fora da escala, que é onde a comparação fica interessante.',
        },
        backing: {
          pop: 'Uma progressão simples tocando enquanto você pratica o que quiser por cima.',
          'ii-v-i': 'O ii–V–I, que é o contexto da maior parte dos nós deste caminho.',
          blues: 'Doze compassos de blues.',
          samba: 'Com levada de samba.',
          andaluz: 'A cadência andaluza, em menor.',
          modula: 'Com modulação para a relativa menor — duas tonalidades na mesma volta.',
        },
        'ouvido-intervalo': {
          melodicos: 'Duas notas, uma depois da outra, subindo.',
          descendo: 'Descendo, que é mais difícil de ouvir.',
          livre: 'Difere do primeiro só na grafia das notas: neste item a tonalidade não muda o que soa.',
        },
        'ouvido-intervalo-harmonico': {
          harmonicos: 'As duas notas juntas, que é outra habilidade.',
          livre: 'Mesma observação: aqui a tonalidade só muda a grafia.',
          'audiar-notas': 'As duas notas soam juntas e você canta cada uma — o único passo daqui que toca antes.',
        },
      },
    },
    ritmo: {
      nome: 'Ritmo', apoio: 'Caminho próprio, e não uma seção do de ouvido: aqui não há altura nenhuma, só ataques no tempo.',
      linhas: {
        figuras: {
          nome: 'Das figuras aos recursos', apoio: 'Começa numa célula só e vai juntando o que torna um compasso difícil de escrever.',
          secoes: {
            celula: 'Uma célula',
            figuras: 'As figuras',
            recursos: 'Os recursos',
          },
        },
      },
      passos: {
        'ritmo-ouvido': {
          'celula-isolada': 'Uma célula só, tocada uma vez.',
          'celula-repetida': 'A mesma célula em loop, que dá tempo de ouvir por dentro.',
          minimas: 'Um compasso inteiro, só com mínimas.',
          seminimas: 'Entram as semínimas.',
          colcheias: 'E as colcheias.',
          semicolcheias: 'E as semicolcheias.',
          ligaduras: 'Volta para figuras longas, agora ligadas entre si.',
          quialteras: 'Quiálteras, que não cabem na divisão binária.',
          pontuadas: 'Notas pontuadas.',
          esparsas: 'Poucas notas em muito espaço, que é difícil de contar.',
          essenciais: 'As células essenciais, com tudo junto.',
        },
      },
    },
  },
};

export default ptContent;
