import { CHORDS, SEVENTHS, TRIADS, chordName, chordTypes, mod, pick, porComplexidade, randInt, shuffle } from '../helpers';
// A grafia de um grau do acorde sai do próprio acorde: `quality` diz se é justo, aumentado, diminuto.
import { isPerfectClass, quality } from '../../theory/core';
import type { ChordId, Question } from '../helpers';
import { GRAUS_CROMATICOS } from '../../theory/campo-harmonico';
import { RASCUNHO } from '../publicacao';
import type { CatalogItem } from '../types';

/**
 * **Que nota está no baixo?** — ideia do Paulo em 16/12/2026, redesenhada com ele no mesmo dia.
 *
 * Um acorde soa com uma nota no baixo, e a pergunta é **que grau do ACORDE** essa nota é.
 *
 * ## O redesenho, e por que ele simplificou tudo
 *
 * A primeira versão media o grau contra a **tonalidade**, com o acorde vindo do campo harmônico. Ele
 * corrigiu: *"eu tava pensando nos graus do acorde... aí tanto faz qual grau do campo harmônico é o
 * acorde em questão. seria algo mais próximo de qualidade de acordes"*.
 *
 * Com isso o campo harmônico sai inteiro, e o item passa a ser **sobre a relação**, não sobre a
 * tonalidade: nenhum centro tonal, nenhuma cadência, nenhum algarismo romano. Só um acorde e uma nota
 * embaixo dele.
 *
 * E então ele cortou mais: *"podemos parar de falar em notas 'naturais' e 'de fora'. apenas notas do
 * acorde ou de fora"*. Isso **dissolveu a questão teórica** que eu não sabia responder — qual modo
 * serve a qual qualidade, onde m7 pode ser dórico ou eólio. Medindo em graus simples a partir da
 * fundamental do acorde, a nona é "2" e a décima primeira é "4": a distinção entre tensão natural e
 * alterada desaparece porque ninguém mais a nomeia, e **nenhum modo é afirmado**.
 *
 * Os rótulos são os mesmos doze de sempre (`GRAUS_CROMATICOS`), só que **ancorados na fundamental do
 * acorde** em vez da tônica da tonalidade.
 *
 * ## A fundamental sorteia, e isso não é detalhe
 *
 * O `ouvido-acorde` toca sempre sobre dó, e ali está certo: a pergunta é a qualidade. Aqui, com
 * fundamental fixa, "a terça" seria **sempre o mesmo Mi** — daria para responder por altura absoluta
 * sem ouvir função nenhuma. Por isso o padrão aqui é sorteada, ao contrário do vizinho.
 *
 * ## O som
 *
 * **Dois timbres ao mesmo tempo**, que é o que `SoundContent.comAnterior` destravou: o acorde no
 * piano e o baixo na voz de baixo, começando no mesmo instante. E o pedaço do baixo **declara a
 * própria voz** — o Player monta um `SoundContent` novo ao tocar um pedaço, e sem isso o botão
 * "Baixo" tocava piano (ele ouviu e relatou).
 *
 * **O baixo mora em registro de baixo**, não na faixa de prática: a região diz onde o material da
 * pergunta soa, e aqui a nota grave é um baixo — Mi1 a Sol2 é onde um baixo de quatro cordas vive.
 * Medido antes: preso à região, ele saía entre Dó3 e Dó4, que é piano. Por isso o item declara não
 * respeitar `range`, e está na lista de exceções de `contexto-musical.test.ts` com esse motivo.
 */

/** Notas do acorde, ou de fora dele. **Só duas** — a simplificação é dele, e é o que evita doutrina. */
const MATERIAIS = ['do-acorde', 'de-fora', 'todas'] as const;
type Material = (typeof MATERIAIS)[number];

/**
 * **Como um grau do acorde se escreve** — e por que `GRAUS_CROMATICOS` não serve para ele.
 *
 * Aquela lista é toda em bemóis, então a quinta de um acorde **aumentado** saía como `♭6` e a sétima
 * de um **diminuto** como `6`. Certo em classe de altura e **errado em grafia** — e grafia é coisa que
 * este projeto não contorna. O Paulo ouviu o item em 16/12 e isso ficou registrado como pendência.
 *
 * O conserto não é doutrina nenhuma: **o acorde já sabe o número de cada grau dele**. `CHORDS[q].degs`
 * guarda pares `[num, semis]`, e `quality` diz se aquele número naquela distância é justo, maior,
 * menor, aumentado ou diminuto. Daí o rótulo sai sozinho — `♯5` no aumentado, `♭♭7` no diminuto.
 */
