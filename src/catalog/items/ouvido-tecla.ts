import { ESCUTA_ACIMA, ESCUTA_DEFAULTS, FRETS, GRAUS_ESCOLHIDOS, TIMBRE, TIMBRE_DEFAULTS, TONALIDADE_LIVRE, TUNINGS, emBracoDeBaixo, alturaDoPc, arr, bracoDoPerfil, casaDaAltura, casasDaAltura, clave, faixaDaClave, faixaDoBraco, fretRange, grauDoPc, grausDaTonalidade, mod, nomeNaTonalidade, pcsDosGraus, pick, notaGrafada, quintasDaTonalidade, regiao, tonalidade, tonicaDeContexto, vozDaPergunta, vozDoBraco } from '../helpers';
import type { Ctx, Question } from '../helpers';
import { LEGADO } from '../publicacao';
import type { CatalogItem } from '../types';

/**
 * A faixa em que a nota soa **e** o teclado que a pessoa vê. Uma constante só, de propósito: eram
 * dois números diferentes em dois lugares, e foi exatamente isso que deu errado.
 *
 * Dó2 a Si5: o dó central (60) fica no meio, com duas oitavas abaixo e uma acima — que é o que o
 * Paulo pediu ao dizer "um dó central e teclas abaixo e acima dele".
 */
const FAIXA = { lo: 48, hi: 83 };

/** Dó maior **e só as notas dela** — a lista de graus depende do material, então o atalho o leva. */
const EM_DO_DIATONICO = { key: { tonic: 0, mode: 'maior' }, material: 'diatonico' } as const;

/** Responder no braço — o predicado num lugar só, porque agora três coisas dependem dele. */
const emBraco = (onde: string) => onde === 'baixo' || onde === 'violao';

/**
 * A janela de casas em vigor.
 *
 * ⚠️ **O padrão é o deste item, não o de `fretRange`** — que cai em 0–5 quando a chave falta. O
 * teste da oitava da referência pegou a diferença no mesmo dia em que a janela entrou: ele chama o
 * seletor com `{ onde }` e mais nada, e o braço do violão encolhia para cinco casas por causa de um
 * padrão que não é o declarado em `defaults`. Padrão em dois lugares é padrão que diverge.
 */
const janelaDeCasas = (s: { casas?: unknown }): [number, number] => fretRange({ casas: String(s.casas ?? '0-12') });

/**
 * A primeira casa em que a nota pode cair.
 *
 * ⚠️ **Não é a primeira casa DESENHADA**: numa janela que não começa no zero, a casa inicial aparece
 * no braço mas não recebe toque — é a convenção de `casaPermitida`, para janelas vizinhas não se
 * sobreporem, e o `Fretboard` monta os alvos pela mesma regra. Medido na tela em 26/11: pondo o
 * `+1` também aqui ele era aplicado duas vezes, e a janela 5–9 virava três casas tocáveis em vez de
 * quatro.
 */
const primeiraTocavel = (de: number) => (de === 0 ? 0 : de + 1);

/** A superfície padrão deste item: teclado para piano, o braço de quem toca para os outros. */
const ondePadrao = (ctx: Ctx) => (ctx.params.instrument === 'piano' ? 'teclado' : bracoDoPerfil(ctx));

/**
 * Uma altura da classe `pc` que **existe no braço** em vigor, casas 0–12, preferindo as que caem na
 * região pedida. Sem nenhuma na região, vale qualquer uma do braço: melhor sair da região que fazer
 * uma pergunta sem resposta possível — a mesma regra que `regiao` já segue.
 */
function alturaNoBraco(tuning: readonly number[], ctx: Ctx, pcs: readonly number[], de = 0, ate = 12): number {
  const nasCasas = (lo: number, hi: number) => tuning
    .flatMap(t => Array.from({ length: hi - lo + 1 }, (_, k) => t + lo + k))
    .filter(m => pcs.includes(mod(m, 12)));
  /**
   * ⚠️ **A classe de altura sai do que a janela tem**, e não o contrário — e isto foi medido na
   * tela em 26/11, no dia em que a janela entrou: num baixo entre as casas 6 e 9 **não existe um
   * sol** (ali as alturas são 34–37, 39–42, 44–47 e 49–52). Sorteando a classe primeiro, a pergunta
   * ia para fora da janela, onde não há onde clicar — e o `varre-superficies` pegou junto, pela
   * invariante que ele guarda desde sempre: toda altura esperada tem casa no braço desenhado.
   *
   * Sorteia-se a classe entre as que a janela oferece, e **depois** a altura: sortear altura direto
   * faria as classes com mais posições saírem mais vezes.
   *
   * O cinto do braço todo continua, para a janela que não oferecer classe nenhuma.
   */
  const todas = nasCasas(de, ate).length ? nasCasas(de, ate) : nasCasas(0, 12);
  const classe = pick([...new Set(todas.map(m => mod(m, 12)))]);
  const daClasse = todas.filter(m => mod(m, 12) === classe);
  const { lo, hi } = ctx.params.range;
  // A região é preferência; o braço é o que existe — a mesma ordem que a referência já segue.
  const naRegiao = daClasse.filter(m => m >= lo && m <= hi);
  return pick(naRegiao.length ? naRegiao : daClasse);
}

// `notaEscrita` morava aqui, com sustenido fixo — e era um defeito que sobreviveu à revisão do
// Paulo: a pauta deste item já desenhava a armadura certa, então em Ré menor saía um **Lá♯ sob uma
// armadura de Si♭**. O nome da nota ele viu e eu consertei em 13/11 (`nomeNaTonalidade`); a nota
// DESENHADA continuou errada, porque eram dois caminhos para a mesma coisa. Agora os dois passam por
// `notaGrafada`.

// `nomeNaTonalidade` nasceu aqui, em 13/11, quando o Paulo relatou *"na tonalidade diz Ré♭, no
// exercício diz Dó♯"*. Foi para `contexto-musical.ts` no mesmo dia, ao se descobrir que outros
// quatro itens tinham o mesmo defeito — dois deles sorteando a grafia com `Math.random()`.

