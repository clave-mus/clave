import {
  ESCUTA_ACIMA, ESCUTA_DEFAULTS, FRETS, GRAUS_ESCOLHIDOS, INST, alturaDeTeclado, bracoDoPerfil, alturaDoPc, arr, casaPermitida, fretRange, mod, nomeNaTonalidade,
  pcOptions, pcsDosGraus, pick, regiao, teclasPermitidas, tuningOf, vozDoBraco,
} from '../helpers';
import type { Question } from '../helpers';
import { nomeRaroDoPc } from '../enarmonia';
import { areaComUmaSo, maisPertoDe, posicoesDaClasse, type Pos } from '../../theory/onde-no-braco';
import { LEGADO } from '../publicacao';
import type { CatalogItem } from '../types';

/** A largura da área destacada, em casas. Três: é onde metade das notas do baixo tem posição única. */
const LARGURA_DA_AREA = 3;

/** As cordas marcadas no painel, pelo índice da afinação (a 1ª é a mais aguda). */
const cordasAtivas = (tuning: readonly number[], cordas?: string[]) => (cordas?.length
  ? [...new Set(cordas.map(x => tuning.length - Number(x)).filter(i => i >= 0 && i < tuning.length))]
  : tuning.map((_, i) => i));

/**
 * Nota no instrumento: **identificar** o que está marcado, ou **achar** o que foi pedido.
 *
 * ## O que este item absorveu (reorganização de 09/11/2026)
 *
 * As metades de teclado e braço de `que-nota-e-essa` e de `ache-a-nota`. O porquê do eixo novo está
 * em `nota-na-pauta.ts`; aqui vale registrar o que o Paulo disse que fechou a decisão:
 *
 * > "você não percebe que são a mesma coisa?"
 *
 * Ele estava certo. "Que nota é essa, marcada no braço" e "ache o Ré♯ no braço" são a mesma
 * pergunta virada, com a mesma validação (altura, não grafia) e a mesma unidade de extensão
 * (faixas de casa). O que as separava era só a direção.
 *
 * ## O instrumento é configuração, com o do perfil por padrão
 *
 * Decisão dele: *"nos de instrumento, o padrão vira o instrumento padrão do usuário. Mas ele sempre
 * pode mudar isso dentro do instrumento e salvar isso como um preset nas suas próprias rotinas."*
 *
 * É isso que impede este item de virar três ("nota no piano", "nota no violão", "nota no baixo") — e
 * é o que permite uma rotina pedir piano numa etapa e violão na seguinte.
 */