export function grauEscrito(num: number, semis: number): string {
  const q = quality({ num, semis });
  const acc = q === 'A' ? '♯'
    : q === 'd' ? (isPerfectClass(num) ? '♭' : '♭♭')
      : q === 'm' ? '♭' : '';
  return `${acc}${num}`;
}

/**
 * O registro do baixo: Mi1 (28) a Sol2 (43) é a extensão de um baixo de quatro cordas soltas.
 *
 * ⚠️ **As três do topo saem sintetizadas, e isso foi aceito.** Desde a decisão 115 a voz de baixo é
 * gravada de 28 a 40, e acima disso volta a corda pulsada — então Fá2, Fá♯2 e Sol2 soam diferente das
 * outras **dentro deste exercício**. Eu ofereci baixar o teto para 40, e o Paulo preferiu **manter o
 * Sol da corda solta e aceitar a emenda** (17/12). O volume está casado: 0,00 dB na emenda, medido
 * renderizando pelo motor.
 *
 * `baixo-de-ouvido.test.ts` tranca o tamanho dessa emenda em **três semitons**. Não é zelo: o que ele
 * aceitou foi uma emenda deste tamanho, e alargá-la — subindo o teto do exercício ou baixando o do
 * pacote — é pergunta nova, não ajuste.
 */
export const BAIXO = { lo: 28, hi: 43 };
/** O acorde soa bem acima dele, numa região média de teclado. */
const ACORDE = { lo: 55, hi: 76 };

