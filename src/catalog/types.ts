import type { ComponentType } from 'react';
import type { Instrument } from '../data/modules';
import type { ChordId, Clef, Convention, Naming, Note } from '../theory/core';
import type { MessageKey, Translate } from '../i18n';
import type { Presentation } from '../audio/presentation';
import type { Classification } from './taxonomy';
import type { GlobalParams, ParametroDePratica, ParametrosDePratica } from './params';
import type { Publicacao } from './publicacao';
import type { CellId } from '../theory/rhythm';
import type { Exercise as RhythmExercise } from '../theory/rhythm-gen';
import type { FretMark } from '../components/music/Fretboard';
import type { FamiliaBase } from '../theory/digitacoes';
import type { Voice } from '../audio/engine';

// Uma pergunta separa quatro coisas (C1):
// - conteúdo musical: o que se pergunta (visual, sound);
// - apresentação: como soa (timbre, volume, intervalo, arpejo) — resolvida na hora de tocar, ver
//   src/audio/presentation.ts; a pergunta não decide isso;
// - superfície: onde a pessoa responde (surface), que devolve uma Response estruturada;
// - validação: o que está certo (expected), conferido por src/catalog/validate.ts com
//   equivalência musical (enarmonias, cifras equivalentes, posições com a mesma altura).

export type Visual =
  | { kind: 'staff'; clef: Clef; fifths?: number; columns: Note[][] }
  /**
   * `animar` acende as marcas **uma a uma, na ordem da lista**, com quase um segundo em cada
   * (pedido do Paulo em 13/11).
   *
   * Existe porque num braço ou teclado três notas são três pontos acesos, e **nada diz qual é a
   * primeira** — `● ● ●` não é melodia. A alternativa era numerar as marcas; ele escolheu a
   * animação, que mostra a ordem no tempo em vez de pedir que se leia um número.
   *
   * Com `prefers-reduced-motion` a animação não roda, e aí as marcas aparecem **numeradas** de uma
   * vez: a ordem é informação do exercício, não enfeite, e some junto com o movimento seria perder
   * a pergunta.
   */
  /**
   * `marcasFracas` são marcas de APOIO, não a pergunta: a nota de referência num exercício de
   * audiação, por exemplo. Elas aparecem na cor fraca e com o nome escrito, e a pergunta fica no
   * acento — sem isso as duas eram iguais e a pessoa não sabia qual audiar.
   */
  | { kind: 'keyboard'; lo: number; hi: number; marks: number[]; marcasFracas?: number[]; rotulos?: Record<number, string>; animar?: boolean }
  | { kind: 'fretboard'; tuning: readonly number[]; from: number; to: number; marks: FretMark[]; muted?: number[]; animar?: boolean }
  | { kind: 'ear'; hint?: string }
  | { kind: 'text'; text: string };

/** Resposta estruturada, como a superfície a entrega. É o que a C2 grava em cada tentativa. */
export type Response =
  | { kind: 'option'; id: string }
  /** Uma classe de altura escolhida (opções de nome de nota), sem oitava nem grafia. */
  | { kind: 'pitchClass'; pc: number }
  /**
   * Uma altura tocada (teclado, braço).
   *
   * No braço vem junto **onde** se tocou: a mesma altura mora em várias cordas, e há perguntas em
   * que o lugar é a resposta — "o Fá na 3ª corda", "o Fá mais perto daqui". Ver `Expected.posicao`.
   */
  | { kind: 'pitch'; midi: number; corda?: number; casa?: number }
  /** Uma nota escrita (letras, pauta); oct só quando a superfície define a oitava. */
  | { kind: 'spelled'; letter: number; acc: number; oct?: number }
  /** Uma cifra digitada, em qualquer convenção. */
  | { kind: 'chord'; text: string }
  /**
   * **Várias alturas**, montadas numa superfície de instrumento ou pauta — um acorde desenhado, uma
   * melodia tocada de volta. A ordem é a de quem respondeu; se ela importa, quem decide é o
   * `Expected` (ver `contorno`).
   */
  /**
   * Várias alturas postas numa superfície que acumula. `posicoes` vem junto quando a superfície é
   * um braço: duas cordas dão a mesma altura, e uma **digitação** é onde se toca, não só o que soa.
   */
  | { kind: 'pitches'; midis: number[]; posicoes?: { corda: number; casa: number }[] };

/** O que está certo, em termos musicais. */
export type Expected =
  /**
   * **Uma digitação de escala no braço** — e aqui o certo não é uma lista de posições, é uma
   * REGRA: as classes do modo, nenhuma repetida, subindo em ordem de grau, dentro do vão da mão.
   *
   * Existem dezenas de digitações certas para o mesmo modo (medido: 22 para ré dórico num baixo,
   * com vão de 4 casas), e foi por isso que esta conferência não pôde ser `contorno`. Quem julga é
   * `theory/digitacao-de-escala.ts`.
   */
  | { kind: 'digitacao'; tonica: Note; familia: FamiliaBase; grau: number; tuning: readonly number[]; maxVaoCasas?: number;
      /**
       * Quantos desenhos **diferentes** a rodada pede (1 a 5, decisão dele em 25/11): *"seria legal
       * pedir pro usuário escrever diversas digitações pra mesma escala. isso ajuda a sair do
       * shape"*. As posições chegam em sequência, e cada sete formam um desenho.
       */
      desenhos?: number }
  | { kind: 'option'; id: string }
  /** Classe de altura: qualquer oitava, qualquer grafia (Dó♯ = Ré♭). */
  | { kind: 'pitchClass'; pc: number }
  /** Altura exata, em qualquer grafia ou posição do braço. */
  | { kind: 'pitch'; midi: number }
  /**
   * **Uma posição do braço, entre as aceitáveis** — quando a pergunta é ONDE, e não só qual nota.
   *
   * Entrou em 30/11 com três modos que ele pediu para o `nota-no-instrumento`: a nota numa corda
   * dada, a nota mais perto de uma posição destacada, e a nota dentro de uma área. Nos três, a
   * altura sozinha não basta: `pitch` aceitaria a mesma nota noutra corda, que é justamente o que
   * se está pedindo para não fazer.
   *
   * É uma LISTA porque pode haver empate legítimo — duas posições à mesma distância do ponto
   * destacado, ou a mesma nota duas vezes na corda pedida num braço de doze casas.
   */
  | { kind: 'posicao'; posicoes: { corda: number; casa: number }[] }
  /** Grafia exata: letra e acidente (e oitava, se dada). Aqui Dó♯ ≠ Ré♭. */
  | { kind: 'spelled'; letter: number; acc: number; oct?: number }
  /** Acorde: classe de altura da fundamental e qualidade. */
  | { kind: 'chord'; root: number; quality: ChordId }
  /**
   * **Contorno**: a conferência do meio, que o Paulo pediu e definiu (`OR-ouvido-relativo.md`, §4).
   *
   * As duas que existiam não serviam a melodia: `pitchClass` é frouxa (acerta na oitava errada — foi
   * o que escondeu o bug do teclado) e `pitch` é rígida (exigiria a oitava absoluta de cada nota).
   * Nas palavras dele: *"não dá pro usuário ouvir uma nota, saber qual é, ouvir uma nota acima e
   * dizer que estava abaixo"*.
   *
   * **A regra:** certo se TODA nota da resposta está deslocada da esperada pelo MESMO número de
   * oitavas. O conjunto inteiro pode subir ou descer junto; nota solta, não.
   *
   * `ordenada` é `true` para melodia (a ordem é a resposta) e `false` para acorde desenhado, onde
   * a pessoa clica as notas em qualquer ordem e o que importa é o conjunto.
   */
  | { kind: 'contorno'; midis: number[]; ordenada?: boolean };

