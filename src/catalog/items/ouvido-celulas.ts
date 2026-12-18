import { ALL_SCALES, VER_O_QUE_SOOU, arr, celulaDeGraus, faixaDaRevelacao, midi, notaGrafada, pick, plain, randInt, scaleDegreeLabels, scaleDegs, scaleName, shuffle, regiao, tonicaNaRegiao, TIMBRE, TIMBRE_DEFAULTS, vozDaPergunta } from '../helpers';
import { acomodarMelodiaEAcorde } from '../../theory/nota-sobre-acorde';
import { materialDoCampo, type CampoDoExercicio } from '../../theory/campo-harmonico';
import { voicingsDe } from '../../theory/voicings';
import { CADENCIAS, caberNaFaixa, cadenciaHarmonica } from '../../theory/cadencia-harmonica';
import type { ScaleId } from '../helpers';
import { LEGADO } from '../publicacao';
import type { CatalogItem, SettingValue } from '../types';

/**
 * Dó maior, pedido do Paulo como padrão deste exercício. Tonalidade é parâmetro de PRÁTICA, não
 * configuração do item (decisão 87) — por isso vem no `params` do atalho, e não nos `settings`.
 * Uma referência só, compartilhada: um objeto novo por preset quebraria o `useMemo` de `params`.
 */
const EM_DO_MAIOR = { key: { tonic: 0, mode: 'maior' } } as const;

/**
 * **A direção, lendo o que estiver guardado** — e migrando o eixo antigo sem quebrar rotina salva.
 *
 * Até 17/12 a direção vivia dentro de `resposta`, com quatro valores. `par` virou a direção `ambos`,
 * e `relacao` (o modo que ele tirou) cai em `nota`, que é a pergunta de sempre. Sem esta tradução,
 * uma rotina salva abriria no modo errado **em silêncio** — foi o que o laço do Relações ensinou.
 */
export function direcaoDe(s: Record<string, SettingValue>): 'nota' | 'acorde' | 'ambos' {
  if (s.direcao === 'acorde' || s.direcao === 'ambos' || s.direcao === 'nota') return s.direcao;
  return s.resposta === 'par' ? 'ambos' : 'nota';
}