export const baixoDeOuvido: CatalogItem = {
  id: 'baixo-de-ouvido',
  kind: 'serie',
  publicacao: RASCUNHO,
  requires: {},
  validation: ['deterministic'],
  mobile: true,
  objetos: ['acordes', 'notas'],
  tarefas: ['ouvir'],
  primaryModule: 'ouvido',
  skillTags: ['ear.chord_quality'],
  contentTags: ['chord.triads', 'chord.sevenths'],
  /**
   * **Nem `key` nem `range`.** Sem tonalidade porque o grau é do acorde, e o acorde é o próprio
   * contexto dele — é o mesmo motivo pelo qual o `ouvido-acorde` também não respeita `key`. Sem
   * região porque o baixo mora em registro de baixo, não na faixa de prática.
   */
  respeita: [],
  settings: ctx => [
    { id: 'material', label: ctx.t('settings.bassMaterial'), type: 'single',
      options: MATERIAIS.map(id => ({ id, label: ctx.t(`settings.bassMaterial_${id}`) })) },
    { id: 'tipos', label: ctx.t('settings.whichChords'), type: 'multi', justify: true,
      options: chordTypes(ctx.t, porComplexidade([...TRIADS, ...SEVENTHS]), ctx.conv) },
    /**
     * **Junto ou antecipado** — e a escolha é por ouvido, não por argumento: um baixista costuma
     * antecipar. Não é `soPresentation`, e o teste cobra isso com razão: trocar muda os `groups` da
     * pergunta, não só como ela é tocada.
     */
    { id: 'ataque', label: ctx.t('settings.bassAttack'), type: 'single',
      options: [{ id: 'junto', label: ctx.t('settings.bassAttack_junto') }, { id: 'antes', label: ctx.t('settings.bassAttack_antes') }] },
    /**
     * Fundamental fixa existe para quem quiser praticar sem transpor — mas **não é o padrão**, e o
     * cabeçalho diz por quê.
     */
    { id: 'fundamental', label: ctx.t('settings.chordRoot'), type: 'single',
      options: [{ id: 'sorteada', label: ctx.t('settings.rootRandom') }, { id: 'fixa', label: ctx.t('settings.rootFixed') }] },
  ],
  defaults: { material: 'do-acorde', tipos: [...TRIADS], ataque: 'junto', fundamental: 'sorteada' },
  presets: [
    { id: 'triades', nome: 'presets.baixoTriades', settings: { material: 'do-acorde', tipos: [...TRIADS] } },
    { id: 'tetrades', nome: 'presets.baixoTetrades', settings: { material: 'do-acorde', tipos: [...SEVENTHS] } },
    { id: 'de-fora', nome: 'presets.baixoDeFora', settings: { material: 'de-fora', tipos: [...SEVENTHS] } },
    { id: 'todas', nome: 'presets.baixoTodas', settings: { material: 'todas', tipos: [...TRIADS, ...SEVENTHS] } },
  ],
  make: (s, ctx) => {
    const tipos = (Array.isArray(s.tipos) && s.tipos.length ? s.tipos : TRIADS) as ChordId[];
    const qualidade = pick(tipos);
    const semisDoAcorde = CHORDS[qualidade].degs.map(([, semi]) => mod(semi, 12));
    const raiz = s.fundamental === 'fixa' ? 0 : randInt(0, 11);

    /**
     * De onde a nota do baixo pode vir, **em semitons acima da fundamental do acorde**. Enumera e
     * filtra em vez de sortear com tentativa e erro: são doze classes, e o passo 6 do `novo-item.md`
     * pede justamente isto.
     */
    /**
     * **O rótulo de cada classe**: grau do acorde quando a nota pertence a ele, grau cromático quando
     * não. Dentro de uma pergunta não há colisão — o material é só do acorde ou só de fora, e no modo
     * misto cada classe aparece uma vez só.
     */
    const porSemi = new Map(CHORDS[qualidade].degs.map(([num, semi]) => [mod(semi, 12), grauEscrito(num, semi)]));
    const rotulo = (p: number) => porSemi.get(p) ?? GRAUS_CROMATICOS[p];

    const todas = Array.from({ length: 12 }, (_, i) => i);
    const material = (s.material as Material) ?? 'do-acorde';
    const pool = material === 'do-acorde' ? todas.filter(p => semisDoAcorde.includes(p))
      : material === 'de-fora' ? todas.filter(p => !semisDoAcorde.includes(p))
        : todas;
    const semiDoBaixo = pick(pool);

    // O acorde em posição fundamental, num registro médio; o baixo no registro de um baixo.
    const base = randInt(ACORDE.lo, ACORDE.hi - 12);
    const fundamentalDoAcorde = base + mod(raiz - mod(base, 12), 12);
    const acordeMidi = semisDoAcorde.map(semi => fundamentalDoAcorde + semi);
    let baixoMidi = BAIXO.lo + mod(raiz + semiDoBaixo - mod(BAIXO.lo, 12), 12);
    if (baixoMidi > BAIXO.hi) baixoMidi -= 12;

    const certa = rotulo(semiDoBaixo);
    /**
     * **Distratores do mesmo pool.** Oferecer um grau de fora do acorde num nó de notas do acorde
     * entregaria a resposta por eliminação — e vice-versa.
     */
    const outros = shuffle(pool.filter(p => p !== semiDoBaixo)).slice(0, 4);
    const opcoes = shuffle([semiDoBaixo, ...outros]).map(p => ({ id: rotulo(p), label: rotulo(p) }));

    const antecipa = s.ataque === 'antes';
    const q: Question = {
      prompt: ctx.t('quiz.whichBassNote'),
      visual: { kind: 'ear' },
      surface: { kind: 'choices', options: opcoes, compact: true },
      expected: { kind: 'option', id: certa },
      sound: {
        groups: antecipa ? [[baixoMidi], acordeMidi] : [acordeMidi, [baixoMidi]],
        comAnterior: antecipa ? [] : [1],
        vozPorGrupo: antecipa ? ['baixo', undefined] : [undefined, 'baixo'],
        // ⚠️ O pedaço declara a própria voz: o Player não herda o `vozPorGrupo` da pergunta ao tocar
        // um pedaço, e sem isto o botão "Baixo" toca piano. Ele ouviu e relatou.
        partes: [
          { id: 'acorde', label: ctx.t('quiz.partChord'), groups: [acordeMidi] },
          { id: 'baixo', label: ctx.t('quiz.partBass'), groups: [[baixoMidi]], voz: 'baixo' },
        ],
      },
      reveal: `${certa}  ·  ${chordName(ctx.t, qualidade, ctx.conv)}`,
    };
    return q;
  },
};