export interface ChoiceOption {
  /** A coluna desta opção, quando a superfície está em grade (ver `GradeDeEscolhas`). */
  coluna?: string;
  /** O rótulo curto, usado só dentro da grade — ali a coluna já disse o resto. */
  rotuloCurto?: string;
  id: string;
  label: string;
  rhythm?: CellId[][];
  /**
   * **O ritmo desenhado, no motor novo.** `rhythm` acima é do gerador antigo (12 células, só 4/4);
   * desde 11/12 o `ritmo-ouvido` gera pelo `rhythm-gen`, e uma opção dele não cabe naquele tipo —
   * ligadura, quiáltera e métrica composta não existem lá.
   */
  exercicio?: RhythmExercise;
  /** O que a opção significa, quando a conferência é musical (ex.: a cifra); sem isso, vale o id. */
  value?: Response;
}

/** Onde a pessoa responde. */
export type Surface =
  /** `compact`: botões menores, para lista longa de qualidade (U7) — cifra em si já é curta. */
  | { kind: 'choices'; options: ChoiceOption[]; wide?: boolean; compact?: boolean; grade?: GradeDeEscolhas }
  /**
   * Montar a resposta escolhendo **entre todas as opções possíveis**, em ordem, em vez de entre
   * quatro alternativas (pedido do Paulo, 09/11/2026: "a gente tenha que escolher entre todas
   * opções possiveis — todos graus da escala ou do campo").
   *
   * A resposta que sai daqui é `{ kind: 'option', id }` com os escolhidos unidos por `separador` —
   * **exatamente** o que `choices` entrega. Por isso o validador não mudou uma linha: o item
   * declara o mesmo `expected` nos dois modos, e quem troca é só a tela.
   *
   * Com `comprimento: 1` isto é só uma lista maior de botões, e nem precisaria de superfície
   * própria; com mais de um, a pessoa escolhe em ordem e o que entra é uma sequência.
   */
  | { kind: 'sequence'; options: ChoiceOption[]; comprimento: number; separador?: string;
      /**
       * **Uma lista por passo**, quando os passos pedem coisas diferentes — e com um rótulo cada,
       * porque sem ele a pessoa não sabe o que está escolhendo agora.
       *
       * Nasceu em 20/11, do modo "que acorde é, e que nota é por cima": o primeiro passo são os
       * graus do campo e o segundo são os graus da escala. A lista única de antes dava os dois
       * passos com a mesma paleta, e a paleta é metade do enunciado.
       *
       * Quando `passos` existe, é ele que manda: `comprimento` passa a ser o número de passos, e
       * `options` serve só para quem precisa da união (a leitura dos rótulos na conferência).
       */
      passos?: { label: string; options: ChoiceOption[] }[] }
  /**
   * **Audiar e conferir**: não há resposta a conferir, só a pessoa dizendo como foi.
   *
   * É a superfície da direção `audiar` — a terceira ao lado de ler e escrever, e o que faz a coluna
   * "oposto" do desenho do Paulo (`OR-ouvido-relativo.md`) deixar de ser cinco exercícios novos.
   *
   * O gabarito **não toca sozinho**: fica atrás de um botão, porque audiar antes de ouvir é o
   * exercício. Declare-o em `sound.partes` e deixe `autoplay: false`.
   *
   * `expected` é `{ kind: 'option', id: 'facil' }` — "consegui" é o acerto, e o resto da máquina
   * funciona sem caso novo. O que muda é o `validation_type` da tentativa, **deduzido** desta
   * superfície: autoavaliação não é medida, e o histórico não pode dizer que foi.
   */
  | { kind: 'autoavaliacao' }
  /**
   * **O cartão**: a pergunta de um lado, a resposta do outro, e **nenhum veredito**.
   *
   * Pedido do Paulo em 18/12, ao desenhar o `soletrar-acorde`: *"eu quero que não apareçam aquela
   * pergunta de como foi... porque eu acho que isso só atrapalha"*. Não é a `autoavaliacao` com os
   * três botões escondidos — ali o julgamento **é** a resposta, e é dele que sai a tentativa
   * gravada. Aqui não há resposta nenhuma: vê-se a cifra, diz-se as notas, vira-se o cartão.
   *
   * **O que isso muda na máquina**, e é o que faz valer uma superfície própria:
   *
   * - a pergunta **nunca sai da fase `ask`** — sem fase de veredito, o Player não escreve "Acertou!",
   *   não avança sozinho e não mostra a resposta como correção;
   * - **nenhuma tentativa é gravada.** Um registro exige uma `Response`, e inventar uma ("visto")
   *   afirmaria um gesto que não houve. Quem declara esta superfície declara `validation: ['none']`
   *   e produz **atividade** — minutos e configuração —, nunca evidência nem autoavaliação. Há
   *   teste travando as duas pontas;
   * - o **placar some** do cabeçalho: `0/12 acertos` num item que não confere nada é uma mentira que
   *   desanima. Fica a contagem de cartões, que é o que move a barra e o alvo da etapa de rotina.
   *
   * O gabarito é a `revelacao` (e o som, se o item o oferecer): ver é o gesto, não ouvir.
   */
  | { kind: 'cartao' }
  | { kind: 'letters'; accidentals: boolean }
  /**
   * `quantas` transforma teclado, braço e pauta em **superfície que acumula**: a pessoa põe N notas
   * e envia de uma vez, e a resposta sai como `{ kind: 'pitches' }`.
   *
   * Não é uma quarta superfície de propósito. Desenhar um acorde no piano é clicar nas mesmas
   * teclas de sempre — o que muda é quantas respostas entram antes de valer. Uma superfície nova
   * duplicaria o teclado, o braço e a pauta, e motor duplicado é proibido.
   *
   * Mesma regra do `sequence`: nada é enviado antes de estar cheia, e a pessoa pode desfazer o
   * último toque. Meia resposta não é resposta.
   */
  | { kind: 'keyboard'; lo: number; hi: number; quantas?: number; apoio?: Apoio;
      /**
       * **O teclado é o exercício**: a moldura do app sai no celular deitado, como no braço.
       *
       * Entrou em 30/11, e o motivo aqui é o oposto do braço — medido em 812×375: a tecla já é
       * alvo de dedo (48 px de largura com duas oitavas), e o que atrapalha é a **rolagem**. O
       * documento tinha 836 px numa tela de 375, e enunciado e teclado não cabiam juntos.
       *
       * ⚠️ Com uma oitava só, a tecla saía com **448 px de altura** — mais que a tela inteira. O
       * teto de altura mora no CSS, junto do foco.
       */
      foco?: boolean }
  | { kind: 'fretboard'; tuning: readonly number[]; from: number; to: number; onlyString?: number; quantas?: number; apoio?: Apoio;
      /**
       * Cordas com o dobro do espaçamento. Medido em 25/11 num celular deitado: com o espaçamento
       * normal cada corda tem **24 px** de altura — metade de um alvo de toque confortável. Montar
       * uma digitação são sete toques certeiros, e aí 24 px é pouco.
       */
      alto?: boolean;
      /**
       * **O braço é o exercício**: num celular deitado a moldura do app sai, como no `mapa-do-braco`
       * desde 13/11 — ela soma mais de 300 px dos 375 que existem. Quem declara isto ganha também o
       * botão de avançar **dentro do palco**, já que o rodapé é parte da moldura que some.
       */
      foco?: boolean;
      /**
       * **A área destacada**, em casas: o que está fora aparece apagado, sem recortar o braço.
       *
       * ⚠️ Não confundir com `foco`, que é o modo de tela cheia. O nome colide porque o componente
       * `Fretboard` chama esta região de `foco` desde 14/11 — ali ela nasceu para o `mapa-do-braco`
       * fixar uma posição sem perder o braço de vista. Aqui ela serve à pergunta "toque a nota
       * dentro desta área", que ele pediu em 30/11.
       */
      area?: readonly [number, number];
      /**
       * **Não deixa repetir classe de altura** enquanto se acumula. Numa digitação de escala a
       * mesma nota duas vezes é recusada no veredito de qualquer jeito, então permitir o toque só
       * gasta uma casa — ele relatou em 25/11: *"não tem sentido, só atrapalha"*.
       *
       * A exceção é a oitava que FECHA o desenho: a tônica de novo, doze semitons acima da
       * primeira. Essa é a única repetição de classe que a escala tem.
       */
      semRepetir?: boolean }
  /**
   * `fifths` é a armadura desenhada na pauta de RESPOSTA. Com ela, clicar na linha do fá em Sol
   * maior já vale Fá♯ — era o "muito trabalho de ligar o sustenido" (Paulo, 12/11). Sem ela (ou
   * com tonalidade livre), a pessoa escreve o acidente à mão, como antes.
   */
  | { kind: 'staff'; clef: Clef; accidentals: boolean; fifths?: number; quantas?: number; apoio?: Apoio;
      /**
       * Acumulando várias notas: **empilhadas numa coluna** (um acorde) ou **uma coluna por nota**
       * (uma escala, uma melodia). Sem isto, escrever um acorde sairia como arpejo e escrever uma
       * escala sairia como cacho.
       */
      empilhar?: boolean }
  /**
   * **O mapa do braço**: as posições de um arpejo desenhadas no braço, uma destacada por vez, e a
   * resposta é o NOME da nota destacada — clica-se no botão, não no braço.
   *
   * É a oitava superfície, e a única peça nova do item (13/11/2026). Nenhuma das sete servia:
   * `choices` responde uma vez e aqui são N em sequência; `sequence` responde N vezes mas não tem
   * braço nem avanço sincronizado com o desenho; `fretboard` é para clicar **no** braço, e aqui o
   * braço é o enunciado. O que falta é o cruzamento: braço mostrando posições em três estados
   * (ainda não · é esta · já foi) e botões de nome fixos ao lado.
   *
   * O braço é desenhado pelo mesmo `Fretboard` dos outros (decisão 17 — uma implementação de braço
   * virtual), e os botões usam o estilo de `choices`. A superfície nova é a coreografia, não o
   * desenho.
   */
  | {
    kind: 'mapa';
    tuning: readonly number[];
    from: number;
    to: number;
    /** As posições na ordem de execução; a de índice `respondidas` é a destacada. */
    posicoes: readonly PosicaoDoMapa[];
    /** Os botões de nome, fixos durante toda a rodada — as notas do campo em vigor. */
    opcoes: ChoiceOption[];
    /**
     * Tocar o arpejo inteiro ao completar, em vez de só a última nota.
     *
     * Declarado aqui e não deduzido: o Player tentava inferir isto do som (`groups.length ===
     * posicoes.length`), condição que é **sempre verdadeira** — então o parâmetro que o Paulo pediu
     * desligado por padrão tocava sempre, e quem o pegou foi o guarda `configuracoes-vivas`, que
     * acusa configuração que a tela oferece e ninguém lê.
     */
    ouvirNoFim?: boolean;
    /**
     * A região em jogo, quando ela é fixa: o braço inteiro continua desenhado e o que está fora
     * dela aparece apagado. Ver `Fretboard.foco` — nunca se recorta o braço.
     */
    foco?: readonly [number, number];
    /**
     * O **centro tonal em vigor**, em texto curto ("Dó maior").
     *
     * Vem do item porque só ele sabe: com tonalidade livre a tônica é sorteada por ele, e no modo de
     * foco — onde a moldura do app desaparece — esta é a única pista do que está soando. Sem ela a
     * pessoa nomearia graus de um campo que não sabe qual é.
     */
    rotulo?: string;
  };