export const ouvidoCelulas: CatalogItem = {
  id: 'ouvido-celulas',
  objetos: ['escalas', 'melodia'], tarefas: ['ouvir'],
  primaryModule: 'ouvido', skillTags: ['ear.scale_degrees'],
  contentTags: ['scale.major', 'scale.minor', 'scale.modes', 'scale.pentatonic'],
  kind: 'serie', requires: {}, validation: ['deterministic'], mobile: true,
  respeita: ['key', 'range'],
  publicacao: LEGADO,
  // Era pentatônico-only sem razão (decisão 54): a célula é um desenho de graus, e graus existem
  // em qualquer escala. Agora aceita todas, inclusive as duas melódicas.
  settings: ctx => [{ id: 'escala', label: ctx.t('settings.scale'), type: 'single', options: ALL_SCALES.map(k => ({ id: k, label: scaleName(ctx.t, k) })) },
    // 1 a 5 (09/11): com uma nota só é "que grau é este, sobre este acorde"; com cinco é a célula
    // de sempre. O Paulo viu que são o mesmo exercício variando o tamanho, e tinha razão.
    { id: 'tamanho', label: ctx.t('settings.cellSize'), type: 'single',
      options: ['1', '2', '3', '4', '5'].map(n => ({ id: n, label: n })) },
    // O acorde de contexto deixou de ser sempre a tônica. O padrão `['1']` reproduz exatamente o
    // comportamento de antes — rotina salva continua soando igual, sem migração.
    { id: 'graus', label: ctx.t('settings.contextChord'), type: 'multi', justify: true,
      options: ['1', '2', '3', '4', '5', '6', '7'].map(n => ({ id: n, label: n })) },
    { id: 'tetrade', label: ctx.t('settings.tetrad'), type: 'toggle' },
    /**
     * ⚠️ **O registro saiu em 17/12**: *"nesse exercício quero que não dê pra pôr no baixo, e sim só
     * no topo"*. A nota por baixo do acorde virou assunto do `baixo-de-ouvido`, que tem timbre de
     * baixo e pergunta pelo nome da nota.
     *
     * Com isso some também o atalho "melodia por baixo", e o nó do Caminho que apontava para ele.
     */
    // Pedido do Paulo (09/11): "ao inves de termos só 4 alternativas, a gente tenha que escolher
    // entre todas opções possiveis". Quatro alternativas dão pista — descartar duas já deixa
    // cinquenta por cento. Escolher entre todos os graus não dá pista nenhuma.
    /**
     * **A cadência como antessala** (decisão de 10/11: a cadência é o contexto padrão — `OR`, §5).
     *
     * Aqui ela é **acréscimo, não substituição**: o acorde deste item não é contexto, é o leito
     * contra o qual a melodia soa, e é dele que a pergunta fala ("que grau é esta nota sobre este
     * acorde"). A cadência vem antes, estabelece a tonalidade, e sai de cena.
     *
     * É onde ela mais rende: com `graus` sorteando acordes que não são a tônica, a pessoa ficava
     * sem referência nenhuma do centro — o próprio item já dizia isso no atalho "acorde sorteado"
     * (*"a tônica precisa ser reencontrada"*). Agora ela é dada antes, e reencontrá-la deixa de ser
     * adivinhação.
     *
     * **O padrão é `nenhum`, e isto é uma correção de rota.** A fila dizia "cadência como padrão",
     * citando a decisão de 10/11 — mas aquela decisão fala do CONTEXTO de itens que só tinham uma
     * tônica solta, e aqui o contexto harmônico já existe: é o acorde. Ligar a cadência por padrão
     * mudaria o som de um item `legado` que duas rotinas fixam, e os testes de "o que já existia não
     * mudou" reprovaram na primeira rodada — eles existem exatamente para isso.
     *
     * Então a cadência entra onde ela **rende**: no atalho `acorde-sorteado`, onde o acorde muda a
     * cada rodada e a tônica tinha de ser adivinhada.
     */
    { id: 'contexto', label: ctx.t('settings.patternContext'), type: 'single', options: [
      { id: 'ii-V-I', label: ctx.t('settings.contextIIVI') },
      { id: 'I-IV-V-I', label: ctx.t('settings.contextIIVVI') },
      { id: 'nenhum', label: ctx.t('settings.contextNone') },
    ] },
    /**
     * **Os quatro modos de resposta**, e os dois últimos entraram em 20/11 com o "modo quiz" que
     * ele desenhou para a relação melodia-harmonia.
     *
     * - `todos` e `alternativas`: que graus da escala soaram. A pergunta de sempre, e o acorde é
     *   dito no enunciado;
     * - `relacao`: **o que cada nota é SOBRE o acorde** (`♭7`, `5`, `♭3`…), que é o degrau do meio
     *   que ele pediu — *"pedir só a relação sem pedir o grau"*. O acorde continua sendo dito;
     * - `par`: **o grau do acorde E os graus das notas**, em dois passos. É o topo do exercício, nas
     *   palavras dele: *"o objetivo é que no final o usuário ouça qualquer combinação de grau +
     *   melodia e saiba o que está sendo tocado"*. Aqui o enunciado **não diz o acorde** — dizê-lo
     *   responderia metade da pergunta.
     */
    /**
     * **A direção é o eixo do exercício**, e até 17/12 ela estava escondida dentro de um campo
     * chamado "como responder", no meio dos outros. Ele escolheu a tela que a põe no alto (proposta
     * C, 17/12), e a direção `acorde` é a lacuna que a saída da melodia do `ouvido-campo` abriu.
     */
    { id: 'direcao', label: ctx.t('settings.cellsDirection'), type: 'single', destaque: true, options: [
      { id: 'nota', label: ctx.t('settings.cellsDirectionNote'), apoio: ctx.t('settings.cellsDirectionNoteHelp'), figura: 'nota-sobre-acorde' },
      { id: 'acorde', label: ctx.t('settings.cellsDirectionChord'), apoio: ctx.t('settings.cellsDirectionChordHelp'), figura: 'acorde-sob-nota' },
      { id: 'ambos', label: ctx.t('settings.cellsDirectionBoth'), apoio: ctx.t('settings.cellsDirectionBothHelp'), figura: 'nota-e-acorde' },
    ] },
    /** O acorde como uma mão de piano tocaria, ou empilhado da fundamental. Ver `voicingsDe`. */
    { id: 'voicing', label: ctx.t('settings.chordVoicing'), type: 'single', options: [
      { id: 'fechado', label: ctx.t('settings.voicingClose') },
      { id: 'piano', label: ctx.t('settings.voicingPiano') },
    ] },
    VER_O_QUE_SOOU(ctx),
    /** Como a nota se responde: escolhendo entre todos os graus, ou entre quatro. Só na direção `nota`. */
    { id: 'resposta', label: ctx.t('settings.answerMode'), type: 'single', quando: s => direcaoDe(s) === 'nota', options: [
      { id: 'todos', label: ctx.t('settings.answerAll') },
      { id: 'alternativas', label: ctx.t('settings.answerFour') },
    ] },
    /**
     * **O timbre** — compartilhado em `TIMBRE`, de `helpers` (19/11): o do perfil, um escolhido, ou
     * sorteado a cada pergunta. O sorteio é o que treina ouvir independente do timbre.
     */
    ...TIMBRE(ctx)],
  defaults: { escala: 'penta-maior', tamanho: '1', graus: ['1'], tetrade: false, direcao: 'nota', resposta: 'todos', voicing: 'fechado', verOQueSoou: true, contexto: 'nenhum', ...TIMBRE_DEFAULTS },
  /**
   * Os atalhos (09/11/2026). **O primeiro é a entrada do item** — quem abre sem nada salvo cai
   * nele, e o Paulo pediu que fosse o mais simples de todos: uma nota, escala maior, dó maior.
   *
   * Os quatro primeiros são dele, com os nomes dele. Os três últimos são proposta minha, e o que
   * cada um acrescenta de verdade:
   *
   * - **sobre o V** — ouvir graus contra a dominante é outra habilidade que ouvi-los contra a
   *   tônica: é onde a função tonal aperta, e onde a terça da escala vira sétima do acorde;
   * - **acorde sorteado** — o contexto muda a cada rodada, então a tônica precisa ser reencontrada
   *   toda vez. É a versão difícil e a mais parecida com música de verdade;
   * - **escala menor** — o campo menor é outro mundo, e uma nota é a porta de entrada dele.
   */
  presets: [
    /**
     * **De doze atalhos para cinco** (17/12). Ele: *"tem atalhos demais. Acho que não precisa de
     * tanto. Tá confuso. Pense em como diminuir isso"*.
     *
     * Doze existiam porque cada combinação virou um. Com a **direção** no alto da tela, quatro deles
     * viram um clique naquele seletor, e três eram só o tamanho da célula — que é um ajuste, não um
     * exercício. Os cinco que ficam são os que mudam a *habilidade*, não o parâmetro:
     *
     * - **uma nota sobre a tônica** — a entrada, e o mais simples que existe aqui;
     * - **sobre o V** — outra habilidade: é onde a função tonal aperta;
     * - **acorde sorteado** — a tônica precisa ser reencontrada a cada rodada;
     * - **campo menor** — outro mundo, e a porta de entrada dele;
     * - **quatro alternativas** — o modo fácil, para dia ruim.
     *
     * Saíram: três notas, cinco notas e pentatônica (viraram o ajuste de tamanho); a relação com o
     * acorde (ele tirou o modo); a melodia por baixo (foi para o exercício do baixo); e os dois do
     * par (viraram a direção "os dois"). A lista está em `docs/tarefas/NA-notas-sobre-o-acorde.md`.
     */
    { id: 'uma-nota', nome: 'presets.celulaUmaNota', settings: { escala: 'maior', tamanho: '1', graus: ['1'], tetrade: false, direcao: 'nota', resposta: 'todos' }, params: EM_DO_MAIOR },
    { id: 'sobre-o-v', nome: 'presets.celulaSobreOV', settings: { escala: 'maior', tamanho: '1', graus: ['5'], tetrade: false, direcao: 'nota', resposta: 'todos' }, params: EM_DO_MAIOR },
    { id: 'acorde-sorteado', nome: 'presets.celulaAcordeSorteado', settings: { escala: 'maior', tamanho: '1', graus: ['1', '2', '3', '4', '5', '6', '7'], tetrade: false, direcao: 'nota', resposta: 'todos', contexto: 'ii-V-I' }, params: EM_DO_MAIOR },
    { id: 'menor', nome: 'presets.celulaMenor', settings: { escala: 'menor', tamanho: '1', graus: ['1'], tetrade: false, direcao: 'nota', resposta: 'todos' }, params: EM_DO_MAIOR },
    { id: 'quatro-alternativas', nome: 'presets.celulaQuatro', settings: { escala: 'maior', tamanho: '1', graus: ['1'], tetrade: false, direcao: 'nota', resposta: 'alternativas' }, params: EM_DO_MAIOR },
  ],
  presentation: { gap: 0.55},
  /**
   * **O modo do par pede mais de um acorde possível** — e uma escala de sete notas, que é onde o
   * campo harmônico existe (numa pentatônica o acorde é a tríade de referência, sempre a mesma).
   *
   * Com um acorde só na lista, o primeiro passo teria um botão: a pessoa "acertaria" o acorde sem
   * ouvir nada, e o exercício seria o de sempre com um clique a mais. Recusar e explicar é a
   * decisão 13 — ligar os sete acordes por conta seria decidir no lugar de quem configurou.
   */
  problema(s, ctx) {
    if (direcaoDe(s) === 'nota') return null;
    const sete = scaleDegs((ALL_SCALES.includes(s.escala as ScaleId) ? s.escala : 'penta-maior') as ScaleId).length === 7;
    const quantos = arr(s.graus, ['1']).length;
    return sete && quantos > 1 ? null : ctx.t('player.parPedeMaisAcordes');
  },
  make(s, ctx) {
    const id = (ALL_SCALES.includes(s.escala as ScaleId) ? s.escala : 'penta-maior') as ScaleId;
    /**
     * ⚠️ **`top` fazia três trabalhos no mesmo número**, e isso é o que tornava perigoso tirar o
     * grau 8: ele era o teto da célula, o tamanho da paleta **e** o módulo que empilhava as terças
     * do acorde. Mexer num mudava os outros — inclusive o som, em silêncio.
     *
     * Agora são três coisas com três nomes. E a oitava saiu da escala (decisão dele em 17/12:
     * *"remova a opção de nota 8, deixe apenas 1"*): o grau 8 é a **mesma classe de nota que o 1**,
     * uma oitava acima — com os dois na paleta, ouvir a tônica e escolher entre `1` e `8` testava
     * registro, não grau. Medido antes: 11,3% das perguntas de uma nota, 31,9% no padrão do item.
     */
    const degs = scaleDegreeLabels(id).slice(0, -1);
    const semis = scaleDegs(id).map(([, semi]) => semi);
    const teto = semis.length - 1;
    const size = Number(s.tamanho ?? 3);
    const c = celulaDeGraus(teto, size);

    // BUG 2 (consertado): os distratores eram células sorteadas do zero e diferiam demais. A
    // visão pede o contrário — "distratores que diferem em apenas uma nota".
    //
    // BUG 3 (09/11, visto pelo Paulo): o teste de antes só proibia repetição **adjacente**, que é
    // tudo que a regra da célula garante — graus vizinhos distam 1 ou 2 posições, nunca 0.
    // Repetição NÃO adjacente passava — `1 3 1` é célula válida — e
    // aparecia nos distratores de forma independente da resposta certa. Com a certa sendo `1 3 5`
    // e um distrator `1 3 1`, descartar sem ouvir é trivial; e com a certa sendo `1 3 1` e nenhum
    // distrator repetindo, a resposta se entrega.
    //
    // A correção: todo distrator tem a **mesma assinatura de repetição** da resposta certa — quais
    // posições tocam o mesmo grau. `1 3 1` → `0,1,0`; `1 3 5` → `0,1,2`.
    const assinatura = (x: number[]) => {
      const ordem = new Map<string, number>();
      return x.map(i => degs[i]).map(g => ordem.get(g) ?? (ordem.set(g, ordem.size), ordem.size - 1)).join(',');
    };
    const daCerta = assinatura(c);

    // O pool são TODAS as células válidas deste tamanho, por busca em profundidade. Enumerar é o
    // certo aqui porque o espaço é minúsculo (no máximo 8 inícios × 4 passos ^ 4), e porque foi
    // sortear com tentativa e erro que produziu os casos inválidos do bug 1.
    //
    // Enumerar o conjunto inteiro, em vez de só "troque uma posição", é o que faz a assinatura
    // caber: com a certa sendo `1 3 1`, trocar uma posição quase sempre quebra a repetição, e nas
    // bordas da escala sobrava **um** candidato. A ordenação por distância preserva a intenção da
    // visão — os que diferem em uma nota vêm primeiro, e dois só quando não há três de um.
    const todas: number[][] = [];
    const andar = (atual: number[]) => {
      if (atual.length === size) { todas.push(atual); return; }
      for (const passo of [-2, -1, 1, 2]) {
        const v = atual[atual.length - 1] + passo;
        if (v >= 0 && v <= teto) andar([...atual, v]);
      }
    };
    for (let v = 0; v <= teto; v++) andar([v]);

    const key = (x: number[]) => x.map(i => degs[i]).join(' ');
    const distancia = (x: number[]) => x.reduce((n, v, k) => n + (v === c[k] ? 0 : 1), 0);
    const candidatas = todas.filter(x => key(x) !== key(c) && assinatura(x) === daCerta);
    const others = new Set<string>();
    for (let d = 1; d <= size && others.size < 3; d++) {
      for (const v of shuffle(candidatas.filter(x => distancia(x) === d))) {
        if (others.size >= 3) break;
        others.add(key(v));
      }
    }

    const tonic = tonicaNaRegiao(ctx, { lo: 57, hi: 64 });

    /**
     * ⚠️ **O acorde é do CAMPO da tonalidade, não da escala escolhida** — decisão dele em 17/12:
     * *"ao escolher uma outra escala, como lócrio, o acorde também está sendo gerado com base nessa
     * escala... acho contraintuitivo. O acorde deveria ser sempre do campo harmônico do contexto, e
     * a escala deveria servir só pra melodia"*.
     *
     * Antes, as terças eram empilhadas **dentro da escala escolhida**: em lócrio o grau I saía
     * diminuto, e numa pentatônica o campo nem existia (o item caía numa tríade de referência). A
     * escala agora governa só de que notas a melodia sai.
     *
     * Quem monta o campo é `materialDoCampo`, o mesmo do `ouvido-campo` — não há segunda cópia de
     * campo harmônico neste repositório, e não vai haver.
     */
    const campo: CampoDoExercicio = ctx.params.key?.mode === 'menor' ? 'menor' : 'maior';
    const doCampo = materialDoCampo(campo, s.tetrade === true, ctx.conv).filter(a => !a.emprestimo);
    const possiveis = arr(s.graus, ['1']).map(Number).filter(g => g >= 1 && g <= 7);
    const grauDoAcorde = possiveis.length ? pick(possiveis) : 1;
    const noCampo = doCampo.find(a => a.id === `g${grauDoAcorde}`) ?? doCampo[0];
    /**
     * **O voicing de piano é opcional, e quem o monta é `voicingsDe`** — o mesmo motor do
     * `ouvido-campo`, do backing e da cadência. Pedido dele em 17/12: *"não entendi bem se o acorde é
     * gerado com voicings de piano ou se é sempre igual. Seria bom ter isso nas configurações"*.
     *
     * Era sempre igual: terça empilhada, estado fundamental, sempre fechado. Com `piano`, o acorde
     * sai como uma mão de verdade tocaria — e aí vale ver as teclas, que é o resto do pedido.
     */
    const raizDoAcorde = notaGrafada(ctx, tonic + noCampo.semis[0]);
    const vozes = s.voicing === 'piano' ? voicingsDe(raizDoAcorde, noCampo.chord, {}) : [];
    const acordeNaEscala = vozes.length
      ? vozes[randInt(0, vozes.length - 1)].todas.map(midi)
      : noCampo.semis.map(x => tonic + x);

    // Quem se move é o acorde; a melodia só sobe quando descer o acorde o tiraria da região.
    // Os limites são os da região GLOBAL, não os da faixa estreita em que a tônica é sorteada: a
    // faixa estreita diz onde a tônica cai, a região diz o que a pessoa aguenta ouvir e tocar.
    // A melodia é sempre por CIMA desde 17/12: *"nesse exercício quero que não dê pra pôr no baixo,
    // e sim só no topo"*. Nota no baixo é o exercício do baixo, que existe e tem o timbre certo.
    const { acorde, melodia } = acomodarMelodiaEAcorde(
      acordeNaEscala, c.map(i => tonic + semis[i]), 'acima', regiao(ctx));

    /**
     * A cadência cabe na MESMA faixa do que vem depois: nada soa fora do que a pessoa aguenta, e é
     * `caberNaFaixa` que garante (a lição de 09/11, de a tela não mentir sobre o que soou).
     */
    const cadencia = CADENCIAS.find(x => x === s.contexto);
    const antessala: number[][] = cadencia
      ? [...caberNaFaixa(cadenciaHarmonica(cadencia, tonic, ctx.params.key?.mode === 'menor' ? 'menor-harmonica' : 'maior', s.tetrade === true), regiao(ctx).lo, regiao(ctx).hi), []]
      : [];

    /**
     * ⚠️ **O modo "o que a nota é sobre o acorde" saiu em 17/12**, e o motivo é conceitual, dele:
     * *"isso não faz sentido, vai contra a ideia do exercício. A ideia é pensar sempre nas notas da
     * melodia na sua relação com o campo harmônico/escala, não com o acorde especificamente. Por
     * exemplo, em dó maior, quando soa o fá maior (4º grau), o si não deveria ser ♭5, e sim 7 mesmo"*.
     *
     * O `ouvido-campo` já nomeava a nota contra a tonalidade; era este item que destoava.
     */
    const rotuloDoAcorde = degs[grauDoAcorde - 1];
    const direcao = direcaoDe(s);
    const noPar = direcao === 'ambos';
    const soOAcorde = direcao === 'acorde';
    /**
     * **No modo do par, o enunciado cala o acorde.** O `hint` de sempre diz "primeiro o acorde do
     * grau X" — e dizê-lo ali responderia metade da pergunta. Foi o primeiro erro que eu cometi
     * escrevendo este modo, e ele só aparece lendo a tela, não os testes.
     */
    const grausDoPasso = possiveis.map(g => plain(degs[g - 1]));
    const passos = noPar
      ? [{ label: ctx.t('quiz.stepChord'), options: grausDoPasso },
        ...melodia.map((_, n) => ({ label: ctx.t('quiz.partNote', { n: n + 1 }), options: degs.map(plain) }))]
      : undefined;
    const gabarito = noPar ? `${rotuloDoAcorde} ${key(c)}` : soOAcorde ? rotuloDoAcorde : key(c);

    /**
     * **O enunciado diz o que a direção NÃO pergunta** — e cala o resto.
     *
     * - respondendo a nota, ele diz o acorde ("primeiro o acorde do grau X");
     * - respondendo o acorde, ele diz a nota — é a direção que ele pediu em 17/12 (*"um modo no qual
     *   tu sabe qual acorde está soando e só tem que adivinhar a nota. E vice-versa"*), e que até
     *   então só existia no `ouvido-campo`, de onde ela saiu;
     * - respondendo os dois, ele cala: dizer qualquer um dos lados responderia metade.
     */
    const enunciado = noPar ? 'quiz.cellsPair' : soOAcorde ? 'quiz.cellsChord' : 'quiz.cells';
    const dica = noPar ? undefined
      : soOAcorde ? ctx.t('quiz.cellsNoteHint', { degrees: key(c) })
        : ctx.t('quiz.cellsHint', { degree: rotuloDoAcorde });

    return {
      prompt: ctx.t(enunciado),
      visual: { kind: 'ear', hint: dica },
      // Os modos entregam **o mesmo tipo de `expected`** — `{ kind: 'option', id: '1 3 5' }`. Por
      // isso trocar de modo não mexe em validação, histórico nem distrator: muda só a tela.
      surface: soOAcorde
        // Respondendo o acorde, as alternativas são os graus do campo que a configuração permite —
        // a mesma lista do primeiro passo do modo "os dois".
        ? { kind: 'choices', options: grausDoPasso, wide: true }
        : s.resposta === 'alternativas'
          ? { kind: 'choices', options: shuffle([key(c), ...others]).map(plain) }
          : passos
            ? { kind: 'sequence', comprimento: passos.length, options: [], passos }
            : { kind: 'sequence', comprimento: size, options: degs.map(plain) },
      expected: { kind: 'option', id: gabarito },
      sound: {
        // A cadência, o respiro (grupo vazio), e então o acorde com a melodia — nesta ordem.
        groups: [...antessala, acorde, ...melodia.map(n => [n])],
        /**
         * ⚠️ **A nota soa JUNTO com o acorde**, e não depois — pedido dele em 17/12: *"quero que a
         * nota e o acorde soem juntos, e não em sequência"*.
         *
         * `comAnterior` marca **só a primeira** nota da melodia: ela começa no mesmo instante do
         * acorde, e as seguintes (quando o tamanho é maior que um) correm em sequência por cima dele,
         * que é como melodia sobre harmonia se comporta.
         *
         * As duas garantias que ele pediu valem juntas, não uma ou outra:
         *
         * - **folga de registro** — `acomodarMelodiaEAcorde` põe a melodia acima e move o ACORDE
         *   quando não há oitava livre, em vez de espremer a nota;
         * - **timbre distinto** — a melodia sai em `limpo` e o acorde na voz da pergunta.
         *
         * 👤 O timbre da melodia é escolha minha, e é de ouvido: se `limpo` não separar bem do piano,
         * troque por `orgao` ou `pad` — é uma palavra.
         */
        comAnterior: [antessala.length + 1],
        vozPorGrupo: [...antessala.map(() => undefined), undefined, 'limpo' as const,
          ...melodia.slice(1).map(() => 'limpo' as const)],
        // Ouvir o acorde sozinho e cada nota sozinha (pedido do Paulo). Aqui separar AJUDA: a
        // pergunta é qual grau cada nota é, e isolá-la não entrega nada — o grau continua a
        // depender de ouvi-la contra o acorde. Em `ouvido-intervalo` seria o oposto.
        partes: [
          ...(antessala.length ? [{ id: 'contexto', label: ctx.t('quiz.partContext'), groups: antessala.filter(g => g.length) }] : []),
          { id: 'acorde', label: ctx.t('quiz.partChord'), groups: [acorde] },
          ...melodia.map((nota, n) => ({ id: `n${n}`, label: ctx.t('quiz.partNote', { n: n + 1 }), groups: [[nota]] })),
        ],
      },
      autoplay: true, reveal: gabarito, presentation: vozDaPergunta(s),
      /**
       * **O teclado do que soou** — o acorde E a nota, que é o que a pergunta junta. Pedido dele no
       * mesmo fôlego do voicing: *"seria bom mostrar as teclas tocadas como nos outros exercícios
       * (ter a opção de mostrar isso, no caso)"*. Daí ser `verOQueSoou`, o mesmo controle dos outros
       * três itens, e não uma chave nova.
       */
      ...(s.verOQueSoou !== false
        ? { revelacao: { kind: 'keyboard' as const, ...faixaDaRevelacao([...acorde, ...melodia]),
          notas: [...acorde, ...melodia].sort((a, b) => a - b) } }
        : {}),
    };
  },
};