export const notaNoInstrumento: CatalogItem = {
  id: 'nota-no-instrumento',
  objetos: ['notas'], tarefas: ['nomear', 'tocar'],
  primaryModule: 'instrumento',
  skillTags: ['keyboard.note_naming', 'keyboard.note_finding', 'fretboard.note_naming', 'fretboard.note_finding'],
  contentTags: ['pitch.naturals', 'pitch.accidentals', 'instrument.keyboard', 'instrument.guitar', 'instrument.bass'],
  kind: 'serie', requires: {}, validation: ['deterministic'], mobile: true,
  respeita: ['key', 'range', 'material'],
  publicacao: LEGADO,
  settings: ctx => [
    /**
     * **"Incluir teclas pretas" saiu em 13/11**, aqui também, pela mesma razão do `ouvido-tecla`:
     * tecla preta é grau alterado, e quem escolhe graus já disse se os quer. O Paulo pediu que a
     * seleção fosse por grau e ligada ao material — *"analise quais outros exercicios estao com esse
     * mesmo problema e resolva"* —, e este era o outro.
     *
     * A seleção vale para o braço **e** para o teclado: restringir aos graus 1-3-5 é um exercício
     * legítimo nas duas superfícies, e antes só havia o interruptor, e só no piano.
     */
    GRAUS_ESCOLHIDOS(ctx),
    { id: 'direcao', label: ctx.t('settings.direction2'), type: 'single', options: [
      { id: 'identificar', label: ctx.t('settings.nameIt') },
      { id: 'achar', label: ctx.t('settings.findIt') },
      /**
       * **O `audiar` saiu daqui em 12/11** e foi para a linha de ouvido correspondente: audiar é
       * ouvido, e quem tem o gerador tem as duas direções (`OR-ouvido-relativo.md`, §2).
       */
    ] },
    // `auto` é o instrumento do perfil. Mudar aqui e salvar na rotina é o caminho que o Paulo pediu.
    // `INST` já traz "o meu (do perfil)", violão e baixo; aqui o piano entra junto, porque neste
    // item ele é um instrumento como os outros e não uma superfície à parte.
    { ...INST(ctx), options: [...(INST(ctx).options ?? []), { id: 'piano', label: ctx.t('settings.instrumentPiano') }] },
    { ...FRETS(ctx), quando: s => s.instrumento !== 'piano' },
    /**
     * **Quais cordas entram** (Paulo, 12/11; padrão: todas). Seis opções, porque o braço mais largo
     * do app tem seis cordas; num baixo as duas últimas não aparecem — a lista real sai da afinação
     * em vigor, no `make`, e marcar uma corda que não existe simplesmente não acha casa nenhuma.
     *
     * A numeração é a de quem toca: 1ª é a mais AGUDA, e as cordas de `tuning` vão da grave para a
     * aguda — a conversão é `tuning.length - n`, e há teste conferindo.
     */
    { id: 'cordas', label: ctx.t('settings.strings'), type: 'multi', justify: true, quando: s => s.instrumento !== 'piano',
      options: ['1', '2', '3', '4', '5', '6'].map(n => ({ id: n, label: n + 'ª' })) },
    /**
     * **Perguntar pela nota ou pela ALTURA EXATA** (Paulo, 12/11: *"quero que também tenha a opção
     * de pedir uma altura de nota específica — como E1 — aí tem menos respostas corretas. Que isso
     * seja um parâmetro, não o padrão"*).
     *
     * Com `altura`, a resposta certa é uma posição só (ou as poucas que dão aquela altura); com
     * `nota`, qualquer posição daquela classe serve. É a mesma distinção que `nota-na-pauta` faz
     * entre ler (sem oitava) e escrever (com oitava).
     */
    { id: 'pergunta', label: ctx.t('settings.whatToAsk'), type: 'single', quando: s => s.instrumento !== 'piano',
      options: [{ id: 'nota', label: ctx.t('settings.askNoteName') }, { id: 'altura', label: ctx.t('settings.askExactPitch') }] },
    /**
     * **Todas as posições daquela nota**, e não uma (pedido do Paulo em 10/11: *"clicar em todas
     * posicoes da nota no braço"*).
     *
     * Esperou dois dias por uma razão boa: precisava da superfície que ACUMULA respostas, e ela só
     * nasceu em 12/11 com o `Surface.quantas`. Construí-la antes teria sido motor órfão — o projeto
     * já teve dois.
     *
     * É outra habilidade que achar uma: achar uma é reconhecer a nota; achar todas é **ver o braço
     * como mapa**, saber que o mesmo Fá está na casa 1 da 6ª, na 6 da 5ª, na 11 da 4ª. Por isso é
     * parâmetro e não padrão: quem está aprendendo a nota não deve ser cobrado pelo mapa inteiro.
     *
     * Só na direção `achar`, e só no braço: no teclado uma classe de altura tem uma tecla por
     * oitava, e "todas" ali é outra pergunta (qual oitava), que a direção `altura` já faz.
     */
    { id: 'todasAsPosicoes', label: ctx.t('settings.allPositions'), type: 'toggle',
      quando: s => s.instrumento !== 'piano' && s.direcao === 'achar' && s.pergunta !== 'altura' },
    /**
     * **Nomes menos usuais** — pedido dele em 30/11: *"adicionar modo que pede outras notas
     * enarmonicamente possíveis em certas tonalidades - como Dó bemol. não ficar só nos nomes
     * 'padrão'"*.
     *
     * São quatro, e não uma lista inventada: **Dó♭, Fá♭, Si♯ e Mi♯** são as grafias que as
     * tonalidades de verdade produzem — Dó♭ está na armadura de Sol♭ maior, Si♯ na de Dó♯ maior.
     * Fora elas, o que sobra são acidentes dobrados, que pertencem a um acorde ou a uma escala, e
     * não a uma nota solta sendo procurada no braço.
     *
     * Só na direção **achar**: ali o nome é o enunciado, e procurar "Dó♭" é o exercício. Em
     * identificar, a resposta sai de uma lista de doze botões, e acrescentar grafias faria a mesma
     * tecla ter dois botões certos.
     *
     * Metade das vezes, quando a nota sorteada é uma das quatro: o nome usual tem de continuar
     * aparecendo, senão o exercício deixa de ser sobre o braço e vira sobre enarmonia.
     */
    { id: 'nomesRaros', label: ctx.t('settings.rareNames'), type: 'toggle', quando: s => s.direcao === 'achar' },
    /**
     * **Onde, e não só qual** — os três modos de lugar que ele pediu em 30/11.
     *
     * - `qualquer`: como sempre, vale qualquer posição daquela nota;
     * - `corda`: o enunciado diz a corda, e só ela responde. A corda muda a cada rodada; para fixar
     *   uma, basta deixar só ela marcada em "quais cordas" — o controle já existia;
     * - `perto`: uma posição fica destacada no braço e se pede a nota **mais perto dela**, com a
     *   distância contada em casas e cordas (decisão dele: é o que a mão sente, e medir em altura
     *   mediria outra coisa);
     * - `area`: um trecho do braço fica destacado, e dentro dele a nota existe **uma vez só**.
     *
     * ⚠️ Sobre `area`, uma correção do que eu disse a ele: a tabela que o fez decidir ("só serve no
     * baixo") era de janelas de **quatro** casas. A janela daqui é de **três**, e com ela o violão
     * também tem trechos de instância única — 25% deles, contra 50% do baixo. Medido com o braço
     * inteiro, nenhuma das doze notas fica sem área em nenhum dos dois.
     *
     * A recusa continua existindo para a configuração apertada: num violão entre as casas 5 e 9,
     * metade das notas não tem trecho nenhum (decisão 13).
     */
    { id: 'onde', label: ctx.t('settings.whereOnNeck'), type: 'single',
      quando: s => s.instrumento !== 'piano' && s.direcao === 'achar' && s.todasAsPosicoes !== true, options: [
        { id: 'qualquer', label: ctx.t('settings.whereAny') },
        { id: 'corda', label: ctx.t('settings.whereString') },
        { id: 'perto', label: ctx.t('settings.whereNear') },
        { id: 'area', label: ctx.t('settings.whereArea') },
      ] },
    { id: 'oitavas', label: ctx.t('settings.octaves'), type: 'single', quando: s => s.instrumento === 'piano',
      options: [{ id: '1', label: '1' }, { id: '2', label: '2' }] },
    /**
     * **Ouvir uma ou duas oitavas acima**, só com o braço do baixo escolhido — pedido dele em
     * 20/11. Soma em `transpor`, que é apresentação: a nota continua sendo a que é, e a resposta
     * continua sendo a casa onde ela mora de verdade.
     */
    ...ESCUTA_ACIMA(ctx, s => s.instrumento === 'baixo'),
  ],
  // Braço TODO por padrão (Paulo, 12/11): quem abre o item quer o instrumento que toca, inteiro —
  // casas 0–5 é um recorte de estudo, e recorte é escolha, não entrada.
  // O instrumento começa no do perfil — resolvido em `defaultsDo`, não por uma opção "auto".
  defaults: { direcao: 'identificar', casas: '0-12', cordas: ['1', '2', '3', '4', '5', '6'], pergunta: 'nota', todasAsPosicoes: false, nomesRaros: false, onde: 'qualquer', oitavas: '2', grausEscolhidos: [], ...ESCUTA_DEFAULTS },
  defaultsDo: ctx => ({ instrumento: ctx.params.instrument === 'piano' ? 'piano' : bracoDoPerfil(ctx) }),
  /**
   * **O anti-eco apertado** (decisão dele em 30/11): a nota não volta nas duas rodadas seguintes.
   * Medido, em 600 rodadas: sem isto saíam 8,5 notas distintas em cada 12; o pool aqui é de doze
   * notas, e repetir cedo é tédio, não treino.
   */
  antiEcoForte: true,
  /**
   * A área com instância única não existe num braço de seis cordas — medido. Recusar e explicar é a
   * decisão 13; sortear "o que sobrou" entregaria uma pergunta com duas respostas certas.
   */
  problema(s, ctx) {
    if (s.onde !== 'area' || s.instrumento === 'piano') return null;
    const tuning = tuningOf(s, ctx);
    const [de, ate] = fretRange(s);
    const classes = pcsDosGraus(ctx, arr(s.grausEscolhidos, []));
    return areaComUmaSo(tuning, LARGURA_DA_AREA, de, ate, classes, xs => xs[0])
      ? null : ctx.t('player.semAreaUnica');
  },
  make(s, ctx): Question {
    if (s.instrumento === 'piano') {
      const { lo, hi } = regiao(ctx, { lo: 48, hi: s.oitavas === '1' ? 59 : 71 });
      if (s.direcao === 'achar') {
        const p = pick(pcsDosGraus(ctx, arr(s.grausEscolhidos, [])));
        const soa = alturaDoPc(ctx, p, { lo, hi });
        const raro = s.nomesRaros === true ? nomeRaroDoPc(ctx, p) : null;
        return {
          prompt: ctx.t('quiz.tapNote', { note: raro ?? nomeNaTonalidade(ctx, p, Math.random() < 0.5) }),
          visual: { kind: 'text', text: '' },
          surface: { kind: 'keyboard', lo, hi, foco: true }, expected: { kind: 'pitchClass', pc: p },
          sound: { groups: [[soa]] },
          // Com o nome raro, a revelação mostra os dois: é a informação que o modo existe para dar.
          reveal: raro ? `${raro} = ${nomeNaTonalidade(ctx, p)}` : nomeNaTonalidade(ctx, p),
          ...(raro ? { aguardaDepois: true } : {}),
        };
      }
      const m = alturaDeTeclado(ctx, s, lo, hi);
      return {
        prompt: ctx.t('quiz.whatNote'), visual: { kind: 'keyboard', lo, hi, marks: [m] },
        surface: { kind: 'choices', options: teclasPermitidas(ctx, s) }, expected: { kind: 'pitchClass', pc: mod(m, 12) },
        sound: { groups: [[m]] }, reveal: nomeNaTonalidade(ctx, mod(m, 12)),
      };
    }

    const tuning = tuningOf(s, ctx);
    const [from, to] = fretRange(s);
    const cordas = Array.isArray(s.cordas) ? s.cordas : undefined;
    const { str, f, m } = casaPermitida(tuning, from, to, ctx, cordas, pcsDosGraus(ctx, arr(s.grausEscolhidos, [])));
    // Perguntando pela ALTURA exata, o gabarito é a altura (uma posição, ou as poucas que a dão);
    // perguntando pela nota, qualquer posição daquela classe de altura serve.
    const porAltura = s.pergunta === 'altura';
    const gabarito = porAltura ? { kind: 'pitch' as const, midi: m } : { kind: 'pitchClass' as const, pc: mod(m, 12) };
    const comOitava = (nome: string) => (porAltura ? `${nome}${Math.floor(m / 12) - 1}` : nome);
    if (s.direcao === 'achar') {
      // Uma grafia só, sorteada, e a mesma no enunciado e no gabarito — ver `pcNameUm`.
      const bemol = Math.random() < 0.5;
      const raro = s.nomesRaros === true ? nomeRaroDoPc(ctx, mod(m, 12)) : null;
      const nome = raro ?? nomeNaTonalidade(ctx, mod(m, 12), bemol);
      /**
       * **Todas as posições**: a resposta é o conjunto de casas daquela nota na faixa visível, e a
       * conferência é contorno **não ordenada** — a ordem em que a pessoa varre o braço não é
       * resposta nenhuma.
       *
       * As posições saem das cordas que a pessoa incluiu, não do braço todo: oferecer uma corda
       * desligada como resposta certa seria pedir o que a configuração dela excluiu.
       */
      if (s.todasAsPosicoes && !porAltura) {
        const cordasAtivas = cordas?.length
          ? [...new Set(cordas.map(x => tuning.length - Number(x)).filter(i => i >= 0 && i < tuning.length))]
          : tuning.map((_, i) => i);
        const inicio = from === 0 ? 0 : from + 1;
        const posicoes: number[] = [];
        for (const st of cordasAtivas) for (let casa = inicio; casa <= to; casa++) {
          if (mod(tuning[st] + casa, 12) === mod(m, 12)) posicoes.push(tuning[st] + casa);
        }
        return {
          prompt: ctx.t('quiz.tapAllPositions', { note: nome }), visual: { kind: 'text', text: '' },
          surface: { kind: 'fretboard', tuning, from, to, quantas: posicoes.length, alto: true, foco: true },
          expected: { kind: 'contorno', midis: posicoes, ordenada: false },
          sound: { groups: [[m]], instrument: vozDoBraco(tuning) },
          reveal: ctx.t('quiz.howManyPositions', { note: nome, n: String(posicoes.length) }),
        };
      }
      /**
       * **Os modos de lugar** (30/11). Nos três, o gabarito deixa de ser a altura e passa a ser a
       * POSIÇÃO: `pitch` aceitaria a mesma nota noutra corda, que é o que se está pedindo para não
       * fazer. Ver `Expected.posicao`.
       */
      const ondePede = String(s.onde ?? 'qualquer');
      if (ondePede !== 'qualquer' && !porAltura) {
        const classes = pcsDosGraus(ctx, arr(s.grausEscolhidos, []));
        const inicio = from === 0 ? 0 : from + 1;

        if (ondePede === 'area') {
          /**
           * A área: um trecho destacado em que a nota existe **uma vez só**. `foco` escurece o que
           * está fora sem recortar o braço — a pessoa continua vendo onde a área fica.
           */
          const area = areaComUmaSo(tuning, LARGURA_DA_AREA, inicio, to, classes, pick);
          if (area) {
            const nomeDaArea = nomeNaTonalidade(ctx, area.pc, bemol);
            return {
              prompt: ctx.t('quiz.tapNoteInArea', { note: nomeDaArea, de: area.janela[0], ate: area.janela[1] }),
              visual: { kind: 'text', text: '' },
              surface: { kind: 'fretboard', tuning, from, to, alto: true, foco: true, area: area.janela },
              expected: { kind: 'posicao', posicoes: [area.posicao] },
              sound: { groups: [[tuning[area.posicao.corda] + area.posicao.casa]], instrument: vozDoBraco(tuning) },
              reveal: ctx.t('quiz.atFret', { note: nomeDaArea, fret: area.posicao.casa }),
            };
          }
        }

        if (ondePede === 'perto') {
          /**
           * **A nota mais perto da posição destacada**, com a distância em casas e cordas (decisão
           * dele). O empate entra inteiro no gabarito: duas posições à mesma distância são as duas
           * certas, e recusar uma delas seria inventar um critério de desempate que ninguém pediu.
           */
          const ref: Pos = { corda: str, casa: f };
          const alvo = pick(classes.filter(pc => pc !== mod(tuning[str] + f, 12)).length
            ? classes.filter(pc => pc !== mod(tuning[str] + f, 12)) : classes);
          const alvos = posicoesDaClasse(tuning, alvo, inicio, to, cordasAtivas(tuning, cordas));
          const perto = maisPertoDe(alvos, ref);
          if (perto.length) {
            const nomeAlvo = nomeNaTonalidade(ctx, alvo, bemol);
            return {
              prompt: ctx.t('quiz.tapNoteNearest', { note: nomeAlvo }),
              visual: { kind: 'text', text: '' },
              surface: { kind: 'fretboard', tuning, from, to, alto: true, foco: true,
                apoio: { midis: [tuning[str] + f], rotulos: {} } },
              expected: { kind: 'posicao', posicoes: perto },
              sound: { groups: [[tuning[perto[0].corda] + perto[0].casa]], instrument: vozDoBraco(tuning) },
              reveal: ctx.t('quiz.atFret', { note: nomeAlvo, fret: perto[0].casa }),
            };
          }
        }

        // `corda`: o enunciado diz em qual, e só ela responde. A corda é a da posição sorteada, que
        // já saiu das cordas marcadas no painel.
        const naCorda = posicoesDaClasse(tuning, mod(m, 12), inicio, to, [str]);
        if (naCorda.length) {
          return {
            prompt: ctx.t('quiz.tapNoteOnString', { note: nome, corda: String(tuning.length - str) }),
            visual: { kind: 'text', text: '' },
            surface: { kind: 'fretboard', tuning, from, to, alto: true, foco: true },
            expected: { kind: 'posicao', posicoes: naCorda },
            sound: { groups: [[m]], instrument: vozDoBraco(tuning) },
            reveal: ctx.t('quiz.atFret', { note: nome, fret: naCorda[0].casa }),
          };
        }
      }

      return {
        prompt: ctx.t('quiz.tapNoteOnNeck', { note: comOitava(nome) }), visual: { kind: 'text', text: '' },
        surface: { kind: 'fretboard', tuning, from, to, alto: true, foco: true }, expected: gabarito,
        sound: { groups: [[m]], instrument: vozDoBraco(tuning) },
        reveal: raro
          ? `${ctx.t('quiz.atFret', { note: comOitava(nome), fret: f })} = ${nomeNaTonalidade(ctx, mod(m, 12))}`
          : ctx.t('quiz.atFret', { note: comOitava(nome), fret: f }),
        /**
         * **Com nome raro, a pergunta espera** — senão o avanço automático de 850 ms leva embora a
         * equivalência (`Dó♭ = Si`) antes de ela ser lida, e ela é o conteúdo do modo. Sem nome
         * raro nada muda: acertar segue avançando sozinho.
         */
        ...(raro ? { aguardaDepois: true } : {}),
      };
    }
    return {
      prompt: ctx.t('quiz.whatNote'), visual: { kind: 'fretboard', tuning, from, to, marks: [{ s: str, f }] },
      surface: { kind: 'choices', options: pcOptions(ctx.naming) }, expected: { kind: 'pitchClass', pc: mod(m, 12) },
      sound: { groups: [[m]], instrument: vozDoBraco(tuning) }, reveal: nomeNaTonalidade(ctx, mod(m, 12)),
    };
  },
};