/** Uma posição do arpejo no braço, com a classe de altura que a responde. */
export interface PosicaoDoMapa {
  corda: number;
  casa: number;
  /** A altura real da posição — a casa daquela corda. É ela que o braço desenha. */
  midi: number;
  /** A classe de altura: é ela que o botão de nome responde, em qualquer oitava. */
  pc: number;
  /**
   * **A altura que SOA**, que pode não ser a da posição.
   *
   * Existe por causa do alto-falante de celular, e o Paulo relatou em 15/11: *"o som está meio
   * bugado... está dando umas craqueladas"* no aparelho, sem fone, enquanto no PC estava certo.
   *
   * Medido: num Mi1 (41 Hz) **0%** da energia está acima de 300 Hz, que é onde um alto-falante
   * desses começa a reproduzir. O cone se move sem produzir som, e o que se ouve é o esforço dele.
   * A fundamental precisa passar de ~300 Hz: Lá3 (220 Hz) ainda dá 3–10%, e Mi4 (330 Hz) dá 100%.
   *
   * O desenho **não muda** — a casa é a casa. Só o som sobe por oitavas, e no `mapa-do-braco` isso
   * é inofensivo porque a pergunta é *qual nota*, não *qual altura*: ouvir o Mi1 como Mi4 continua
   * confirmando "é um mi". Num item de ouvido seria destrutivo, e por isso isto é do item.
   */
  soa: number;
}