/**
 * **As oitavas que a superfície escolhida alcança de verdade.**
 *
 * É a terceira versão desta conta, e as duas anteriores erraram por olhar o lugar errado — o Paulo
 * relatou as duas: a lista saía do instrumento do perfil (*"no braço do baixo, não tem mais a opção
 * do C2"*), e depois da união de todos os alcances (*"tem a opção C4 e C5... ao mudar entre elas,
 * continuar só no dó agudo do baixo"*).
 *
 * O que estava errado nas duas era o mesmo: **oferecer o que aquela tela não entrega**. Num braço de
 * baixo existem dois dós (dó2 na casa 8 da quarta corda, dó3 na casa 5 da segunda) e ponto — pedir
 * dó4 ali não tem resposta, e cair em dó3 em silêncio é pior que não oferecer.
 *
 * Cada superfície tem o seu alcance, e é físico ou de leitura:
 *
 * - **braço**: as casas 0 a 12 daquela afinação. Baixo: dó2 e dó3. Violão: dó3, dó4, dó5;
 * - **teclado**: o desenho cresce para caber na referência, então vale a faixa do item (dó2–dó5);
 * - **pauta**: o que a clave lê sem linhas suplementares demais;
 * - **letras e graus**: não há posição desenhada, e aí a região é o único limite.
 */
function oitavasDaSuperficie(ctx: Ctx, onde: string, de = 0, ate = 12): number[] {
  const pcTonica = mod(tonalidade(ctx)?.tonic ?? 0, 12);
  const resolvido = onde;
  const cabe = (m: number): boolean => {
    if (resolvido === 'baixo' || resolvido === 'violao') {
      const t = resolvido === 'baixo' ? TUNINGS.baixo : TUNINGS.violao;
      // **A janela de casas entra aqui também**: restringindo o braço às casas 0–5, as oitavas que a
      // referência pode ocupar mudam com ele — oferecer uma que a janela não desenha é o defeito de
      // 14/11 de novo ("um estado que a tela não sabe mostrar").
      return t.some(corda => m - corda >= de && m - corda <= ate);
    }
    if (resolvido === 'pauta') {
      const f = faixaDaClave(clave(ctx));
      return m >= f.lo && m <= f.hi;
    }
    if (resolvido === 'teclado') return m >= FAIXA.lo && m <= FAIXA.hi;
    // letras e graus: a referência soa mas não é desenhada; vale a região.
    return m >= ctx.params.range.lo && m <= ctx.params.range.hi;
  };
  const viaveis: number[] = [];
  for (let oitava = 0; oitava <= 8; oitava++) if (cabe((oitava + 1) * 12 + pcTonica)) viaveis.push(oitava);
  // Nenhuma cabe (região curtíssima com letras, por exemplo): a do meio da região, para o seletor
  // não ficar vazio e a pessoa não ficar sem escolha nenhuma.
  return viaveis.length ? viaveis : [Math.floor((ctx.params.range.lo + ctx.params.range.hi) / 24)];
}

/**
 * A lista **completa** de oitavas: a união do que cada superfície oferece.
 *
 * É a lista contra a qual os testes e os atalhos validam, e ela é definida **a partir** da conta por
 * superfície, não em paralelo. Duas contas em paralelo divergem — e divergiram: a pauta oferecia dó6
 * e a completa parava em dó5, o que o teste pegou na primeira rodada.
 */
function oitavasViaveis(ctx: Ctx): number[] {
  const todas = new Set<number>();
  for (const onde of ['baixo', 'violao', 'teclado', 'pauta', 'letras', 'graus']) {
    for (const o of oitavasDaSuperficie(ctx, onde)) todas.add(o);
  }
  return [...todas].sort((a, b) => a - b);
}

/**
 * A oitava desta classe de altura que **cabe na faixa** e fica mais perto da pedida.
 *
 * Subir e descer por oitavas em laço não serve: quando a faixa é mais estreita que uma oitava —
 * a intersecção entre o braço de um baixo e a região pode ser de oito semitons — há classes de
 * altura que simplesmente **não cabem**, e o laço sai pelo outro lado. Era o bug: pedindo lá4 numa
 * faixa de 48 a 55, ele devolvia 45, abaixo do piso.
 *
 * Enumerar e escolher resolve: das oitavas que cabem, a mais perto da pedida; se nenhuma cabe, a
 * mais perto da faixa — melhor a âncora sair um pouco da região que não existir.
 */
function naFaixa(m: number, faixa: { lo: number; hi: number }, preferida?: { lo: number; hi: number }): number {
  const pc = mod(m, 12);
  const candidatas: number[] = [];
  for (let x = pc; x <= 127; x += 12) candidatas.push(x);
  const perto = (lista: number[], alvo: number) => lista.reduce((a, b) => (Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a));
  const dentro = candidatas.filter(x => x >= faixa.lo && x <= faixa.hi);
  if (!dentro.length) return perto(candidatas, (faixa.lo + faixa.hi) / 2);
  /**
   * **A altura pedida vence, se ela cabe.**
   *
   * Isto era um bug, e o Paulo pegou: *"parece que a escolha da Oitava da referência nao esta
   * funcionando no baixo"*. Não estava — a preferência pela região passava na frente da escolha
   * dele. Num baixo, pedir a oitava 2 (dó2 = 36) dava dó3 (48), porque 48 está na região e 36 não.
   *
   * Escolha explícita não é desempate: é instrução. A `preferida` só decide entre as que cabem
   * quando a pedida não cabe.
   */
  if (dentro.includes(m)) return m;
  const melhores = preferida ? dentro.filter(x => x >= preferida.lo && x <= preferida.hi) : [];
  return perto(melhores.length ? melhores : dentro, m);
}

/**
 * A referência (fraca, rotulada, em **todas** as posições em que existe) e a nota a audiar (em
 * acento, numa posição).
 *
 * A referência em todas porque é mapa: a mesma altura vive em várias cordas, e ver isso é metade do
 * que se aprende no braço. A nota a audiar numa só porque ela é a pergunta — mostrar todas as
 * posições dela seria responder onde ela está antes de a pessoa audiar.
 */
