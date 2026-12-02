import {
  CLEFS, FRETS, INST, bracoDoPerfil, faixaDaClave, fretRange, faixaDoBraco, notaGrafada, pcsPermitidas, pickClef,
  noteName, quintasDaTonalidade, regiao, tuningOf, vozDoBraco,
} from '../helpers';
import type { Question } from '../helpers';
import type { CatalogItem, Surface } from '../types';
import { RASCUNHO } from '../publicacao';
import { sortearMelodia } from '../../theory/melodia';

/**
 * **Tocar o que está escrito** — uma frase curta na pauta, e a tarefa é tocá-la no instrumento, na
 * ordem.
 *
 * Ideia dele em 30/11:
 *
 * > *"um modo pra pedir várias notas de uma vez, pedindo pro usuário tocar na ordem... seria legal
 * > atrelar isso à leitura de partituras - mostrar uma partitura com umas 3 notas e pedir pro
 * > usuário tocar as notas no instrumento (sem ligar pro ritmo, e deixando isso explícito)."*
 *
 * ## Por que item novo, e não modo do `nota-no-instrumento`
 *
 * Medido antes de decidir: **nenhum item do catálogo mostra pauta e pede para tocar**. Varri os 23
 * itens com todos os atalhos, procurando visual de pauta com superfície de instrumento, e não há.
 *
 * A primeira saída que propus a ele foi um modo do `melodia-de-ouvido`, que já tem o gerador de
 * melodia e já aceita resposta no braço e no teclado — faltaria só cruzar "pauta à vista" com
 * "responde tocando". Ele preferiu item novo na leitura, e tem razão pelo lado do catálogo: aquele
 * item mora em `ouvido`, e um modo de leitura ali seria achável no lugar errado.
 *
 * **O motor continua sendo um só** (`theory/melodia.ts`), que é o que a regra contra motor
 * duplicado pede. O que este item acrescenta é a ponta: ler da pauta, tocar no instrumento, e a
 * conferência por contorno **ordenado**.
 *
 * ## O ritmo não conta, e isso é dito
 *
 * Decisão dele, e está no enunciado. A pauta desenha semínimas porque desenhar alguma coisa é
 * inevitável; o que se mede é a ordem das alturas.
 */