/**
 * **Notas de APOIO numa superfície de resposta**: dadas, não perguntadas.
 *
 * É a nota de referência de um exercício de ouvido, por exemplo. Ela soa antes da pergunta e a
 * pessoa precisa **ver onde ela está** — num braço, saber que o dó de referência é a casa 8 da
 * terceira corda é metade do trabalho de achar o resto. O Paulo pediu isto em 13/11, em três telas:
 * *"no braço do baixo, ainda tem que ter alguma indicação visual de qual nota tocou como
 * referencia"* e *"na pauta tambem ainda precisa mostrar a nota de referencia"*.
 *
 * Aparece na cor fraca, com o nome escrito, e **nunca conta como resposta**: a conferência não a
 * conhece. Quem desenha é o Player, que já sabe a afinação e a clave da superfície.
 */
/**
 * **As alternativas em grade**, quando elas são um produto de dois eixos e não uma lista.
 *
 * Pedido dele em 17/12: *"em modos de ouvido por família e grau, ao ter todas opções de escala
 * selecionadas, ficam muitas opções. Organize as opções logicamente — no celular, por exemplo, pode
 * ser 3 colunas, uma pra cada escala, e os graus nas linhas"*. Com três famílias são **21
 * alternativas**, cada uma escrita por extenso ("4º modo da Menor melódica"): uma parede de texto.
 *
 * A grade não é enfeite — ela **mostra a estrutura que o id já tem** (`familia:grau`). A coluna diz
 * a família uma vez, e a célula fica com o grau, que é curto.
 */
export interface GradeDeEscolhas {
  /** Uma coluna por eixo maior, na ordem em que devem aparecer. */
  colunas: { id: string; label: string }[];
}

export interface Apoio {
  /** As alturas a mostrar. */
  midis: number[];
  /** O nome de cada uma, para a marca não ser um ponto misterioso. */
  rotulos?: Record<number, string>;
  /**
   * **A marca de apoio não aceita toque** — e quem declara isso é o ITEM, não o Player.
   *
   * Pedido dele em 17/12, sobre a referência do "Que nota tocou?": *"seria bom se ele não aceitasse
   * a tecla de referência como resposta (pois a resposta certa nunca vai ser ela, correto?), pois às
   * vezes novos usuários se confundem ao achar que precisam clicar nela e depois na nota que tocou"*.
   *
   * ⚠️ **Não dá para recusar todo apoio.** No `escala-no-instrumento` o apoio é a tônica de onde o
   * desenho parte, e **a tônica faz parte da escala que se monta**: recusá-la ali tornaria o
   * exercício impossível. Por isso é uma declaração por pergunta — só quem garante que a resposta
   * nunca é o apoio pode ligá-la (no `ouvido-tecla`, a garantia é de 26/11: a nota sorteada nunca
   * repete a referência).
   */
  inerte?: boolean;
}

/** Conteúdo sonoro: só as notas. Como elas soam fica com a apresentação. */
export interface SoundContent {
  groups: number[][]; // grupos de alturas MIDI, em sequência; as notas de um grupo são simultâneas
  drums?: number[]; // ataques, em tempos (para ritmo)
  /**
   * **Quantos tempos o ritmo dura**, e quantos cabem num compasso.
   *
   * Sem isto a claque era fixa em um compasso de 4/4 — era o que o `ritmo-ouvido` precisava quando
   * só perguntava um compasso. Perguntando dois, quatro, ou em 3/4, o pulso por baixo acabava antes
   * do ritmo e a pessoa ficava sem referência justo na parte mais difícil.
   */
  drumsBeats?: number;
  drumsPorCompasso?: number;
  /** De que instrumento é o som, para usar o timbre escolhido para ele. Sem isso, piano. */
  instrument?: Instrument;
  /**
   * **O timbre grupo a grupo**, quando a pergunta tem sons de naturezas diferentes.
   *
   * Nasceu de um defeito que ele ouviu em 25/11: na `melodia-de-ouvido` respondida no braço, a
   * CADÊNCIA soava com a voz do braço — quatro notas de corda pulsada ao mesmo tempo, e ele
   * descreveu como *"travada, bugada"*. Está certo: um baixo não toca acorde de quatro vozes em
   * bloco, e a corda pulsada empilhada vira massa.
   *
   * A melodia segue a superfície (decisão de 13/11, dele); a cadência é **harmonia**, e harmonia
   * soa de instrumento harmônico. Um timbre só para a pergunta inteira não dava conta das duas
   * coisas. Índice por índice de `groups`; onde faltar, vale o timbre da pergunta.
   */
  vozPorGrupo?: (Voice | undefined)[];
  /**
   * Pedaços que dá para **ouvir isolados**, além do botão que repete tudo (09/11/2026).
   *
   * Nasceu de "reconhecer melodia na harmonia": ouvir o acorde de contexto sozinho, e depois cada
   * nota da melodia sozinha, é o que torna o exercício estudável em vez de um teste de memória.
   *
   * **É opt-in, e isso é de propósito.** Dava para deduzir os pedaços de `groups` — cada grupo um
   * botão —, mas aí todo item de ouvido ganharia botões que ninguém pediu, e em vários deles
   * (um intervalo melódico, por exemplo) ouvir as notas separadas **entrega a resposta**. Quem
   * sabe se separar ajuda ou estraga é o item.
   */
  partes?: ParteDoSom[];
  /**
   * Índices de `groups` que o arpejo alcança. Sem a lista, o arpejo vale para todos.
   *
   * Existe porque arpejar o CONTEXTO estraga o contexto: ele é uma cadência que deve soar como
   * harmonia, e quebrá-la em notas soltas tira dela exatamente o que ela estabelece. Quem arpeja é
   * o acorde da pergunta (Paulo, 12/11/2026).
   */
  arpejaveis?: number[];
  /**
   * **Grupos que começam JUNTO com o anterior**, em vez de depois dele.
   *
   * Nasceu em 16/12, do pedido dele de ouvir *"o som de contrabaixo fazendo o baixo, não
   * necessariamente só o piano"*: o baixo e o acorde têm de **soar ao mesmo tempo com timbres
   * diferentes**, e `vozPorGrupo` dá timbre por grupo enquanto grupos tocam em sequência. Sem isto,
   * dois timbres simultâneos eram impossíveis — o baixo saía antes ou depois do acorde.
   *
   * A alternativa era timbre por nota dentro do grupo. Esta é mais geral e mexe num lugar só: serve
   * também a drone sob um acorde, a uma segunda voz, e a qualquer coisa que precise de duas naturezas
   * de som no mesmo instante.
   *
   * **O relógio anda pelo grupo mais longo**, não pelo último: um baixo sustentado sob um arpejo não
   * encurta o arpejo, e um arpejo longo não corta o baixo.
   */
  comAnterior?: number[];
}

