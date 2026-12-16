import { materialDoCampo, GRAUS_CROMATICOS, type CampoDoExercicio } from '../../theory/campo-harmonico';
import { mod, pick, regiao, scaleDegs, shuffle, tonicaNaRegiao } from '../helpers';
// Sobe o CONJUNTO para dentro da região — o mesmo motor que o `ouvido-campo` usa, e pelo mesmo motivo.
import { caberNaFaixa } from '../../theory/cadencia-harmonica';
import type { Question } from '../helpers';
import { RASCUNHO } from '../publicacao';
import type { CatalogItem } from '../types';

/**
 * **Que nota está no baixo?** — ideia do Paulo em 16/12/2026.
 *
 * O acorde soa com uma nota no baixo, e a pergunta é **qual grau da tonalidade** essa nota é. Os três
 * estágios que ele desenhou são o eixo do item: *"começar com notas do acorde, depois passar pra notas
 * da escala mas não do acorde, depois notas de fora da escala"*.
 *
 * ## Por que é item, e não modo do `ouvido-campo`
 *
 * **Contraria a decisão 15 de propósito, e a escolha é dele.** O `ouvido-campo` já tem tudo o que isto
 * precisa — toca acorde do campo com nota segurada no baixo, e já guarda a nota como grau cromático da
 * tonalidade. Levantei as três saídas (modo · item próprio · modo com o eixo renomeado) e ele escolheu
 * item próprio: *"acho que deve ser um exercício próprio mesmo"*.
 *
 * O argumento a favor: ali o eixo `resposta` governa **com quanta precisão** se nomeia o acorde, e aqui
 * o que se responde é **outra coisa**. Um item que às vezes responde `vi` e às vezes `1` é um item com
 * dois assuntos — e o `ouvido-campo` já tem vinte configurações.
 *
 * ## Por que não cabe no `ouvido-acorde`
 *
 * Medido em 16/12: lá o acorde soa **sempre sobre a mesma fundamental, sem tonalidade nenhuma** — o
 * acorde é o próprio contexto dele. Sem escala, o estágio 2 ("notas da escala mas não do acorde") não é
 * sequer dizível, e os três estágios colapsam num só.
 *
 * ## O som: dois timbres ao mesmo tempo
 *
 * ## Sem eixo de timbre, por ora
 *
 * Os outros dez itens de ouvido oferecem `TIMBRE`, e este **não**. O motivo é uma guarda que existe
 * por bom motivo: `timbre-nos-itens.test.ts` trata *"voz de braço no som"* como **item de braço**, e
 * exige que ali o sorteio não faça a voz passear — porque num item de braço a voz é o instrumento que
 * se está aprendendo.
 *
 * Aqui o baixo é **papel de registro**, não superfície de resposta, e seria um terceiro caso: voz fixa
 * por grupo com voz de pergunta livre. Afrouxar a guarda para acomodá-lo arriscaria esconder regressão
 * nos itens de braço de verdade. Então o acorde soa no piano padrão e o baixo na voz de baixo, e o eixo
 * de timbre espera o caso ser modelado direito.
 *
 * *"Eu estava imaginando ter o som de contrabaixo fazendo o baixo, não necessariamente só o piano."*
 * Isso exigiu `SoundContent.comAnterior`, porque `vozPorGrupo` dá timbre por grupo e grupos tocavam em
 * sequência — o baixo saía antes ou depois do acorde. Agora o grupo do baixo começa no mesmo instante.
 */

/** Os três estágios, na ordem que ele descreveu. `todas` é o fim da linha, não a entrada. */
const MATERIAIS = ['do-acorde', 'da-escala', 'de-fora', 'todas'] as const;
type Material = (typeof MATERIAIS)[number];

/**
 * De onde a nota do baixo pode vir, em semitons acima da tônica.
 *
 * **Enumera em vez de sortear com tentativa e erro** (passo 6 do `novo-item.md`): o espaço são doze
 * classes, e filtrar é mais barato e mais honesto que repetir `randInt` até cair no conjunto certo.
 */