export const tocarOQueEstaEscrito: CatalogItem = {
  id: 'tocar-o-que-esta-escrito',
  objetos: ['notas', 'notacao'], tarefas: ['ler', 'tocar'],
  primaryModule: 'leitura',
  skillTags: ['notation.pitch_reading', 'fretboard.note_finding', 'keyboard.note_finding'],
  contentTags: ['pitch.naturals', 'pitch.accidentals', 'clef.treble', 'clef.bass', 'instrument.guitar', 'instrument.bass', 'instrument.keyboard'],
  kind: 'serie', requires: {}, validation: ['deterministic'], mobile: true,
  respeita: ['key', 'range', 'material'],
  publicacao: RASCUNHO,
  settings: ctx => [
    /**
     * **Quantas notas.** Três é o que ele descreveu (*"uma partitura com umas 3 notas"*), e é o
     * padrão. Duas existe para quem está começando; cinco é onde a leitura vira frase.
     */
    { id: 'quantas', label: ctx.t('playWritten.howMany'), type: 'single', justify: true,
      options: ['2', '3', '4', '5'].map(n => ({ id: n, label: n })) },
    /**
     * **O maior salto entre notas vizinhas**, em semitons. Grau conjunto (2) é leitura de escala;
     * uma quinta (7) já obriga a achar a nota no braço em vez de andar com o dedo.
     */
    { id: 'salto', label: ctx.t('playWritten.leap'), type: 'single', options: [
      { id: '2', label: ctx.t('playWritten.leapStep') },
      { id: '4', label: ctx.t('playWritten.leapThird') },
      { id: '7', label: ctx.t('playWritten.leapFifth') },
      { id: '12', label: ctx.t('playWritten.leapOctave') },
    ] },
    // O instrumento é o do perfil por padrão, como em todo item de instrumento (decisão dele).
    { ...INST(ctx), options: [...(INST(ctx).options ?? []), { id: 'piano', label: ctx.t('settings.instrumentPiano') }] },
    { ...FRETS(ctx), quando: s => s.instrumento !== 'piano' },
    CLEFS(ctx),
  ],
  defaults: { quantas: '3', salto: '7', casas: '0-12', claves: ['sol'] },
  defaultsDo: ctx => ({ instrumento: ctx.params.instrument === 'piano' ? 'piano' : bracoDoPerfil(ctx) }),
  presets: [
    { id: 'tres-no-instrumento', nome: 'presets.escritoTres', settings: { quantas: '3', salto: '7' } },
    { id: 'grau-conjunto', nome: 'presets.escritoGrauConjunto', settings: { quantas: '4', salto: '2' } },
    { id: 'frase', nome: 'presets.escritoFrase', settings: { quantas: '5', salto: '7' } },
  ],
  presentation: { gap: 0.45 },
  make(s, ctx): Question {
    /**
     * ⚠️ **No piano não há afinação**, e quem decide isso é a afinação em si — não o rótulo.
     *
     * Os testes pegaram isto no primeiro minuto ("tuning is not iterable"): com o perfil de piano e
     * o item sem `instrumento` declarado, `tuningOf` cai em `params.tuning`, que ali **não
     * existe**. Perguntar pela afinação cobre os dois caminhos: o rótulo `piano` e a sua ausência.
     */
    const afinacao = s.instrumento === 'piano' ? undefined : tuningOf(s, ctx);
    /**
     * `noBraco`, e não `noPiano` — o nome anterior me traiu no mesmo arquivo: em português "no
     * piano" é *on the piano*, e eu o usei como *not piano*. As duas pernas do `?:` saíram
     * trocadas, e a melodia nascia da faixa de um braço vazio: `Math.min(...[])` é `Infinity`, e a
     * nota virava `NaN`. Os testes pegaram em segundos; o nome é que convidou ao erro.
     */
    const noBraco = !!afinacao?.length;
    const tuning = afinacao ?? [];
    const [de, ate] = fretRange(s);
    const clef = pickClef(s, ctx);
    /**
     * **A frase nasce no alcance de quem vai tocá-la.** No braço, a janela de casas é o limite
     * real; no teclado, a região cruzada com o que a clave lê — ler uma nota que não cabe na mão é
     * uma pergunta sem resposta, que é o defeito de 09/11 noutra roupa.
     */
    const faixa = noBraco
      ? faixaDoBraco(tuning, de === 0 ? 0 : de + 1, ate)
      : regiao(ctx, faixaDaClave(clef));
    const n = Number(s.quantas ?? 3);
    const melodia = sortearMelodia({
      n, lo: faixa.lo, hi: faixa.hi, pcs: pcsPermitidas(ctx), saltoMax: Number(s.salto ?? 7),
    });

    const superficie: Surface = noBraco
      ? { kind: 'fretboard', tuning, from: de, to: ate, quantas: n, alto: true, foco: true }
      : { kind: 'keyboard', lo: faixa.lo, hi: faixa.hi, quantas: n, foco: true };

    return {
      /** O enunciado **diz que o ritmo não conta** — decisão dele, e sem isso a pauta mente. */
      prompt: ctx.t('playWritten.prompt'),
      visual: { kind: 'staff', clef, fifths: quintasDaTonalidade(ctx) ?? undefined,
        columns: melodia.map(m => [notaGrafada(ctx, m)]) },
      surface: superficie,
      /**
       * **Contorno ORDENADO**: a ordem é a pergunta. Num acorde desenhado a ordem dos cliques não
       * aparece no resultado, e por isso lá ela não conta; aqui ela é o que se lê.
       */
      expected: { kind: 'contorno', midis: melodia },
      /**
       * O som só entra **depois** de responder — o Player toca o conteúdo de um item visual ao
       * responder, não ao mostrar. Ouvir antes transformaria leitura em ditado.
       */
      sound: { groups: melodia.map(m => [m]), instrument: noBraco ? vozDoBraco(tuning) : undefined },
      autoplay: false,
      // A revelação é a frase por extenso: quem errou a ordem precisa ver qual era.
      reveal: melodia.map(m => noteName(notaGrafada(ctx, m), ctx.naming)).join(' '),
    };
  },
};