/** Um pedaço do som que a pessoa pode repetir sozinho. */
export interface ParteDoSom {
  id: string;
  label: string;
  groups: number[][];
  /**
   * **Os ataques deste pedaço, quando ele é ritmo** — e aí `groups` fica vazio, porque ritmo não
   * tem altura nenhuma.
   *
   * O `ritmo-ouvido` é a primeira resposta sem altura do app, e o contrato da autoavaliação tinha
   * sido escrito quando toda resposta era nota: o guarda exigia `groups` cheio, e um gabarito
   * rítmico não tem como cumprir isso sem mentir uma altura.
   */
  drums?: number[];
  drumsBeats?: number;
  drumsPorCompasso?: number;
  /**
   * Este pedaço **é o gabarito**, e ouvi-lo libera a autoavaliação (ver `playParte`).
   *
   * O id `resposta` já dizia isso, e basta onde o gabarito é um botão só. Em `ouvido-intervalo`
   * audiando, o gabarito são as notas **uma de cada vez** — um botão por nota, a pedido do Paulo em
   * 18/11 —, e aí não há um id único para marcar. Qual delas conferir é escolha de quem estuda.
   */
  gabarito?: boolean;
  /**
   * **Este pedaço toca ao virar o cartão** (ver `Surface.cartao`), em vez de esperar um clique.
   *
   * Nasceu do desenho do `soletrar-acorde`: o Paulo quis que o arpejo *"já venha (ou não)"* ao ver a
   * resposta. É declarado e não deduzido porque **quem sabe se o som ajuda ou estraga é o item** — é
   * a mesma razão de `partes` ser opt-in. E é uma configuração de quem estuda: o item liga ou desliga
   * esta marca conforme o painel, e quem desligou continua com o botão para ouvir quando quiser.
   */
  aoRevelar?: true;
  /**
   * O timbre **deste pedaço**, quando ele difere do som da pergunta — mesma razão de `vozPorGrupo`:
   * audiando uma melodia no braço, o gabarito é a melodia e ela soa do braço, enquanto o contexto
   * que toca junto é harmonia.
   */
  voz?: Voice;
}

export interface Question {
  prompt: string;
  /**
   * **Acertou e o Player NÃO avança sozinho.**
   *
   * Ele avança 850 ms depois de um acerto, e isso é bom quase sempre — menos quando a pergunta tem
   * o que fazer DEPOIS de responder. Ele relatou em 25/11: *"quando acerto, não consigo clicar no
   * botão de ver um desenho que eu não fiz"*. O botão estava lá; a tela é que já tinha ido embora.
   */
  aguardaDepois?: boolean;
  /**
   * **Como cada classe de altura se escreve NESTA pergunta** — `{ 6: 'Fá♯' }`.
   *
   * O Player escrevia o nome de uma altura por uma tabela fixa em sustenidos, e ele relatou em
   * 25/11: *"em escalas como a de fá sustenido, seria necessário que todas as notas digitadas
   * seguissem a enarmonia. mesmo acertando, a escala sai com os nomes errados"*. Está certo — em
   * fá♯ maior a sétima é **Mi♯**, não Fá; e numa escala de bemóis, Sol♭ não é Fá♯.
   *
   * Quem sabe a grafia é quem gerou a pergunta: a escala já traz as notas grafadas. O Player só
   * precisa de um mapa de classe → nome, e cai na tabela de sempre para o que não estiver aqui.
   */
  grafia?: Record<number, string>;
  visual: Visual;
  surface: Surface;
  expected: Expected;
  sound?: SoundContent; // tocado ao mostrar (ouvido) ou ao responder (visual)
  autoplay?: boolean;
  reveal: string; // a resposta certa, por extenso
  /**
   * **O que a VOZ diz**, quando o que está escrito não serve para ser dito. Opcional, e o padrão é
   * o `reveal`.
   *
   * Existe por causa do `ouvido-campo`: a revelação dele é `iii7`, notação que o olho lê e a voz
   * não. A alternativa era ensinar notação romana ao decompositor da fala — e isso seria motor
   * duplicado, porque **o item já sabe a qualidade do acorde** (ele tem `alvo.qualidade` ao lado de
   * `alvo.roman`). Declarar é mais honesto que deduzir.
   */
  falado?: string;
  /**
   * **O que se vê DEPOIS de responder** — a peça que faltava, pedida por ele em 26/11: *"seria legal
   * poder ver os voicings do piano (além de ler o nome do acorde) depois de ver a resposta. e poder
   * conferir o som de cada tecla, pra saber onde se confundiu."*
   *
   * Até aqui a revelação era uma linha de texto no rodapé, e num exercício de ouvido o nome do
   * acorde não diz **onde** as notas estavam. O teclado diz, e tocá-las uma a uma é o que transforma
   * o erro em informação.
   *
   * ⚠️ **Aparece em qualquer desfecho**, inclusive no acerto — pedido dele no mesmo dia: *"seria bom
   * que isso aparecesse mesmo quando marca 'consegui com facilidade'"*. Não é detalhe: nos itens de
   * autoavaliação a fase final é sempre de acerto, e uma revelação que só saísse no erro nunca
   * apareceria ali.
   *
   * **Tocável é só o que soou** (decisão dele, contra a minha sugestão de deixar o teclado inteiro
   * tocável): *"só é tocável as notas do acorde, que são justamente as que usuário se confunde"*.
   */
  revelacao?: Revelacao;
  /**
   * **Apresentação desta pergunta**, por cima do perfil, do item e das configurações.
   *
   * Existe desde 19/11, para o timbre **sorteado a cada pergunta** do `ouvido-intervalo`: o perfil
   * e as configurações são escolhas que valem para a rodada inteira, e sortear a cada pergunta é,
   * por definição, propriedade da pergunta. Camada última de propósito — quando a pessoa pede
   * sorteio, é o sorteio que ela quer ver valer.
   */
  presentation?: Partial<Presentation>;
}