function marcasNoBraco(tuning: readonly number[], referencia: number, alvo: number, nomeDaRef: string, de = 0, ate = 12) {
  const marcas: { s: number; f: number; color?: string; label?: string }[] = [];
  for (const pos of casasDaAltura(tuning, referencia, de, ate)) marcas.push({ ...pos, color: 'var(--accent-quiet)', label: nomeDaRef });
  const posAlvo = casaDaAltura(tuning, alvo, de, ate);
  if (posAlvo) marcas.push({ ...posAlvo, color: 'var(--mu)' });
  return marcas;
}

// `todasAsCasas` morava aqui e era a sétima cópia de `casasDaAltura`, só sem a janela de casas —
// que é justamente o que o item passou a ter em 26/11. Uma implementação de braço virtual é a
// decisão 17, e vale para as contas dele também.

// `casaDaAltura` morava aqui — esta era a versão CERTA das três que existiam (devolvia `null` quando
// o braço não alcança). Foi para `helpers.ts` em 13/11, e com ela as outras duas, que devolviam a
// casa 0 da corda mais grave e desenhavam a nota errada calada.

export const ouvidoTecla: CatalogItem = {
  id: 'ouvido-tecla',
  objetos: ['notas'], tarefas: ['ouvir', 'tocar'],
  primaryModule: 'ouvido', skillTags: ['ear.pitch_identification', 'keyboard.note_finding'],
  contentTags: ['pitch.naturals', 'pitch.accidentals'],
  kind: 'serie', requires: {}, validation: ['deterministic'], mobile: true,
  respeita: ['key', 'range', 'material'],
  publicacao: LEGADO,
  settings: ctx => [
    /**
     * **"Incluir teclas pretas" saiu em 13/11.** O Paulo perguntou duas vezes se ele não era
     * redundante — *"incluir teclas pretas não está redundante com cromático?"* e *"não quero que eu
     * precise selecionar 'incluir as teclas pretas' ao selecionar a tonalidade de ré maior para que
     * apareçam todos os graus"* — e era, por dois lados: tecla preta é **grau alterado**, e quem
     * escolhe graus já disse se os quer; e com "só a tonalidade" quem decide é a tonalidade, não um
     * interruptor por cima dela.
     *
     * Era o controle que obrigava a ligar um interruptor para o Fá♯ de Ré maior aparecer, e a ligar
     * outro para dó menor fazer efeito. Os dois incômodos morrem com ele.
     */
    GRAUS_ESCOLHIDOS(ctx),
    /**
     * **De onde vem a pergunta** — o eixo que o modelo de 12/11 pôs em toda linha de ouvido.
     *
     * `som`: a nota toca e você a acha. `escrito`: a nota aparece na superfície escolhida, só o
     * contexto toca, você a ouve por dentro e confere. É o "oposto" que o Paulo descreveu para cada
     * linha, e que até 12/11 morava nos itens de notação — ver `melodia-de-ouvido`, o molde.
     */
    { id: 'estimulo', label: ctx.t('settings.stimulus'), type: 'single', options: [
      { id: 'som', label: ctx.t('settings.hearIt') },
      { id: 'escrito', label: ctx.t('settings.readAndAudiate') },
    ] },
    /**
     * O rótulo diz **"a tônica"**, sem nomear nota.
     *
     * Ele dizia "Tocar Dó de referência antes" — parte do bug de 13/11, porque a referência não é
     * dó: é a tônica em vigor, sorteada quando a tonalidade é livre. E o rótulo não pode consultar
     * a tonalidade: `settings(ctx)` é chamado com contexto mínimo em vários lugares (testes e sondas
     * passam só o `t`), e ler `params` ali quebra tudo — aprendido na primeira rodada. Quem nomeia a
     * nota é o enunciado, que tem o contexto inteiro.
     */
    { id: 'referencia', type: 'toggle', label: ctx.t('settings.referenceTonic') },
    /**
     * **Em que oitava a referência soa** (Paulo, 13/11: *"poderia ter uma configuração pra escolher
     * se a nota inicial que vai tocar é sempre um dó3 (por exemplo) ou se vai ser sorteio entre os
     * dós disponíveis. Acho que o padrão deveria ser sempre a mesma nota"*).
     *
     * Padrão `fixa`, como ele pediu: a âncora no mesmo lugar toda rodada é o que a torna âncora. Com
     * `sorteada` ela pula de oitava, e aí reconhecer a nota exige ouvir a relação em vez de guardar
     * a altura absoluta da referência.
     */
    /**
     * **Qual oitava**, e não só "fixa ou sorteada" — o Paulo em 13/11: *"ainda não consigo escolher
     * qual dos dós vai ser o ponto de referencia. o padrão deve ser o dó4 nesse caso, e quero que
     * isso seja ajustável. atualmente, so consigo escolher se vai ser sempre a mesma, nao qual."*
     *
     * Estava certo: a versão anterior só oferecia o eixo (mesma/sorteada) e escolhia a oitava mais
     * grave da faixa — daí sair sempre Dó3. Agora a escolha é a oitava, pelo número que se lê na
     * tela (`4` é o dó central, MIDI 60), com `sorteada` como a opção de quem quer variar.
     *
     * **O padrão é a oitava 2** (dó2), escolhido por ele em 13/11. Faz sentido para quem toca baixo:
     * é a oitava que o instrumento tem de verdade. Onde a superfície não alcança — no teclado, com a
     * região padrão —, a referência sobe para a oitava mais próxima que cabe, e isso é visível.
     */
    { id: 'oitavaDaReferencia', label: ctx.t('settings.referenceOctave'), type: 'single',
      quando: s => s.referencia === true,
      // A lista completa, para os testes e os atalhos validarem contra ela...
      options: [
        ...oitavasViaveis(ctx).map(o => ({ id: String(o), label: String(o) })),
        { id: 'sorteada', label: ctx.t('settings.referenceAnyOctave') },
      ],
      // ...e o recorte que a TELA oferece: só as oitavas que a superfície escolhida alcança.
      opcoesDe: valores => [
        // A janela de casas entra no recorte: restrito às casas 0–5 de um baixo, só existe a oitava
        // mais grave, e oferecer a outra seria oferecer o que a tela não desenha.
        ...oitavasDaSuperficie(ctx, String(valores.onde ?? ondePadrao(ctx)), ...janelaDeCasas(valores)).map(o => ({ id: String(o), label: String(o) })),
        { id: 'sorteada', label: ctx.t('settings.referenceAnyOctave') },
      ] },
    /**
     * **Onde se responde** (`OR-ouvido-relativo.md`, §3.1: *"superfície de resposta (padrão: o
     * instrumento do perfil)"*). O estímulo é som, então não há superfície de estímulo e onde você
     * responde fica livre — é o princípio do §1, e aqui ele é posto para funcionar.
     *
     * ⚠️ **Letras e graus não dão a oitava**, e a oitava é a conferência deste item (decisão de
     * 10/11). O Paulo escolheu mantê-los mesmo assim em 12/11 — *"vale a pena ter letras e números
     * como resposta pra praticar, agrega valor"* —, com a condição de **ficar claro na tela** que
     * ali a oitava não conta. O enunciado muda nesses dois modos, e é só nisso que a conferência
     * relaxa para classe de altura; nos outros três ela segue exata.
     */
    { id: 'onde', label: ctx.t('settings.answerWhere'), type: 'single', options: [
      { id: 'teclado', label: ctx.t('settings.instrumentPiano') },
      // Dois braços, e não um "braço" genérico: o Paulo pediu em 13/11 — *"deveria ter a opção
      // braço da guitarra também"*. O baixo tem quatro cordas e o violão seis; a afinação muda o
      // que existe no braço, e o timbre vai junto.
      { id: 'baixo', label: ctx.t('settings.onBassNeck') },
      { id: 'violao', label: ctx.t('settings.onGuitarNeck') },
      { id: 'pauta', label: ctx.t('settings.onStaff') },
      { id: 'letras', label: ctx.t('settings.byLetters') },
      { id: 'graus', label: ctx.t('settings.byDegrees') },
    ] },
    /**
     * **O timbre** — o mesmo parâmetro compartilhado dos outros itens de ouvido (`TIMBRE`, em
     * `helpers`). Este item tinha ficado de fora da rodada de 19/11 sem motivo: o documento dele
     * pede timbre na linha de **nota** com as mesmas palavras que pede nas outras.
     *
     * No braço a superfície continua mandando (`preservar`): audiando num baixo, o som é de baixo —
     * foi queixa dele em 13/11, e um sorteio de timbre não pode desfazer isso.
     */
    ...TIMBRE(ctx),
    /**
     * **Que pedaço do braço** — pedido dele em 26/11, junto da queixa que o motivou: *"atualmente
     * está ruim de usar no celular, tem que dar um zoom pra conseguir clicar certo na nota"*.
     *
     * O controle é o `casas` compartilhado (`FRETS`), o mesmo de outros três itens de braço, e a
     * janela entra em tudo que depende dela: de onde a nota sai, o que o braço desenha, onde a
     * referência pode cair e quais oitavas o painel oferece. Fazer só o desenho encolher daria um
     * braço curto com perguntas de fora dele.
     *
     * O padrão fica no braço todo, como nos outros três: encolher por conta mudaria o exercício de
     * quem já o usa assim. Quem quer o pedaço escolhe.
     */
    { ...FRETS(ctx), quando: s => emBraco(String(s.onde ?? ondePadrao(ctx))) },
    ...ESCUTA_ACIMA(ctx, s => emBracoDeBaixo(ctx, s.onde ?? ondePadrao(ctx))),
  ],
  // `onde` fica FORA dos defaults estáticos: quem o resolve é `ondePadrao`, pelo perfil. Um valor
  // fixo aqui venceria o contexto em todo chamador que não seja o Player.
  defaults: { estimulo: 'som', referencia: true, grausEscolhidos: [], casas: '0-12', ...TIMBRE_DEFAULTS, ...ESCUTA_DEFAULTS },
  /**
   * **A oitava da referência também sai do contexto**, e sem isto o chip não aparecia marcado.
   *
   * Varrendo o app em 14/11 achei que este parâmetro não tinha valor inicial nenhum: o `make` caía
   * em dó4 por dentro, mas a tela não mostrava escolha — e no braço do baixo, onde só existem as
   * oitavas 2 e 3, dó4 não é nem uma opção oferecida. É a mesma doença do "auto": um estado que a
   * tela não sabe mostrar.
   *
   * O valor é a **mais grave que a superfície alcança** (decisão do Paulo em 14/11, cumprindo o
   * pedido literal de 13/11: *"faça com que o padrão seja a 2. C2 por exemplo"* no braço do baixo).
   * Assim a leitura é a mesma em qualquer instrumento — "a referência é a mais baixa disponível" —
   * e o chip marcado é sempre um dos que estão na tela.
   */
  defaultsDo: ctx => ({
    onde: ondePadrao(ctx),
    oitavaDaReferencia: String(Math.min(...oitavasDaSuperficie(ctx, ondePadrao(ctx)))),
  }),
  /**
   * Os dois atalhos são as duas habilidades distintas que este item pode treinar, e é a
   * **referência** que as separa — foi a saída para a dúvida do Paulo sobre ele ser redundante com
   * os intervalos:
   *
   * - com referência e dó maior, a pergunta é "que grau é", respondida no teclado;
   * - sem referência e sem tonalidade, é nomear a altura sem âncora nenhuma — e **nenhum outro
   *   item do catálogo treina isso**.
   */
  /**
   * **Os atalhos foram reescritos em 13/11**, e o Paulo pediu a conferência: *"confira se os atalhos
   * ainda fazem sentido. tenho a impressao que nao."* Não faziam — os três tinham sobrado da época
   * do interruptor de teclas pretas, e depois que ele saiu os três declaravam a MESMA coisa
   * (`referencia: true`), mudando só a tonalidade. Três atalhos para um exercício só.
   *
   * Os de agora cobrem os eixos que o item realmente tem: **onde se responde**, **quais graus**, e
   * **de onde vem a pergunta**. Nomeados pelo conteúdo, nunca por nível (decisão 100).
   */
  /**
   * ⚠️ **Nenhum atalho fixa a oitava da referência.** Ela é preferência de instrumento — quem toca
   * baixo quer dó2, quem toca piano quer dó4 —, e um atalho que a fixasse sobreporia o padrão do
   * item para quem clicasse nele. O Paulo relatou o sintoma: *"ele começa no 4, o que eu acho que é
   * incorreto"* — e começava, porque o atalho de entrada a declarava.
   */
  presets: [
    { id: 'tonica-e-quinta', nome: 'presets.teclaTonicaEQuinta',
      settings: { estimulo: 'som', referencia: true, onde: 'teclado', grausEscolhidos: ['0', '7'] }, params: EM_DO_DIATONICO },
    { id: 'graus-da-maior', nome: 'presets.teclaGrausDaMaior',
      settings: { estimulo: 'som', referencia: true, onde: 'teclado', grausEscolhidos: [] }, params: EM_DO_DIATONICO },
    { id: 'no-meu-instrumento', nome: 'presets.teclaNoMeuInstrumento',
      settings: { estimulo: 'som', referencia: true, grausEscolhidos: [] }, params: EM_DO_DIATONICO },
    { id: 'na-pauta', nome: 'presets.teclaNaPauta',
      settings: { estimulo: 'som', referencia: true, onde: 'pauta', grausEscolhidos: [] }, params: EM_DO_DIATONICO },
    { id: 'audiar-grau', nome: 'presets.teclaAudiarGrau',
      settings: { estimulo: 'escrito', referencia: true, onde: 'graus', grausEscolhidos: [] }, params: EM_DO_DIATONICO },
    { id: 'sem-ancora', nome: 'presets.teclaSemAncora',
      settings: { estimulo: 'som', referencia: false, onde: 'teclado', grausEscolhidos: [] }, params: TONALIDADE_LIVRE },
  ],
  presentation: { gap: 0.9 },
  /**
   * Seleção de graus que não sobra nenhuma nota: recusar e explicar (decisão 13) — `pick` de lista
   * vazia devolveria `undefined` e a pergunta sairia quebrada.
   */
  problema(s, ctx) {
    const possiveis = pcsDosGraus(ctx, arr(s.grausEscolhidos, []));
    if (!possiveis.length) return ctx.t('player.poucasNotas');
    /**
     * **Uma nota só não é pergunta** — e a janela de casas abriu esse caso em 26/11.
     *
     * Visto na tela, com "tônica e quinta" marcadas e as casas 5–9 de um baixo: ali só existe o
     * dó2, e o exercício perguntava a mesma nota para sempre. Não é impossível como o caso acima, é
     * **degenerado** — e a decisão 13 manda explicar em vez de entregar uma pergunta que não
     * pergunta. O texto já existia e diz a saída: marcar mais notas, ou abrir a região.
     */
    const onde = String(s.onde ?? ondePadrao(ctx));
    if (!emBraco(onde)) return null;
    const tuning = onde === 'baixo' ? TUNINGS.baixo : TUNINGS.violao;
    const [de, ate] = janelaDeCasas(s);
    const classes = new Set(tuning.flatMap(t => Array.from(
      { length: ate - primeiraTocavel(de) + 1 }, (_, k) => mod(t + primeiraTocavel(de) + k, 12),
    )).filter(pc => possiveis.includes(pc)));
    return classes.size > 1 ? null : ctx.t('player.poucasNotas');
  },
  make(s, ctx): Question {
    const permitidas = pcsDosGraus(ctx, arr(s.grausEscolhidos, []));
    // Ausente quer dizer "a do perfil" — `ondePadrao`, a mesma função que o `defaultsDo` usa.
    const onde = String(s.onde ?? ondePadrao(ctx));
    const noBraco = emBraco(onde);
    /**
     * **Letras e graus não carregam oitava**, então ali a conferência é por classe de altura — e o
     * enunciado DIZ isso, porque relaxar em silêncio faria o histórico afirmar o que não aconteceu.
     * Nos outros três modos a oitava continua sendo a resposta.
     */
    const semOitava = onde === 'letras' || onde === 'graus';
    /** A janela de casas: vale para o sorteio, para o desenho e para a referência. */
    const [de, ate] = janelaDeCasas(s);
    /** A afinação da superfície escolhida — não a do perfil, que pode ser outra. */
    const tuning = onde === 'baixo' ? TUNINGS.baixo : onde === 'violao' ? TUNINGS.violao : ctx.params.tuning;
    /**
     * **A nota só pode soar onde a resposta cabe.** É a lição que já estava escrita neste item para
     * o teclado — *"o teclado cobre a mesma faixa que pode soar"* — e que a superfície solta
     * reabriu: o som ia até Si5, e um violão nas casas 0–12 chega ao Mi4. Acima disso a pergunta
     * ficava sem resposta possível, que é o defeito de 09/11 de novo.
     *
     * Com letras ou graus não há faixa: a resposta é a classe de altura, e qualquer oitava serve.
     */
    /**
     * **O teclado desenhado é do tamanho da extensão** (Paulo, 13/11: *"se vai da nota Dó3 a Dó5,
     * acho que o teclado desenhado deveria ser desse tamanho também, pra aproveitar melhor o
     * espaço. E isso se aplica pra qualquer extensão"*).
     *
     * Então a faixa sai da REGIÃO, apertada pelo que a clave ou o teclado alcançam — e é a mesma
     * faixa que o desenho recebe, mais abaixo. Dois números que precisam concordar, num lugar só.
     */
    /**
     * Na pauta, a faixa é a que **a clave lê** — duas linhas suplementares para cada lado. Era
     * `48–79` cruzado com a região, e com a região padrão (48–72) saíam notas até cinco linhas
     * abaixo da clave de sol: o Paulo relatou, e diagnosticou a causa sozinho.
     */
    const faixa = onde === 'pauta' ? regiao(ctx, faixaDaClave(clave(ctx))) : regiao(ctx, FAIXA);
    /**
     * No braço, a nota sai do **conjunto de alturas que existem nele**, não de uma faixa.
     *
     * Faixa não serve: o braço de um baixo nas casas 0–12 alcança 28 a 55, e numa janela dessas
     * faltam classes de altura inteiras — `alturaDoPc` então caía no plano B e devolvia uma nota
     * fora do alcance (medido: soava 60 num baixo que chega a 55). Enumerar o que existe é a mesma
     * escolha que consertou os distratores de ritmo: onde o espaço é pequeno, enumere.
     */
    /** Uma nota que o material permite, onde a superfície escolhida a alcança. */
    const sortearAltura = () => (noBraco
      ? alturaNoBraco(tuning, ctx, permitidas, primeiraTocavel(de), ate)
      : alturaDoPc(ctx, pick(permitidas), faixa));
    let m = sortearAltura();
    /**
     * **A referência é a tônica em vigor**, não um dó cravado — e isto é a correção de um bug que a
     * pergunta do Paulo em 13/11 expôs.
     *
     * Medido antes de mexer: praticando em **Sol maior**, a referência tocava 60 (dó) e o enunciado
     * dizia "Dó". A âncora ignorava a tonalidade inteira, então "que nota é esta, depois do dó"
     * numa prática em Sol não situava nada — e com a decisão nova (centro sorteado em tonalidade
     * livre) o defeito ficaria mais visível ainda, porque o som sortearia e o texto seguiria dizendo
     * "Dó".
     *
     * `tonicaDeContexto` resolve as duas coisas: respeita a tonalidade, sorteia quando ela é livre,
     * e fica **abaixo** do que se vai ouvir, sem sair da região.
     */
    /**
     * A referência: a tônica em vigor, numa **oitava fixa** por padrão.
     *
     * `tonicaDeContexto` a põe abaixo do que se vai ouvir — útil quando a referência acompanha a
     * pergunta, mas é justamente o que fazia a âncora pular de oitava a cada rodada. Com `fixa` ela
     * vai para a oitava mais grave que caiba na faixa e **fica lá**.
     */
    const pcDaReferencia = mod(tonicaDeContexto(ctx, faixa.hi), 12);
    /**
     * A referência na **oitava escolhida**. O número da configuração é a oitava como se lê na tela
     * (dó central = 4), e a conta é a de MIDI: `(oitava + 1) * 12 + classe`.
     *
     * Se a oitava escolhida cair fora do que a superfície alcança, sobe ou desce de oitava até
     * caber — melhor a referência existir noutra oitava que não soar. É a mesma troca de
     * `caberNaFaixa`.
     */
    /**
     * A faixa em que a referência pode cair é a da **superfície**, não a do som.
     *
     * No braço isso muda tudo: um baixo nas casas 0–12 alcança 28 a 55, e a oitava padrão (dó4 = 60)
     * está fora. O Paulo desconfiou exatamente disso — *"talvez não esteja aparecendo a nota de
     * referencia por ela estar fora do alcance do braço do baixo"* — e estava certo: ela era
     * escolhida pela faixa do SOM, não pelo que o braço desenha, e aí `casaDaAltura` não achava casa
     * e a marca era omitida. Referência que não se vê não é referência.
     */
    /**
     * **No braço, o alcance dele manda; a região é preferência.**
     *
     * As duas restrições podem ser incompatíveis, e isto não é teórico: um baixo nas casas 0–12
     * alcança 28–55, a região padrão é 48–72, e a intersecção (48–55) tem oito semitons — não cabe
     * uma oitava inteira. Pedir a referência em lá♯ ali é impossível: 46 está abaixo da região, 58
     * está fora do braço.
     *
     * Escolhi o braço, porque é o que o Paulo pediu — *"tem que mostrar a nota de referência"* — e
     * porque referência que não se vê não é referência. A região diz o que se quer OUVIR; não pode
     * mandar no que se DESENHA. Entre as oitavas que o braço alcança, prefere-se a que também cai na
     * região.
     */
    /**
     * **A oitava escolhida manda, e a superfície se abre para caber nela.**
     *
     * Era aqui o defeito que o Paulo relatou duas vezes: *"eu mudo pra 2 e ele não muda"*. No
     * teclado a faixa desenhada é a região (48–72 por padrão), e dó2 (36) não está nela — então
     * escolher 1, 2 ou 3 dava **todos 48**, medido. A escolha dele era silenciosamente descartada
     * por um limite que não era dele.
     *
     * Agora a ordem se inverte: a referência sai da oitava pedida, e **o desenho cresce** para
     * incluí-la. É o que ele já havia pedido na rodada anterior — *"se vai da nota Dó3 a Dó5, o
     * teclado desenhado deveria ser desse tamanho"*.
     *
     * O braço é a exceção, e por ser físico: um violão não tem dó2: ali a referência cai na oitava
     * mais próxima que o braço alcança, e isso aparece na tela porque a marca está lá.
     */
    const faixaDaSuperficie = noBraco
      ? faixaDoBraco(tuning, de, ate)
      : { lo: Math.min(faixa.lo, 24), hi: Math.max(faixa.hi, 96) };
    const preferida = noBraco ? faixa : undefined;
    /**
     * ⚠️ **"Sorteada" não sorteava: ela perseguia a nota-alvo.** Relato dele em 17/12 — *"agora
     * sorteia oitavas aleatórias, agudas demais pro baixo até"*, quando o esperado era variar entre
     * as oitavas que o instrumento tem.
     *
     * Os dois ramos faziam coisas de **natureza diferente**: o fixo passava pela faixa da superfície
     * (`naFaixa`), e o sorteado chamava `tonicaDeContexto(ctx, alvo)` — que põe a tônica perto do que
     * vai soar. A referência não variava: ela **acompanhava o alvo**, e subia junto com ele. O
     * seletor da tela já recortava as oitavas viáveis (`opcoesDe`), e o gerador ignorava o recorte —
     * o par "a tela sabe, o gerador não" de sempre.
     *
     * Agora sortear é **escolher entre as mesmas oitavas que o seletor oferece**, e o resultado passa
     * pela mesma `naFaixa` do ramo fixo: um caminho só, com duas entradas.
     */
    const calcularReferencia = () => {
      const oitava = s.oitavaDaReferencia === 'sorteada'
        ? pick(oitavasDaSuperficie(ctx, onde, de, ate))
        : Number(s.oitavaDaReferencia ?? 4);
      return naFaixa((oitava + 1) * 12 + pcDaReferencia, faixaDaSuperficie, preferida);
    };
    let referencia = calcularReferencia();
    /**
     * **A nota nunca é a própria referência** — pedido dele em 26/11: *"faça com que ele nunca
     * repita a exata mesma nota que a referência"*.
     *
     * Ela acabou de soar e é dada de graça; perguntar "que nota é" sobre ela é perguntar o que o
     * enunciado já disse. A mesma nota **noutra oitava** continua valendo: ali a pergunta é a
     * oitava, que é a conferência deste item desde 10/11.
     *
     * ⚠️ Respondendo por **letras ou graus**, a conferência é por classe de altura — e aí a classe
     * repetida é a mesma pergunta de graça, mesmo uma oitava acima. Nesses dois modos o que não
     * pode repetir é a classe.
     *
     * Sortear de novo (em vez de empurrar a nota para o lado) é o que preserva o material escolhido:
     * empurrar daria uma nota que os graus marcados podem não permitir. Com a referência sorteada,
     * ela se recalcula junto, porque depende da nota.
     *
     * O laço é limitado: se o material permitir só aquela nota, a última palavra é do material e a
     * pergunta sai como saía. O caso tem aviso próprio em `problema` quando é no braço.
     */
    const repete = (alvo: number, ref: number) => (semOitava ? mod(alvo, 12) === mod(ref, 12) : alvo === ref);
    for (let tentativa = 0; tentativa < 24 && s.referencia === true && repete(m, referencia); tentativa++) {
      m = sortearAltura();
      referencia = calcularReferencia();
    }
    /**
     * **A grafia segue a tonalidade.** O Paulo em 13/11: *"na tonalidade, diz Réb, mas no exercicio
     * diz 'primeiro um Do#'"*. `pcNameUm(..., false)` escolhe sempre o sustenido; em Ré♭ maior a
     * nota se escreve Ré♭, e o motor de teoria já sabe disso — era só perguntar.
     */
    /**
     * O rótulo da referência **leva a oitava**: `Dó2`, não `Dó`.
     *
     * É o que torna honesta a troca de oitava que uma superfície estreita obriga. Pedindo dó2 num
     * braço de violão, que não o tem, a referência vira dó3 — e sem o número na marca a pessoa não
     * teria como saber que o app mudou o que ela pediu.
     */
    const nomeDaReferencia = `${nomeNaTonalidade(ctx, mod(referencia, 12))}${Math.floor(referencia / 12) - 1}`;
    // O contexto do audiar é a tônica da TONALIDADE (não o dó fixo da referência, que é outra coisa).

    /**
     * A referência também é **apoio visível** na superfície de resposta: ela soou, é dada, e a pessoa
     * precisa ver onde está (ver `Apoio`, em `types.ts`). Sem `referencia` não há o que mostrar.
     */
    // `inerte`: a referência não aceita toque. A garantia que permite isso é a de 26/11 — a nota
    // sorteada nunca repete a referência —, e sem ela recusar o toque esconderia uma resposta válida.
    const apoio = s.referencia ? { midis: [referencia], rotulos: { [referencia]: nomeDaReferencia }, inerte: true } : undefined;
    /** O desenho cobre a pergunta **e** a referência: ela é marca na tela, não só som. */
    const desenho = s.referencia
      ? { lo: Math.min(faixa.lo, referencia), hi: Math.max(faixa.hi, referencia) }
      : faixa;
    const superficie =
      /**
       * **O braço é o exercício**, e com ele vêm as duas coisas que o tornam usável no celular — a
       * queixa dele de 26/11, de ter que dar zoom para acertar a nota:
       *
       * - `alto`: o dobro de espaçamento entre cordas. Medido em 25/11 num celular deitado, cada
       *   corda tem 24 px de altura com o espaçamento normal — metade de um alvo de toque;
       * - `foco`: a moldura do app sai, e ela come mais de 300 px dos 375 que a tela deitada tem.
       *
       * Nenhuma das duas é nova: é o que o `acorde-no-instrumento` e o `escala-no-instrumento` já
       * declaram. Faltava aqui, e aqui o toque é a resposta inteira.
       */
      noBraco ? { kind: 'fretboard' as const, tuning, from: de, to: ate, apoio, alto: true, foco: true }
      // A armadura da tonalidade em vigor, como em `nota-na-pauta`: sem ela, praticar em Sol maior
      // pedia ligar o sustenido à mão (o Paulo relatou isso em 12/11 e de novo em 13/11).
      : onde === 'pauta' ? { kind: 'staff' as const, clef: clave(ctx), accidentals: true, fifths: quintasDaTonalidade(ctx) ?? undefined, apoio }
      : onde === 'letras' ? { kind: 'letters' as const, accidentals: true }
      : onde === 'graus' ? { kind: 'choices' as const, options: grausDaTonalidade(ctx, permitidas) }
      : { kind: 'keyboard' as const, ...desenho, apoio, foco: true };
    /**
     * **Audiar**: a nota está escrita (ou marcada), só o contexto toca, e o gabarito fica num botão.
     *
     * A superfície já era parâmetro, então ela serve de estímulo sem nada novo — e para UMA nota
     * todas as cinco servem, inclusive teclado e braço: ordem só é problema em melodia.
     */
    if (s.estimulo === 'escrito') {
      const nome = nomeNaTonalidade(ctx, mod(m, 12));
      const comOitava = `${nome}${Math.floor(m / 12) - 1}`;
      const grau = grauDoPc(ctx, mod(m, 12));
      const visual: Question['visual'] =
        /**
         * Na pauta, **o contexto aparece escrito também** (Paulo, 13/11: *"no audiar na pauta tambem
         * precisa mostrar qual é o contexto"*): duas colunas, a referência primeiro, a nota a audiar
         * depois. Ler a segunda sem ver a primeira é audiar sem saber de onde.
         */
        onde === 'pauta' ? { kind: 'staff', clef: clave(ctx), fifths: quintasDaTonalidade(ctx) ?? undefined, columns: [[notaGrafada(ctx, referencia)], [notaGrafada(ctx, m)]] }
        : onde === 'teclado' ? { kind: 'keyboard', ...desenho, marks: [referencia, m], marcasFracas: [referencia], rotulos: { [referencia]: nomeDaReferencia } }
        /**
         * **A referência aparece junto da nota**, no braço e no teclado (Paulo, 13/11: *"em audie no
         * braço, tem que mostrar a nota de referência. só a nota escrita não dá"*).
         *
         * Ela vem rotulada com o nome dela e numa cor fraca; a nota a audiar fica na cor de acento.
         * Ele desconfiou que a referência não aparecia por estar fora do alcance do braço — não era
         * isso (Dó3 cabe num baixo), era que ela nunca foi desenhada. Mas a desconfiança valia: por
         * isso `casaDaAltura` agora avisa quando não alcança, e aí a referência é omitida em vez de
         * ser desenhada na casa errada.
         */
        : noBraco ? { kind: 'fretboard', tuning, from: de, to: ate, marks: marcasNoBraco(tuning, referencia, m, nomeDaReferencia, de, ate) }
        : { kind: 'text', text: '' };
      /**
       * **O grau sozinho é ambíguo**, e o Paulo pegou isso em 13/11: *"apareceu audie o grau 6 e eu
       * audiei ele acima, mas a resposta era abaixo"*. O grau diz a classe de altura, não a oitava —
       * e o 6 existe acima e abaixo da referência.
       *
       * Então o enunciado diz a direção. Não é detalhe de texto: sem ela a pergunta tem duas
       * respostas e a autoavaliação fica sem sentido.
       */
      const acima = m >= referencia;
      const enunciado = onde === 'graus'
        ? ctx.t(acima ? 'quiz.audiateDegreeUp' : 'quiz.audiateDegreeDown', { degree: grau })
        : onde === 'letras' ? ctx.t('quiz.audiateNamed', { note: comOitava })
        : ctx.t('quiz.audiateNote');
      return {
        prompt: enunciado, visual,
        surface: { kind: 'autoavaliacao' }, expected: { kind: 'option', id: 'facil' },
        sound: {
          groups: [[referencia]],
          // O timbre segue a superfície aqui também: audiando no braço do baixo, o contexto e o
          // gabarito soam de baixo. Faltava, e o Paulo pegou: *"em audiar no braço, o som segue
          // sendo de piano"*.
          instrument: noBraco ? vozDoBraco(tuning) : undefined,
          partes: [
            { id: 'contexto', label: ctx.t('quiz.partContext'), groups: [[referencia]] },
            { id: 'resposta', label: ctx.t('quiz.partAnswer'), groups: [[m]] },
          ],
        },
        autoplay: false, reveal: `${comOitava}  ·  ${grau}`, presentation: vozDaPergunta(s, noBraco),
      };
    }

    const base = s.referencia ? ctx.t('quiz.earNoteRef', { note: nomeDaReferencia }) : ctx.t('quiz.earNote');
    return {
      // O aviso "(aqui a oitava não conta)" saiu em 13/11, a pedido dele: *"pode remover... fica
      // implícito"*. E fica: respondendo pelo nome ou pelo grau não há onde dizer a oitava.
      prompt: base, visual: { kind: 'ear' },
      // O teclado cobre **a mesma faixa que pode soar**. Era 60–71 enquanto o som sorteava em
      // 48–83: soava um ré3, não havia tecla de ré3, e o Paulo tinha de clicar uma oitava acima.
      // A resposta é por classe de altura, então clicar na oitava errada acertava — o errado era a
      // tela mentir sobre o que tinha soado.
      surface: superficie,
      /**
       * **A oitava exata**, não a classe de altura (decisão do Paulo, 10/11/2026: *"fazer com que o
       * exercício receba como resposta correta apenas a oitava específica da nota que foi tocada, e
       * não a mesma nota em outras oitavas como atualmente é"*).
       *
       * Era `pitchClass`, e isso é o que esconde o defeito que ele achou no teclado: clicar a nota
       * certa na oitava errada **acertava**, então nem o acerto denunciava que a tela mostrava uma
       * faixa e o som usava outra.
       *
       * De graça, a revelação melhora: o Player marca de verde toda tecla que valida como certa, e
       * com classe de altura ele pintava **as três oitavas**. Agora pinta uma.
       */
      expected: semOitava
        ? (onde === 'graus' ? { kind: 'option', id: grauDoPc(ctx, mod(m, 12)) } : { kind: 'pitchClass', pc: mod(m, 12) })
        : { kind: 'pitch', midi: m },
      /**
       * **O timbre segue a superfície.** O Paulo em 13/11: *"o som está como o som do piano. deveria
       * ser o som do baixo. som de piano é confuso demais e não chega nos graves"* — e estava certo
       * em dobro: as amostras de piano vão até Dó2 (MIDI 36), e um baixo chega a Mi1 (28). Abaixo do
       * fim da amostra o piano simplesmente não tinha o que tocar.
       */
      sound: { groups: s.referencia ? [[referencia], [m]] : [[m]], instrument: noBraco ? vozDoBraco(tuning) : undefined }, autoplay: true,
      // A oitava entra na revelação porque entrou na resposta: errar a oitava e não saber qual era
      // não ensina nada.
      reveal: semOitava
        ? (onde === 'graus' ? grauDoPc(ctx, mod(m, 12)) : nomeNaTonalidade(ctx, mod(m, 12)))
        : `${nomeNaTonalidade(ctx, mod(m, 12))}${Math.floor(m / 12) - 1}`,
      presentation: vozDaPergunta(s, noBraco),
    };
  },
};
