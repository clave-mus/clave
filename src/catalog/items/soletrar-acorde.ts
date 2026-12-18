import {
  ALL_CHORDS, ALTERADOS, EXTENSOES, ROOTS, SEVENTHS, SEXTAS, TIMBRE, TIMBRE_DEFAULTS, TRIADS,
  arr, buildChord, chordSymbol, chordTypes, midi, noteName, pick, porComplexidade, vozDaPergunta,
  faixaDaRevelacao,
  type ChordId, type Question, type SettingValue,
} from '../helpers';
import { RASCUNHO } from '../publicacao';
import type { CatalogItem } from '../types';

/**
 * **Solfejar acorde** — a cifra de um lado do cartão, as notas do outro.
 *
 * Ideia do Paulo em 18/12/2026: *"um acorde aleatório. ex.: Gsus4♯9. aí pede pro usuário as notas que
 * compõem esse acorde e, opcionalmente, pra ele solfejar o arpejo."*
 *
 * ## Sem veredito, e isso é o desenho inteiro
 *
 * Decisão dele no mesmo dia: *"eu quero que não apareçam aquela pergunta de como foi... isso só
 * atrapalha"*. Por isso a superfície é o `cartao` e não a `autoavaliacao`: ali os três botões **são**
 * a resposta, e é deles que sai a tentativa gravada. Aqui não há resposta nenhuma — vê-se a cifra,
 * dizem-se as notas, vira-se o cartão. O item declara `validation: ['none']` e produz **atividade**:
 * minutos e configuração, nunca evidência nem autoavaliação. Ver `Surface.cartao`.
 *
 * ## Por que item novo, e não um modo do `acorde-na-pauta`
 *
 * Pela decisão 52 lida ao pé da letra, "da cifra para as notas" já existe: é o atalho *Escrever o
 * acorde da cifra*. O que muda aqui não é a superfície — é **não haver superfície**: a resposta é
 * dita ou cantada, o app não confere, e o gabarito é a grafia escrita mais o arpejo soando nota por
 * nota. Decisão dele em 18/12, ciente de que um item de teoria assim já existiu (`teoria-acordes`,
 * removido na revisão de 04/11 por ter par na pauta).
 *
 * ## O solfejo é o item, e mesmo assim não exige voz
 *
 * `requires.voz` não é sobre validação — o app nunca sabe se alguém cantou. É filtro de contexto:
 * declará-lo esconderia o item de todo lugar onde não dá para fazer barulho. Como dizer as notas
 * mentalmente funciona no ônibus, o item não o declara, e o enunciado convida a cantar.
 *
 * ## O vocabulário
 *
 * As 27 qualidades que `CHORDS` tem hoje. O `Gsus4(♯9)` do exemplo **ainda não existe** — `CHORDS`
 * recusa duas alterações simultâneas, e a razão escrita lá é de outro item (*"não acrescenta nada ao
 * exercício, que pergunta a fundamental"*). Ele aprovou ampliar numa tarefa de curadoria à parte, com
 * uma condição: **qualidade nova fica só aqui** — ver `vocabulario-do-cartao.test.ts`, que trava hoje
 * por onde elas poderiam vazar.
 */
/**
 * **As cinco famílias, por número de notas** — a mesma conta do `ouvido-acorde`, e o rótulo promete
 * isso: os suspensos são tríades (três notas) e os dois raros são tétrades (quatro).
 *
 * `vocabulario-do-cartao.test.ts` confere que **toda** qualidade de `CHORDS` cai em exatamente uma
 * família daqui: é o que impede uma qualidade nova de existir no motor e não aparecer em lugar nenhum.
 */
const FAMILIAS: [string, ChordId[]][] = [
  ['triades', [...TRIADS, 'sus2', 'sus4']],
  ['tetrades', [...SEVENTHS, '7M#5', 'm7M']],
  ['extensoes', [...EXTENSOES]],
  ['alterados', [...ALTERADOS]],
  ['sextas', [...SEXTAS]],
];

/** Todas as qualidades que o item oferece — a lista completa de chips. */
const TODAS: ChordId[] = [...ALL_CHORDS, ...SEXTAS, ...EXTENSOES, ...ALTERADOS];