/**
 * A revelação visual de uma pergunta. Hoje só o teclado; a forma é a de sempre — uma declaração do
 * item, desenhada pelo Player.
 */
export type Revelacao =
  /**
   * As notas que soaram, num teclado. A faixa é a **do acorde, com uma terça de folga** para cada
   * lado (decisão dele em 26/11): a tecla vizinha é onde a confusão costuma morar, e faixa fixa
   * desperdiça tela no celular.
   */
  | { kind: 'keyboard'; lo: number; hi: number; notas: number[];
      /**
       * Texto sobre uma tecla — o nome da fundamental, por exemplo.
       *
       * Vem **do item** e não do Player: quem sabe grafar pela tonalidade é quem sorteou o acorde
       * (em Ré♭ maior a classe 1 é Ré♭, não Dó♯), e esta é a regra de ouro do projeto.
       */
      rotulos?: Record<number, string> }
  /**
   * **O ritmo escrito**, para o modo "imaginar e conferir" do `ritmo-ouvido`: a pessoa ouve, imagina
   * a escrita, e **aqui** vê o que era. Sem isto, autoavaliação de ritmo seria conferir de memória
   * contra nada.
   *
   * Leva o exercício inteiro do gerador — e não uma lista de ataques —, porque quem desenha é o
   * `RhythmScore`, que precisa de figuras, pausas, ligaduras e quiálteras, não de instantes.
   */
  | { kind: 'ritmo'; exercise: RhythmExercise };

export type SettingValue = string | string[] | boolean | number;

/** Uma opção de uma configuração de lista. */
export interface SettingOption {
  id: string;
  label: string;
  /** Uma linha curta sob o rótulo, quando a opção precisa se explicar. Só em controle de destaque. */
  apoio?: string;
  /**
   * **O desenho desta opção**, por nome — hoje só as três direções de "Notas sobre o acorde".
   *
   * O item nomeia; quem desenha é a tela. É o mesmo contrato de `Revelacao`: declaração aqui, pintura
   * lá, e o motor segue sem conhecer React.
   */
  figura?: 'nota-sobre-acorde' | 'acorde-sob-nota' | 'nota-e-acorde';
  /**
   * Dica de dificuldade relativa, só para a variação automática PRÉ-MARCAR o que costuma ser o
   * próximo passo (F2-2, decisão 9). `1` costuma vir primeiro.
   *
   * **Nunca ordena, nunca bloqueia, nunca esconde.** Ausente quer dizer "sem opinião", e é o caso
   * da maioria: não existe "clave de sol mais fácil que clave de fá". Forçar uma ordem onde ela
   * não existe é erro pedagógico — por isso o app abre o menu inteiro e só sugere.
   */
  tier?: 1 | 2 | 3;
}