function pcsDoBaixo(material: Material, semisDoAcorde: readonly number[], semisDaEscala: readonly number[]): number[] {
  const noAcorde = (p: number) => semisDoAcorde.some(s => mod(s, 12) === p);
  const naEscala = (p: number) => semisDaEscala.includes(p);
  const todas = Array.from({ length: 12 }, (_, i) => i);
  if (material === 'do-acorde') return todas.filter(noAcorde);
  if (material === 'da-escala') return todas.filter(p => naEscala(p) && !noAcorde(p));
  if (material === 'de-fora') return todas.filter(p => !naEscala(p));
  return todas;
}

export const baixoDeOuvido: CatalogItem = {
  id: 'baixo-de-ouvido',
  kind: 'serie',
  publicacao: RASCUNHO,
  requires: {},
  validation: ['deterministic'],
  mobile: true,
  objetos: ['harmonia', 'notas'],
  tarefas: ['ouvir'],
  primaryModule: 'ouvido',
  skillTags: ['ear.harmonic_function'],
  contentTags: ['harmony.diatonic_field', 'chord.triads', 'chord.sevenths'],
  respeita: ['key', 'range'],
  settings: ctx => [
    { id: 'material', label: ctx.t('settings.bassMaterial'), type: 'single',
      options: MATERIAIS.map(id => ({ id, label: ctx.t(`settings.bassMaterial_${id}`) })) },
    { id: 'campo', label: ctx.t('settings.field'), type: 'single',
      options: [{ id: 'maior', label: ctx.t('settings.fieldMajor') }, { id: 'menor', label: ctx.t('settings.fieldMinor') }] },
    { id: 'tetrades', label: ctx.t('settings.tetrads'), type: 'toggle' },
    /**
     * **Junto ou antecipado** — e a escolha é por ouvido, não por argumento: um baixista de verdade
     * costuma antecipar. Os dois existem porque *"questão de som se resolve ouvindo"*.
     *
     * **Não é `soPresentation`**, e o teste cobra isso com razão: trocar o ataque muda os `groups` da
     * pergunta, não só como ela é tocada. O preço é que trocar sorteia um acorde novo.
     */
    { id: 'ataque', label: ctx.t('settings.bassAttack'), type: 'single',
      options: [{ id: 'junto', label: ctx.t('settings.bassAttack_junto') }, { id: 'antes', label: ctx.t('settings.bassAttack_antes') }] },
  ],
  defaults: { material: 'do-acorde', campo: 'maior', tetrades: false, ataque: 'junto' },
  presets: [
    { id: 'do-acorde', nome: 'presets.baixoDoAcorde', settings: { material: 'do-acorde', tetrades: false } },
    { id: 'do-acorde-tetrades', nome: 'presets.baixoDoAcordeTetrades', settings: { material: 'do-acorde', tetrades: true } },
    { id: 'da-escala', nome: 'presets.baixoDaEscala', settings: { material: 'da-escala', tetrades: true } },
    { id: 'de-fora', nome: 'presets.baixoDeFora', settings: { material: 'de-fora', tetrades: true } },
    { id: 'todas', nome: 'presets.baixoTodas', settings: { material: 'todas', tetrades: true } },
  ],
  make: (s, ctx) => {
    const campo = (s.campo as CampoDoExercicio) ?? 'maior';
    /**
     * A tônica sai da **região pedida**, e não de uma faixa cravada como no `ouvido-campo`.
     * Cravar 55–64 ali funciona porque lá o acorde é o som inteiro; aqui há uma nota **abaixo** dele,
     * e um acorde cravado embaixo da região fura o piso com a melhor das intenções. Medido: tocava 55
     * com piso em 64.
     */
    const tonica = tonicaNaRegiao(ctx);
    /**
     * **Só o campo diatônico.** `materialDoCampo` devolve os graus do campo **e os empréstimos**, e sem
     * filtrar o estágio 1 — o mais gentil, as notas do próprio acorde — saía sobre `♭II` e `ii°`.
     * Medido ouvindo, não em teste: um acorde emprestado no primeiro nó contradiz a entrada suave.
     */
    const acorde = pick(materialDoCampo(campo, s.tetrades === true, ctx.conv).filter(a => !a.emprestimo));
    // Os semitons da escala acima da tônica — `scaleDegs` devolve [grau, semitons] por grau.
    const semisDaEscala = scaleDegs(campo === 'maior' ? 'maior' : 'menor').map(([, semi]) => mod(semi, 12));
    const pool = pcsDoBaixo((s.material as Material) ?? 'do-acorde', acorde.semis, semisDaEscala);
    const semiDoBaixo = pick(pool);

    /**
     * ⚠️ `semis` **já inclui a fundamental** — a interface diz "semitons do acorde acima da tônica",
     * e `campo-harmonico` os monta como `pc(root) + grau`. Somar `acorde.semi` de novo desloca o
     * acorde pelo offset da fundamental duas vezes, e o que soa deixa de ser o que o romano diz.
     * Foi o que aconteceu na primeira versão, e quem pegou foi o teste dos estágios.
     */
    const acordeBase = acorde.semis.map(x => tonica + x);
    /**
     * **A nota do baixo é a primeira ocorrência da classe abaixo do acorde** — e quem resolve o caso
     * difícil é `acomodarMelodiaEAcorde`: quando não há oitava livre embaixo, **quem se move é o
     * acorde**, não a nota. Escrever isso à mão já produziu um defeito medido no `ouvido-campo` (a
     * nota voltava para dentro do acorde e soava acima da mais grave), e motor duplicado é proibido.
     */
    const faixa = regiao(ctx);
    const pcBaixo = mod(tonica + semiDoBaixo, 12);
    /**
     * **O baixo é a primeira ocorrência da classe abaixo do acorde** — e aí o conjunto inteiro sobe
     * para dentro da região, acorde e baixo **juntos**.
     *
     * Subir junto é o ponto: a distância entre o baixo e o acorde **é o caráter da pergunta**, e é a
     * mesma razão pela qual o `ouvido-campo` move contexto e alvo de uma vez. A primeira versão usava
     * `acomodarMelodiaEAcorde`, que sobe só o acorde — e medindo saiu acorde **quatro oitavas** acima
     * do baixo, que não é um acorde com um baixo, é duas coisas desconexas.
     */
    let baixoBase = Math.min(...acordeBase) - 1;
    while (mod(baixoBase, 12) !== pcBaixo) baixoBase -= 1;
    const [acordeMidi, [baixoMidi]] = caberNaFaixa([acordeBase, [baixoBase]], faixa.lo, faixa.hi);

    const certa = GRAUS_CROMATICOS[semiDoBaixo];
    /**
     * **Distratores que o próprio gerador poderia ter produzido** (passo 6 do `novo-item.md`): os
     * outros graus do MESMO pool, nunca de outro estágio. Oferecer um cromático num nó de notas do
     * acorde entregaria a resposta por eliminação.
     */
    const outros = shuffle(pool.filter(p => p !== semiDoBaixo)).slice(0, 4);
    const opcoes = shuffle([semiDoBaixo, ...outros]).map(p => ({ id: GRAUS_CROMATICOS[p], label: GRAUS_CROMATICOS[p] }));

    const antecipa = s.ataque === 'antes';
    const q: Question = {
      prompt: ctx.t('quiz.whichBassNote'),
      visual: { kind: 'ear' },
      surface: { kind: 'choices', options: opcoes, compact: true },
      expected: { kind: 'option', id: certa },
      sound: {
        groups: antecipa ? [[baixoMidi], acordeMidi] : [acordeMidi, [baixoMidi]],
        // Junto: o grupo do baixo volta ao instante do acorde. É o que `comAnterior` destravou.
        comAnterior: antecipa ? [] : [1],
        vozPorGrupo: antecipa ? ['baixo', undefined] : [undefined, 'baixo'],
        /**
         * ⚠️ **O pedaço precisa declarar a própria voz.** O Player monta um `SoundContent` novo para
         * tocar um pedaço, e ali `vozPorGrupo` sai de `parte.voz` — não do `vozPorGrupo` da pergunta
         * (`Player.tsx`, no `onPlayParte`). Sem isto o botão "Baixo" tocava com a voz da pergunta, que
         * é piano: foi o que o Paulo ouviu em 16/12.
         */
        partes: [
          { id: 'acorde', label: ctx.t('quiz.partChord'), groups: [acordeMidi] },
          { id: 'baixo', label: ctx.t('quiz.partBass'), groups: [[baixoMidi]], voz: 'baixo' },
        ],
      },
      reveal: `${certa}  ·  ${acorde.roman}`,
    };
    return q;
  },
};