export const soletrarAcorde: CatalogItem = {
  id: 'soletrar-acorde',
  objetos: ['acordes'], tarefas: ['nomear', 'audiar'],
  primaryModule: 'teoria',
  skillTags: ['theory.chord_construction', 'ear.audiation'],
  contentTags: ['chord.triads', 'chord.sevenths'],
  kind: 'serie', requires: {}, validation: ['none'], mobile: true,
  /**
   * **Não respeita nada, e declara isso.** A fundamental é sorteada entre as doze grafias usuais
   * (`ROOTS`), não tirada da tonalidade: o exercício é sobre o acorde em si, e prendê-lo a uma
   * tonalidade tiraria do sorteio justo os acordes que não cabem nela. Mesma escolha do
   * `baixo-de-ouvido`, e `contexto-declarado.test.ts` mede se é verdade.
   */
  respeita: [],
  publicacao: RASCUNHO,
  settings: ctx => [
    /**
     * **As famílias são as deste item**, e não as compartilhadas — pelo mesmo motivo do
     * `ouvido-acorde` (`sus2`, `sus4`, `7M(♯5)` e `m(7M)` ficariam órfãs das listas de `theory/core`)
     * e por um a mais: quando o vocabulário crescer, o acorde novo entra **aqui** e em lugar nenhum.
     */
    { id: 'familias', label: ctx.t('settings.types'), type: 'multi', justify: true, options: [
      { id: 'triades', label: ctx.t('settings.triads') },
      { id: 'tetrades', label: ctx.t('settings.tetrads') },
      { id: 'extensoes', label: ctx.t('settings.extensions') },
      { id: 'alterados', label: ctx.t('settings.altered') },
      { id: 'sextas', label: ctx.t('settings.sixths') },
    ] },
    /** E a escolha uma a uma, filtrada pelas famílias marcadas: é ela que um atalho usa para dizer
     *  "só os suspensos", e família é grossa demais para isso. */
    { id: 'tipos', label: ctx.t('settings.whichChords'), type: 'multi', justify: true,
      options: chordTypes(ctx.t, porComplexidade(TODAS), ctx.conv),
      opcoesDe: valores => chordTypes(ctx.t, porComplexidade(daFamilia(valores)), ctx.conv) },
    /**
     * **O arpejo soa ao virar o cartão** — *"ao ver a resposta, já pode vir (ou não) o som do
     * arpejo"* (Paulo, 18/12). Ligado por padrão: o som é o gabarito do solfejo, e quem o quiser
     * desligado continua com o botão para ouvi-lo quando quiser.
     */
    { id: 'soarAoRevelar', label: ctx.t('spellChord.soundOnReveal'), type: 'toggle' },
    ...TIMBRE(ctx),
  ],
  defaults: {
    familias: ['triades', 'tetrades'], tipos: ['maior', 'menor', '7', 'm7', '7M'],
    soarAoRevelar: true, ...TIMBRE_DEFAULTS,
  },
  presets: [
    { id: 'triades', nome: 'presets.triades',
      settings: { familias: ['triades'], tipos: ['maior', 'menor', 'dim', 'aum'] } },
    { id: 'tetrades', nome: 'presets.tetrades',
      settings: { familias: ['tetrades'], tipos: ['7M', '7', 'm7', 'm7b5', 'dim7'] } },
    { id: 'suspensos', nome: 'presets.soletrarSuspensos',
      settings: { familias: ['triades'], tipos: ['sus2', 'sus4'] } },
    { id: 'com-nona', nome: 'presets.acordeComNona',
      settings: { familias: ['extensoes'], tipos: ['7(9)', '7M(9)', 'm7(9)'] } },
    { id: 'alterados', nome: 'presets.acordeAlterados',
      settings: { familias: ['alterados'], tipos: [...ALTERADOS] } },
    { id: 'tudo', nome: 'presets.tudo',
      settings: { familias: ['triades', 'tetrades', 'extensoes', 'alterados', 'sextas'], tipos: [...TODAS] } },
  ],
  /** O arpejo é para cantar junto: notas separadas, sem pressa. */
  presentation: { gap: 0.5 },
  make(s, ctx): Question {
    const qualidade = pick(qualidades(s));
    /**
     * **A fundamental no registro de quem canta.** `ROOTS` vem na oitava 4 (Dó4 = 60), e dali uma
     * décima terceira chega ao Lá5 — alto para a maioria das vozes e sem necessidade nenhuma. Com a
     * fundamental entre Dó3 e Si3 o acorde mais largo (`7(13)`) termina em Lá♭5, e a mais grave fica
     * no Dó3 (131 Hz), que é o piso que os voicings de piano já usam por causa do alto-falante de
     * celular.
     */
    const raiz = { ...pick(ROOTS), oct: 3 };
    const notas = buildChord(raiz, qualidade);
    const alturas = notas.map(midi);
    const cifra = chordSymbol(raiz, qualidade, ctx.conv);
    /**
     * **A grafia vem do acorde, nota por nota** — é a resposta do exercício, não enfeite. Um `Dó°7`
     * se escreve **Dó Mi♭ Sol♭ Si♭♭**, com o dobrado, e "consertar" isso faria dele outro acorde
     * (decisão dele em 20/11). Medido: 25 dos 324 pares fundamental × qualidade caem num acidente
     * dobrado, todos corretos, e todos em `°`, `°7`, `m7(♭5)`, `(♯5)`, `7M(♯5)` ou `7(♯9)`.
     */
    const nomes = notas.map(n => noteName(n, ctx.naming));

    return {
      /** O cartão é a cifra, grande e sozinha. A instrução mora na descrição do item, no rodapé. */
      prompt: cifra,
      visual: { kind: 'text', text: '' },
      surface: { kind: 'cartao' },
      /**
       * ⚠️ **Não há o que conferir, e este valor nunca é consultado.** O tipo pede um `expected`, e
       * um campo que mente menos que os outros: `visto` não afirma acerto nenhum — nenhuma tentativa
       * é gravada neste item (ver `Surface.cartao`).
       */
      expected: { kind: 'option', id: 'visto' },
      sound: {
        groups: [alturas],
        partes: [
          { id: 'resposta', label: ctx.t('spellChord.partArpeggio'), groups: alturas.map(m => [m]),
            ...(s.soarAoRevelar === false ? {} : { aoRevelar: true as const }) },
          { id: 'acorde', label: ctx.t('quiz.partChord'), groups: [alturas] },
        ],
      },
      // O som nunca se antecipa à pessoa: o cartão é para resolver de cabeça antes de ouvir.
      autoplay: false,
      reveal: `${cifra}  ·  ${nomes.join(' ')}`,
      /** O teclado diz **onde** as notas estão e deixa tocar uma a uma — que é como se corrige um
       *  solfejo. Os nomes vão nas teclas porque aqui a grafia é a resposta. */
      revelacao: { kind: 'keyboard', ...faixaDaRevelacao(alturas), notas: alturas,
        rotulos: Object.fromEntries(alturas.map((m, i) => [m, nomes[i]])) },
      presentation: vozDaPergunta(s),
    };
  },
};

/** As qualidades que as famílias marcadas oferecem; sem nenhuma marcada, o padrão da tela. */
function daFamilia(s: Record<string, unknown>): ChordId[] {
  const marcadas = Array.isArray(s.familias) ? (s.familias as string[]) : ['triades', 'tetrades'];
  const out = FAMILIAS.filter(([id]) => marcadas.includes(id)).flatMap(([, ids]) => ids);
  return out.length ? out : FAMILIAS.filter(([id]) => id === 'triades' || id === 'tetrades').flatMap(([, ids]) => ids);
}

/**
 * **Os chips marcados, dentro das famílias marcadas.** Sem interseção — acabou de marcar uma família
 * e ainda não escolheu chip —, vale a família inteira: melhor sortear o que ela oferece que recusar
 * uma tela recém-aberta. Mesma regra do `ouvido-acorde`.
 */
function qualidades(s: Record<string, SettingValue>): ChordId[] {
  const oferecidas = daFamilia(s);
  const escolhidas = arr(s.tipos as never, []) as ChordId[];
  const cruzado = escolhidas.filter(t => oferecidas.includes(t));
  return cruzado.length ? cruzado : oferecidas;
}