export interface Setting {
  id: string;
  label: string;
  /**
   * **O controle que vem primeiro, em cartões, e não como mais uma linha do painel.**
   *
   * Nasceu em 17/12 da revisão dele: *"a interface está terrível. Pra escolher as opções e tal"*. O
   * defeito não era haver muitos controles — era **o eixo do exercício estar escondido** num campo
   * chamado "como responder", no meio dos outros. Ele escolheu a tela que o põe no alto (proposta C).
   *
   * ⚠️ **Só muda o painel de quem declara.** Havendo um controle de destaque, os demais recolhem
   * atrás de "mais ajustes"; não havendo, o painel é o de sempre. Recolher por padrão no catálogo
   * inteiro seria decisão de produto que ninguém tomou.
   */
  destaque?: true;
  type: 'single' | 'multi' | 'toggle' | 'range';
  options?: SettingOption[];
  /**
   * As opções que a TELA oferece, quando elas dependem de outras configurações.
   *
   * `options` é a lista completa — o que existe e o que os atalhos podem declarar, e é contra ela que
   * os testes validam. `opcoesDe` é o recorte que faz sentido **agora**, dadas as outras escolhas.
   *
   * Nasceu de um defeito que o Paulo relatou três vezes seguidas, cada vez de um ângulo: a oitava da
   * referência em `ouvido-tecla` dependia da superfície de resposta, e `options` não conhecia a
   * superfície. Primeiro a lista saía do instrumento do PERFIL (e faltava dó2 no braço do baixo);
   * depois virou a união de todos os alcances (e aí sobravam dó4 e dó5 no braço do baixo, que ao
   * serem clicados não mudavam nada). As duas versões ofereciam o que não acontecia — e é isso que
   * este campo existe para impedir.
   */
  opcoesDe?: (s: Record<string, SettingValue>) => SettingOption[];
  /**
   * **Um aviso sob o controle**, quando o valor escolhido não é o que vale.
   *
   * Nasceu em 14/11 com a região do braço do `mapa-do-braco`: fixando as casas 5 a 10, uma abertura
   * de mão de 6 casas não cabe, e o item a aperta. Apertar em silêncio é o defeito que o Paulo já
   * apontou duas vezes ("mudei pra 2 e ele não muda"), então o chip continua mostrando a escolha
   * dele e esta linha diz o que está em vigor.
   *
   * Devolve a mensagem já traduzida, ou `null` quando não há o que avisar.
   */
  aviso?: (s: Record<string, SettingValue>) => string | null;
  /** Para 'range': limites, passo e como mostrar o valor (ex.: v => `${v} s`). */
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  /** Se a configuração muda só como o som é tocado, diz o que ela muda na apresentação. */
  present?: (v: SettingValue) => Partial<Presentation>;
  /**
   * A configuração muda **só** como o som é tocado, nunca a pergunta.
   *
   * O Player usa isto para **não sortear uma pergunta nova** quando ela muda: mexer em "arpejar" ou na
   * duração no meio de um acorde trocava o acorde, e a pessoa perdia o que estava tentando identificar.
   *
   * **Não dá para inferir de `present`:** o seletor de instrumento de `acorde-visual` tem `present` e
   * TAMBÉM é lido pelo `make` (decide violão ou piano). Por isso é declarado, e há teste conferindo que
   * uma configuração marcada assim de fato não é lida pelo `make`.
   */
  soPresentation?: true;
  /**
   * Mostrar esta configuração só quando isto for verdade.
   *
   * Existe para as fusões por superfície (`F1-4`): depois de fundir pauta, teclado e braço num item só,
   * a extensão tem **três unidades incomparáveis** — `pauta / linhas suplementares`, `1 / 2 oitavas`,
   * faixas de casa. Não é um parâmetro com três listas de opções: são três configurações, cada uma
   * visível quando a sua superfície está ativa.
   *
   * **Declarativo de propósito.** A alternativa seria dar à função `settings` acesso aos valores, o que
   * criaria ordem de avaliação e re-render em cascata; aqui a tela só filtra.
   */
  quando?: (s: Record<string, SettingValue>) => boolean;
  /**
   * Para `'multi'`: estica os chips para preencher a linha, em vez de ficarem alinhados à
   * esquerda com o seu tamanho natural (U8). Existe porque uma lista longa (as treze qualidades
   * de acorde) deixa o último chip sozinho e pequeno na última linha — e aqui isso parece
   * esquecido, não intencional. Opt-in: a maioria das listas é curta, e esticar chip de rótulo
   * longo também pode ficar pior.
   */
  justify?: true;
  /**
   * Um `multi` que pode ficar VAZIO. O Player bloqueia desligar o último chip porque na maioria
   * das listas (tipos de acorde, graus) vazio = nenhuma pergunta possível. Mas há listas de
   * ACRÉSCIMO, onde vazio é o padrão e um estado legítimo — os empréstimos modais de
   * `ouvido-campo`: sem isto, quem ligasse um empréstimo nunca mais conseguiria desligar o último.
   */
  podeVazio?: true;
}
/** O que um exercício precisa saber para montar a pergunta no idioma e no contexto da pessoa. */
export interface Ctx {
  naming: Naming;
  conv: Convention;
  t: Translate;
  /** Parâmetros globais: instrumento, afinação, tonalidade, região, andamento… (ver params.ts). */
  params: GlobalParams;
}

/**
 * Tipo de término da etapa (decisão 5). É propriedade do item, não configuração — e determina
 * o executor **e** o que aquela etapa consegue afirmar:
 *
 * - `serie`    termina em N perguntas (ou no tempo) → produz EVIDÊNCIA validada
 * - `ambiente` termina quando a pessoa para          → produz ATIVIDADE, sem nota
 * - `tarefa`   termina na autoavaliação da pessoa    → produz AUTOAVALIAÇÃO, nunca acerto
 */
export type Termination = 'serie' | 'ambiente' | 'tarefa';

/**
 * O que a tela de um item do tipo `ambiente` ou `tarefa` recebe. Tudo opcional: cada tela usa o
 * que lhe serve e ignora o resto. Quando a F1-3 levar as configurações das telas para o catálogo,
 * isto encolhe para um objeto de parâmetros resolvidos.
 */
export interface ScreenProps {
  /** Tempo sugerido da etapa, quando o item roda dentro de uma rotina. */
  goalMinutes?: number;
  /**
   * A configuração da instância, quando o item foi aberto a partir de uma etapa de rotina.
   *
   * É o que torna possível a MESMA ferramenta aparecer várias vezes na rotina com configurações
   * diferentes — a rotina "De bolso" é quatro variações do ciclo sem tela. Sem isto, a configuração
   * de um ambiente só existiria no estado da tela, e duas etapas do mesmo ambiente seriam idênticas.
   */
  settings?: Record<string, SettingValue>;
  /** Versão reduzida, para caber dentro de outra tela. */
  compact?: boolean;
  onRunning?: (running: boolean) => void;
  presetId?: string;
  /** Qual item abriu esta tela — é como uma mesma tela serve a várias famílias (decisão 15). */
  itemId?: string;
}

// Título e descrição ficam nos textos de cada idioma (exercises.<id> e tools.<id> em src/i18n;
// ver itemText). O id é estável: rotinas, tentativas e configurações salvas apontam para ele,
// então nunca muda (taxonomy.test.ts trava a lista). Etiquetas: ver src/catalog/taxonomy.ts.
//
// Exercício e ferramenta são O MESMO TIPO (decisão 17): registro unificado, tela separada quando
// precisa. Assim o braço virtual não tem duas implementações, e uma ferramenta entra numa etapa
// de rotina sem nenhum caso especial no código.
/**
 * O que o item exige do mundo (F1-2). **Só três são declarados**, porque só estes são fato do
 * mundo; olhos, mãos e áudio são DEDUZIDOS em src/catalog/context.ts, para não desatualizarem.
 */
export interface Requisitos {
  /** Precisa do instrumento em mãos. */
  instrumento?: true;
  /** Precisa captar som. Nenhum item pode EXIGIR isto — é sempre acréscimo opcional. */
  microfone?: true;
  /** Precisa cantar ou vocalizar. */
  voz?: true;
}

/**
 * Como a resposta pode ser conferida. **O primeiro é o padrão**, e com instrumento o padrão é
 * sempre `self_report` (decisão 37): o app apresenta, a pessoa julga.
 *
 * `microphone` e `midi` são acréscimos **experimentais e opcionais** (decisões 43 e 44).
 * Nenhum item pode depender deles.
 */
export type ModoDeValidacao = 'deterministic' | 'self_report' | 'microphone' | 'midi' | 'none';

export interface CatalogItem extends Classification {
  id: string;
  kind: Termination;
  requires: Requisitos;
  /** Os modos que o item aceita; o primeiro é o padrão. */
  validation: ModoDeValidacao[];
  /** @deprecated Use `requires.instrumento`. Fica até as telas migrarem. */
  mobile: boolean;
  settings: (ctx: Ctx) => Setting[];
  defaults: Record<string, SettingValue>;
  /**
   * Quais parâmetros de PRÁTICA este item de fato respeita (decisão 87). A tela só oferece o
   * controle de tonalidade, região ou material onde ele muda alguma coisa — oferecer onde o item o
   * ignora seria prometer o que não acontece, o mesmo erro de "material diatônico sem tonalidade".
   *
   * **Não é opinião: é medido.** `contexto-declarado.test.ts` confere contra as chamadas reais que o
   * `make` faz, então esta lista não envelhece sem o teste acusar.
   */
  respeita?: readonly ParametroDePratica[];
  /**
   * Atalhos de configuração, **nomeados pelo conteúdo** (decisão 100).
   *
   * Não são "níveis": nomear "1, 2, 3" afirmaria uma progressão linear que nem sempre existe, e a
   * decisão 9 proíbe. "Só tríades" e "Com suspensos" descrevem o que muda, sem dizer qual é mais
   * avançado — a pessoa escolhe pelo que quer praticar, não por onde "deveria" estar.
   *
   * O nome de cada preset é curadoria do dono do produto.
   */
  /**
   * `params` leva a camada de PRÁTICA do atalho — tonalidade, região, material. Entrou em 09/11
   * porque o Paulo quis que o atalho mais simples do `ouvido-celulas` começasse em dó maior, e
   * tonalidade não é configuração do item: é parâmetro de prática (decisão 87).
   *
   * **O primeiro preset é a entrada do item**: quem abre sem nada salvo cai nele, settings e
   * params. Ver `Player`.
   */
  presets?: readonly { id: string; nome: MessageKey; settings: Record<string, SettingValue>; params?: ParametrosDePratica }[];
  /**
   * Se as pessoas veem este item (decisão 91). **Omitir é o mesmo que `rascunho`**: um item novo nasce
   * escondido, e só o Paulo o publica.
   */
  publicacao?: Publicacao;
  /** Apresentação própria do item (ex.: intervalo maior entre notas), por cima da global. */
  presentation?: Partial<Presentation>;
  /**
   * O item roda **sem olhos e sem mãos**?
   *
   * É o único requisito deduzido que um item pode declarar, e só itens de tela própria precisam dele:
   * `requisitosDe` não consegue sondar uma tela, então assume o caso conservador (usa olhos, mãos e
   * áudio) para nunca oferecer o que a pessoa não consegue fazer. Num ciclo de áudio puro essa
   * suposição está errada, e só o item sabe. Ver `context.ts`.
   */
  semTela?: true;
  /** Só em `kind: 'serie'`: sorteia a pergunta. Quem renderiza e corrige é o Player. */
  make?: (s: Record<string, SettingValue>, ctx: Ctx) => Question;
  /**
   * **Valores iniciais que dependem do contexto** — hoje, do instrumento do perfil.
   *
   * Entrou em 14/11, quando o Paulo apontou uma indireção que o app repetia em sete itens: a opção
   * *"Meu instrumento"*. Nas palavras dele: *"o parametro instrumento deve começar como sendo o do
   * perfil, sim, por conveniencia. mas que fique marcado violão se o instrumento do perfil for
   * violão. entende que não tem sentido ter essa configuração?"*
   *
   * Tem toda razão, e o problema é de informação: um chip marcado "Meu instrumento" **não diz qual
   * é**. Quem abre a tela precisa saber o que vai acontecer, e "violão" diz; "meu instrumento"
   * manda a pessoa lembrar de uma configuração que está em outra tela. O valor `auto` existia só
   * para o item poder cair no perfil — e isso é trabalho do valor inicial, não de uma opção na
   * lista.
   *
   * `defaults` segue sendo a declaração estática (os testes e os atalhos a usam); isto sobrepõe o
   * que o contexto resolve.
   */
  defaultsDo?: (ctx: Ctx) => Record<string, SettingValue>;
  /**
   * **A identidade da pergunta para o anti-eco**, quando ela é mais rica que a resposta.
   *
   * O `sortearSemEco` do Player evita repetir a RESPOSTA, e isso serve para quase tudo: duas
   * perguntas com a mesma resposta são a mesma pergunta. O `mapa-do-braco` é a exceção — ali duas
   * perguntas podem pedir as mesmas quatro notas (a resposta) **em posições completamente
   * diferentes do braço** (a pergunta), e é justamente variar a posição que o exercício existe para
   * fazer. O Paulo foi explícito: *"cuidado pra nao fazer com que o arpejo de do maior comece
   * sempre só na 3a casa da corda lá"*.
   *
   * Sem isto, a alternativa era o item manter memória própria e duplicar o mecanismo de rejeição
   * por idade que já existe. Um campo opcional reusa o mecanismo inteiro.
   */
  assinatura?: (q: Question) => string;
  /**
   * **O anti-eco apertado**: a mesma resposta não volta nas DUAS rodadas seguintes (ver
   * `pesoApertado`, em `sorteio.ts`). Decisão dele em 30/11, para os itens de instrumento.
   *
   * Não é o padrão porque num exercício de ouvido reencontrar a mesma coisa cedo é parte do treino.
   * Num de braço, com pool de doze notas, medido: sem isto saem 8,5 notas distintas em cada 12
   * rodadas; com isto, 11.
   */
  antiEcoForte?: boolean;
  /**
   * Por que estas configurações não geram pergunta. Devolve a mensagem já traduzida, ou `null`.
   *
   * Existe para a decisão 13: **item ambíguo não pode gerar "erro do usuário"**. Quando a própria
   * configuração torna a pergunta impossível de responder, o certo não é sortear e corrigir — é
   * recusar e dizer por quê. O caso que criou isto: menor melódica clássica e jazz **soam idênticas
   * subindo**, então pedir para distinguir as duas só com direção ascendente é pedir o impossível
   * (decisão 70).
   *
   * O Player chama antes de `make` e, havendo mensagem, **não chama `make`**.
   */
  problema?: (s: Record<string, SettingValue>, ctx: Ctx) => string | null;
  /** Só em `ambiente` e `tarefa`: tela própria, carregada sob demanda. */
  screen?: () => Promise<{ default: ComponentType<ScreenProps> }>;
}

/** Um item que o Player sabe rodar: tem `make`. */
export type SeriesItem = CatalogItem & { make: NonNullable<CatalogItem['make']> };
export const isSeries = (i: CatalogItem): i is SeriesItem => typeof i.make === 'function';
