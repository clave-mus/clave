// Jogador de exercício: mostra a pergunta, toca o som, confere a resposta e guarda o progresso.
// Só conhece o modelo da C1 (superfície, esperado, conteúdo sonoro). A conferência é de
// validate.ts e o som, de presentation.ts.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { atTime, now, pararTudo } from '../audio/engine';
import { playContent, resolvePresentation, type Presentation } from '../audio/presentation';
import { sugerirDigitacao, type PosicaoDaDigitacao } from '../theory/digitacao-de-escala';
import { useContent } from '../data/localized';
import { getState, recordAnswer, saveSettings, useStore } from '../state/store';
import { sortearSemEco } from './sorteio';
import { useRegistroDePratica } from '../state/useRegistro';
import { buildAttempt, buildFeedback, CONFIDENCE_SERIES, newId, shouldAskConfidence, type AttemptFeedback } from '../state/attempts';
import { saveAttempt, saveFeedback } from '../state/attemptLog';
import { fromMidi, fromStep, keyAccidentals, midi, mod, noteName, type Naming, type Note } from '../theory/core';
import RhythmScore from '../components/music/RhythmScore';
import Fretboard from '../components/music/Fretboard';
import { useFocoDeTela, useTela } from '../components/useTela';
import Keyboard from '../components/music/Keyboard';
import RhythmLine from '../components/music/RhythmLine';
import Staff from '../components/music/Staff';
import { Btn, Chip, PlayIcon, Tag } from '../components/ui';
import { globalPresentation, useParamsDoItem, type ParametrosDePratica } from './params';
import { atalhoEmVigor, chavesDisputadas, settingsDoAtalho } from './atalhos';
import { optionResponse, validate } from './validate';
import type { Ctx, ParteDoSom, SeriesItem, Question, Response, Revelacao, SettingValue, Surface, Setting, SettingOption } from './types';
import SalvarNaRotina from '../components/SalvarNaRotina';
import Trilho from '../components/Trilho';
import { noDoAtalho, type NoAchatado } from './caminho';
import { paramsRegistraveis } from './registro';
import PracticePanel from '../components/PracticePanel';
import { itemText, useLocale, useNaming, useT } from '../i18n';

type Phase = 'ask' | 'right' | 'wrong';
type Submit = (r: Response, pickedId: string) => void;

interface Props {
  def: SeriesItem;
  /** Em sessão guiada: quantas perguntas até terminar. */
  target?: number;
  onDone?: (r: { correct: number; total: number; seconds: number }) => void;
  initialSettings?: Record<string, SettingValue> | null;
  /** Tonalidade, região e material da etapa, quando o item foi aberto a partir de uma. */
  initialParams?: ParametrosDePratica | null;
  /** Sessão de prática a que as tentativas pertencem (a sessão guiada passa a dela). */
  sessionId?: string;
  /**
   * **O nó do Caminho por onde a pessoa entrou** (decisão 111), quando ela veio da vista do Caminho.
   *
   * Serve a duas coisas: aplicar aquele atalho ao abrir, e dar ao trilho um ponto de partida mesmo
   * que a pessoa já tivesse outra configuração salva neste item.
   */
  noDoCaminho?: { caminhoId: string; presetId: string } | null;
}

export default function Player({ def, target, onDone, initialSettings, initialParams, sessionId, noDoCaminho }: Props) {
  const naming = useNaming();
  const soundOn = useStore(s => s.sound);
  const t = useT();
  const { moduleById } = useContent();
  /**
   * **O primeiro preset é a entrada do item** (pedido do Paulo, 09/11): quem abre sem nada salvo
   * cai no atalho mais simples, settings e tonalidade.
   *
   * Não vale quando o item foi aberto por uma rotina ou por um link compartilhado — ali a
   * configuração já veio decidida, e sobrepor a entrada apagaria a escolha de quem montou.
   */
  const entrada = initialSettings || initialParams ? undefined : def.presets?.[0];
  // O perfil por baixo, e por cima o que a pessoa escolheu NESTE exercício (decisão 87).
  const { params, pratica, mudar, limpar } = useParamsDoItem(def.id, initialParams, entrada?.params);
  // Dentro de uma rotina em execução, "salvar numa rotina" é ruído: a pessoa já está numa.
  const emRotina = !!target;
  const saved = useStore(s => s.settings[def.id]);
  // Aberto a partir de uma etapa de rotina, o item começa com a configuração DA ETAPA — não com a
  // que a pessoa deixou salva no item. E mexer nas configurações precisa continuar funcionando:
  // enquanto houver `local`, é nele que a mudança cai, e a configuração guardada do item não é
  // tocada. (A primeira versão do link compartilhado deixava `initialSettings` mandar em tudo, e o
  // painel de configurações virava decoração: gravava num lugar que ninguém lia.)
  const [local, setLocal] = useState<Record<string, SettingValue> | null>(initialSettings ?? null);
  const guardarSettings = useCallback((v: Record<string, SettingValue>) => (local ? setLocal(v) : saveSettings(def.id, v)), [local, def.id]);
  const locale = useLocale();
  const ctx: Ctx = useMemo(() => ({ naming, conv: locale, t, params }), [naming, locale, t, params]);
  /**
   * As configurações em vigor, nesta ordem: o que o item declara, o que o **contexto** resolve
   * (`defaultsDo` — o instrumento do perfil), o que a etapa pediu, e o que a pessoa escolheu.
   *
   * `settings` desceu para cá em 14/11 só porque passou a depender de `ctx`.
   */
  const settings = useMemo(() => ({ ...def.defaults, ...(def.defaultsDo?.(ctx) ?? {}), ...(entrada?.settings ?? {}), ...(local ?? saved ?? {}) }), [def, ctx, saved, local, entrada]);
  /**
   * **Um atalho muda o que os atalhos deste item discordam entre si — e mais nada** (pedido do
   * Paulo em 16/11: *"ao clicar no atalho de tétrades, isso só mude os graus — e não os outros
   * parâmetros, como tonalidade, som do celular, etc"*).
   *
   * A primeira versão zerava tudo e aplicava o atalho por cima. O efeito no `mapa-do-braco` era o
   * que ele relatou: clicar em "tétrades" devolvia o som do alto-falante, a abertura, a região e a
   * tonalidade ao padrão. Essas escolhas são **da pessoa**, não da variante do exercício.
   *
   * E não bastava preservar o que o atalho não menciona: a configuração que **só um** atalho
   * menciona tem de voltar ao padrão nos outros — senão "extensões" ficaria ligada depois de
   * clicar no atalho simples, que é o defeito oposto. Daí a conta ser por **discordância**, com
   * cada atalho resolvido contra os padrões: o que todos os atalhos dizem igual não é assunto
   * deles, e fica como está.
   *
   * O mesmo vale para a tonalidade (`params`): os quatro atalhos do mapa pediam dó maior, então
   * clicar num deles não mexe na tonalidade — mas **abrir** o item ainda cai em dó maior, porque
   * ali o primeiro atalho é a entrada e não há escolha da pessoa para preservar.
   */
  const aplicarPreset = useCallback((p: NonNullable<SeriesItem['presets']>[number]) => {
    const base = { ...def.defaults, ...(def.defaultsDo?.(ctx) ?? {}) };
    guardarSettings(settingsDoAtalho(def, p, settings, base));
    if (p.params && chavesDisputadas(def).params) mudar(p.params);
  }, [def, ctx, settings, guardarSettings, mudar]);
  /**
   * **Chegando pela vista do Caminho, o nó manda** — uma vez, ao abrir.
   *
   * Aplica o atalho daquele nó em vez de respeitar o que estava salvo no item: a pessoa tocou num
   * passo específico, e abrir noutra configuração seria ignorar o toque. Reusa `aplicarPreset`, então
   * vale a regra de 16/11: muda o que os atalhos disputam, preserva timbre, região e o resto.
   */
  const noAplicado = useRef<string | null>(null);
  useEffect(() => {
    if (!noDoCaminho) return;
    const chave = `${def.id}/${noDoCaminho.presetId}`;
    if (noAplicado.current === chave) return;
    const p = def.presets?.find(x => x.id === noDoCaminho.presetId);
    if (!p) return;
    noAplicado.current = chave;
    aplicarPreset(p);
  }, [noDoCaminho, def, aplicarPreset]);

  /**
   * **Em que nó do Caminho a pessoa está — deduzido, não recebido.**
   *
   * A conta é "que atalho está em vigor agora?", a mesma que acende o chip no painel, seguida de "este
   * atalho é nó de algum Caminho?". Deduzir em vez de confiar no que veio na navegação faz o trilho
   * funcionar por qualquer porta: link salvo, chip do painel, ou volta do histórico.
   *
   * E é o que implementa "sair do trilho": mexeu nas configurações, nenhum atalho vale, `noAtual` fica
   * nulo — o trilho então mostra o **último** nó que valeu, avisando que você saiu dele. A sessão não
   * conta para nó nenhum nesse estado, porque a marca é derivada da mesma função.
   */
  const noAtual = useMemo(() => {
    const base = { ...def.defaults, ...(def.defaultsDo?.(ctx) ?? {}) };
    const ativo = def.presets?.find(p => atalhoEmVigor(def, p, settings, base, ctx.params));
    return ativo ? noDoAtalho(def.id, ativo.id) : null;
  }, [def, ctx, settings]);
  const ultimoNo = useRef<NoAchatado | null>(null);
  if (noAtual) ultimoNo.current = noAtual;
  const noDoTrilho = noAtual ?? ultimoNo.current;

  /**
   * Só o que muda a PERGUNTA. Mexer em "arpejar" ou na duração não sorteia um acorde novo — antes
   * sorteava, e a pessoa perdia o que estava tentando identificar.
   */
  const chaveDaPergunta = useMemo(() => {
    const soSom = new Set(def.settings(ctx).filter(s => s.soPresentation).map(s => s.id));
    return JSON.stringify(Object.entries(settings).filter(([k]) => !soSom.has(k)).sort());
  }, [def, ctx, settings]);
  // `settings` é lido pela ref, para a pergunta não ser refeita quando só a apresentação muda
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  // `sortearSemEco` é o anti-repetição genérico (OR §3.1): o item gera uniforme, e perguntas cuja
  // RESPOSTA saiu há pouco são regeradas — nunca a mesma duas vezes seguidas, sem o item saber.
  const make = useCallback(() => sortearSemEco(def.id, () => def.make(settingsRef.current, ctx), Math.random, def.assinatura, def.antiEcoForte === true), [def, ctx, chaveDaPergunta]); // eslint-disable-line react-hooks/exhaustive-deps
  // Por que estas configurações não geram pergunta (decisão 13). Havendo motivo, `make` NUNCA é
  // chamado: o certo é recusar e explicar, não sortear uma pergunta impossível de responder.
  const problema = useMemo(() => def.problema?.(settings, ctx) ?? null, [def, settings, ctx]);
  // o que as configurações da pessoa mudam no som (ex.: arpejar, duração do acorde)
  const settingsPresentation = useMemo(() => def.settings(ctx).filter(s => s.quando?.(settings) ?? true).reduce<Partial<Presentation>>(
    (acc, s) => (s.present && settings[s.id] !== undefined ? { ...acc, ...s.present(settings[s.id]) } : acc), {}), [def, ctx, settings]);

  const [q, setQ] = useState<Question | null>(() => (def.problema?.(settings, ctx) ? null : make()));
  /**
   * A pergunta é respondida (ou mostrada) num BRAÇO? É o que diz se a região em MIDI se aplica —
   * ver o comentário em `PracticePanel`. Sai da pergunta em vigor, não de uma lista de itens: assim
   * vale para qualquer item que algum dia responda no braço, sem ninguém manter tabela.
   */
  const respondeNoBraco = q?.surface.kind === 'fretboard' || q?.visual.kind === 'fretboard';
  const [phase, setPhase] = useState<Phase>('ask');
  const [picked, setPicked] = useState<string | null>(null);
  const [acc, setAcc] = useState(0);
  /**
   * A resposta que está sendo **montada pelo teclado físico** (decidido com o Paulo em 12/11).
   *
   * Esquema: a **letra** monta a nota natural (`G` → Sol), e o acidente vem **depois** — `↑`, `+`
   * ou `3` para sustenido, `↓` ou `-` para bemol —, porque é assim que se fala ("sol
   * sustenido"). `Enter`
   * confirma, `Esc` limpa. Nada é enviado antes do `Enter`, e o que está montado aparece na tela:
   * ele pediu *"cuidar pra ficar claro na tela qual resposta foi recebida, pra não deixar dúvidas"*.
   *
   * `Ctrl` ficou fora de propósito: `Ctrl+G` é atalho do navegador e não chega até a página.
   */
  const [montada, setMontada] = useState<{ letter: number; acc: number } | null>(null);
  /**
   * A nota que o teclado físico **confirmou** (Enter), para o `mapa` consumir.
   *
   * Vai e volta pelo Player porque é ele quem escuta o teclado — a escuta é de janela, não de
   * componente. O `MapaArea` a lê, responde e avisa que consumiu.
   */
  const [confirmada, setConfirmada] = useState<{ letter: number; acc: number } | null>(null);
  /**
   * As alturas já postas numa superfície que **acumula** (`Surface.quantas`): um acorde sendo
   * desenhado, uma melodia sendo tocada de volta. Nada é enviado antes de estar cheia, e dá para
   * desfazer o último toque — a mesma regra do `sequence`, por um motivo que já está escrita lá:
   * meia resposta não é resposta, e enviar sozinho ao completar tira a chance de corrigir.
   */
  const [juntadas, setJuntadas] = useState<Junta[]>([]);
  /**
   * Já ouviu o pedaço `resposta` desta pergunta? A autoavaliação espera por isso — ver o comentário
   * em `autoavaliacao`, na área de resposta.
   */
  const [ouviuAResposta, setOuviuAResposta] = useState(false);
  /**
   * **Viu o gabarito VISUAL** — e é o que destrava a autoavaliação num item cujo gabarito não soa.
   *
   * O caso que criou isto: o `ritmo-ouvido`. Ali o gabarito é a **escrita** do ritmo, e o áudio do
   * "gabarito" são os mesmos ataques da pergunta — então o botão de ouvir não revelava nada, e a
   * revelação visual só aparecia **depois** de julgar. O exercício promete *"ouça, imagine como se
   * escreve, e confira"* e não dava para conferir antes de se julgar. O Paulo: *"a opção 'ouvir a
   * resposta' não faz sentido. o certo seria ver a resposta"*.
   */
  const [viuARevelacao, setViuARevelacao] = useState(false);

  /**
   * **O gabarito é VISUAL?** — e a conta é estreita de propósito.
   *
   * Vale quando o item declara revelação **e** o pedaço `resposta` não tem altura nenhuma. Hoje isso é
   * só o ritmo, e tem de continuar sendo só ele: `ouvido-acorde`, `ouvido-campo`, `tonica-de-ouvido` e
   * `nota-comum` **também** declaram revelação (o teclado com as notas que soaram), e ali o gabarito é
   * o SOM. Destravar o julgamento por ver o teclado deixaria a pessoa dizer "consegui" sem comparar
   * som nenhum — enfraquecendo a trava que existe de propósito desde 13/11.
   *
   * Derivado em vez de declarado: qualquer item futuro cuja resposta não tenha altura entra sozinho.
   */
  const gabaritoEhVisual = !!q?.revelacao
    && (q.sound?.partes ?? []).some(p => p.id === 'resposta' && p.groups.flat().length === 0);
  /**
   * **O item afirma algum veredito?** — `validation: ['none']` diz que não (o cartão, ver
   * `Surface.cartao`). É fato do ITEM e não da pergunta: o placar e o histórico valem para a rodada
   * inteira, e um item que confere metade das perguntas não existe (há teste travando as duas pontas).
   */
  const semVeredito = def.validation[0] === 'none';
  // `seguidas` é a contagem DENTRO da série. Não confundir com dias seguidos praticados, que
  // saiu de propósito (decisão 11): aquilo é cobrança, isto é informação útil — e é o gatilho da
  // sugestão de variação (F7-1), que dispara em acertos seguidos, não em taxa.
  const [score, setScore] = useState({ correct: 0, total: 0, seguidas: 0 });
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const started = useRef(Date.now());
  /** Já avisamos que o alvo da etapa foi batido? `onDone` é uma vez por etapa, não por resposta. */
  const avisouDoAlvo = useRef(false);
  const scoreRef = useRef(score);
  scoreRef.current = score;
  // registro da tentativa (C2): sessão, quando dava para responder e quantas vezes ouviu
  const session = useRef(sessionId ?? newId());
  const askedAt = useRef(Date.now());
  const earReadyAt = useRef<number | null>(null);
  const listens = useRef(0);
  // tentativas da série em curso; ao fechar a série, às vezes pergunta a confiança (nunca a cada resposta)
  const series = useRef<string[]>([]);
  const [confidenceFor, setConfidenceFor] = useState<string[] | null>(null);
  useEffect(() => { askedAt.current = Date.now(); earReadyAt.current = null; listens.current = 0; }, [q]);

  // ao esconder a aba, sair da página ou desmontar, registra a atividade no histórico — sempre a mesma
  // entrada, com o que valia NO FIM (src/state/useRegistro.ts)
  useRegistroDePratica(() => {
    const s = scoreRef.current;
    if (s.total <= 0 || target) return null;
    return {
      id: def.id, title: itemText(t, def.id, 'title'), module: def.primaryModule,
      seconds: Math.round((Date.now() - started.current) / 1000),
      /**
       * **Item sem veredito grava só minutos.** `correct`/`total` viram `0/12` na lista do Progresso
       * ([Progresso.tsx](../pages/Progresso.tsx)), e ali isso leria como doze erros. A contagem de
       * cartões segue existindo dentro da sessão — ela só não é afirmação sobre acerto nenhum.
       */
      ...(def.validation[0] === 'none' ? {} : { correct: s.correct, total: s.total }),
      // a mesma forma do snapshot de uma tentativa (F3-9)
      snapshot: { settings, params: paramsRegistraveis(params, def.respeita) },
    };
  });

  // camadas: global (timbre do instrumento, volume) < exercício < configurações da pessoa
  const presentationFor = useCallback((question: Question) =>
    resolvePresentation([globalPresentation(params, question.sound?.instrument), def.presentation, settingsPresentation, question.presentation]), [params, def.presentation, settingsPresentation]);

  /** Toca o som da pergunta. `listening` = a pessoa está ouvindo para responder (conta como escuta). */
  const play = useCallback((question: Question, listening = false) => {
    const content = question.sound;
    if (!content || !getState().sound) return;
    // Para o que ainda está soando: tocar de novo enquanto o acorde anterior decai sobrepõe os dois, e
    // quem identifica de ouvido escuta a soma — que é outro acorde.
    pararTudo();
    const dur = playContent(content, presentationFor(question));
    if (listening) {
      listens.current++;
      // nos de ouvido, o tempo de resposta conta do fim do primeiro som
      if (earReadyAt.current === null) earReadyAt.current = Date.now() + dur * 1000;
    }
    setPlaying(true);
    setHeard(true);
    atTime(now() + dur, () => setPlaying(false));
  }, [presentationFor]);

  /**
   * Toca um pedaço declarado do som (o acorde de contexto, uma nota da melodia).
   *
   * **Não conta como escuta** e não mexe em `earReadyAt`: ouvir o acorde sozinho é estudar, não
   * responder, e somá-lo ao tempo de resposta falsearia a medida.
   */
  const playParte = useCallback((question: Question, parte: ParteDoSom) => {
    if (!getState().sound) return;
    // Ouvir o gabarito é o que libera a autoavaliação: julgar antes de conferir é julgar no vácuo
    // (ver `autoavaliacao`, na área de resposta). O id `resposta` é a forma curta de dizer isto;
    // `gabarito` existe para o gabarito que são VÁRIOS botões — ver `ParteDoSom`.
    if (parte.id === 'resposta' || parte.gabarito) setOuviuAResposta(true);
    pararTudo();
    // `parte.voz` manda sobre o timbre da pergunta: um pedaço pode ser de outra natureza de som
    // (a melodia do braço contra a cadência harmônica — ver `vozPorGrupo`).
    const dur = playContent(
      {
        groups: parte.groups, instrument: question.sound?.instrument,
        vozPorGrupo: parte.voz ? parte.groups.map(() => parte.voz) : undefined,
        // Um pedaço de ritmo não tem altura: o que ele leva são ataques.
        drums: parte.drums, drumsBeats: parte.drumsBeats, drumsPorCompasso: parte.drumsPorCompasso,
      },
      presentationFor(question),
    );
    setPlaying(true);
    atTime(now() + dur, () => setPlaying(false));
  }, [presentationFor]);

  /**
   * Toca grupos de notas **sem contar como escuta** — para o `mapa-do-braco`, que soa a cada acerto.
   *
   * Separado de `play` e de `playParte` de propósito: ali o som é o enunciado (e entra no tempo de
   * resposta) ou um pedaço de gabarito; aqui é a recompensa de um acerto, e somá-la à medida de
   * escuta falsearia tudo — este exercício não é de ouvido.
   */
  const tocarGrupos = useCallback((question: Question, groups: number[][]) => {
    if (!getState().sound || !groups.length) return;
    pararTudo();
    const dur = playContent({ groups, instrument: question.sound?.instrument }, presentationFor(question));
    setPlaying(true);
    atTime(now() + dur, () => setPlaying(false));
  }, [presentationFor]);

  const next = useCallback(() => {
    if (problema) return;
    /**
     * **O som da pergunta velha morre com ela.**
     *
     * Ele relatou em 06/12, no braço do baixo: *"às vezes toca o som da nota fundamental/referência
     * duas vezes, travando"*. Medido com um grampo na saída de áudio, numa rodada em que se
     * responde antes de a segunda nota soar (o intervalo entre as duas é 0,9 s):
     *
     * ```
     *   0,12  referência ataca
     *   0,73  a pessoa responde
     *   0,98  a NOTA da pergunta ataca    ← ainda da pergunta velha
     *   1,03  a pessoa avança
     *   1,39  a referência da pergunta NOVA ataca   ← 0,36 s depois
     * ```
     *
     * Dois ataques colados, e o primeiro cortado no meio: era o `pararTudo` de dentro do `play`
     * chegando só com o autoplay, 250 ms depois da troca. Quando a nota cortada é da mesma classe
     * da tônica — 6,4% das rodadas, medido —, o que se ouve é a referência duas vezes.
     *
     * Calar aqui é o certo por si: a pergunta velha acabou, e o som dela não tem mais o que dizer.
     */
    pararTudo();
    const nq = make();
    setQ(nq);
    setPhase('ask');
    setPicked(null);
    setAcc(0);
    if (nq.autoplay && heard) window.setTimeout(() => play(nq, true), 250);
    /**
     * **Audiando, o contexto soa sozinho na pergunta nova** (Paulo, 13/11: *"faça com que o contexto
     * soe automaticamente quando passa de fase"*).
     *
     * A pergunta de audiação tem `autoplay: false` de propósito — o GABARITO não pode soar sozinho,
     * senão o exercício vira ouvir e comparar. Mas o contexto não é o gabarito: é o que situa a
     * audiação, e ouvi-lo é obrigatório antes de qualquer coisa. Tocá-lo é poupar um clique por
     * rodada em quem vai clicá-lo sempre.
     *
     * Só depois do primeiro gesto (`heard`), porque o navegador não toca antes dele.
     */
    const contexto = nq.surface.kind === 'autoavaliacao' ? nq.sound?.partes?.find(p => p.id === 'contexto') : undefined;
    if (contexto && heard) window.setTimeout(() => playParte(nq, contexto), 250);
  }, [make, heard, play, playParte, problema]);

  /**
   * **Virar o cartão** — e o som que vem junto, quando o item o pediu.
   *
   * O mesmo gesto serve ao `ritmo-ouvido` (onde virar é ver a escrita e nada soa) e ao cartão: quem
   * toca é o pedaço marcado `aoRevelar`, que só existe onde o item o declara. Ver `ParteDoSom`.
   */
  const virarCartao = useCallback(() => {
    setViuARevelacao(true);
    if (!q) return;
    const ao = q.sound?.partes?.find(pt => pt.aoRevelar);
    if (ao && soundOn) playParte(q, ao);
  }, [q, soundOn, playParte]);

  /**
   * **Avançar um cartão**: conta o cartão visto e sorteia o próximo. Sem tentativa, sem veredito.
   *
   * A contagem não é placar — é o que move a barra de progresso, fecha o alvo de uma etapa de rotina
   * e faz o histórico saber que houve prática (`useRegistroDePratica` ignora uma sessão com
   * `total === 0`). O que **não** entra no histórico é `correct`/`total`: ver o registro de
   * atividade, onde um item sem veredito grava só minutos.
   */
  const avancarCartao = useCallback(() => {
    const ns = { correct: 0, total: scoreRef.current.total + 1, seguidas: 0 };
    setScore(ns);
    if (target && ns.total >= target && !avisouDoAlvo.current) {
      avisouDoAlvo.current = true;
      onDone?.({ correct: 0, total: ns.total, seconds: Math.round((Date.now() - started.current) / 1000) });
    }
    next();
  }, [target, onDone, next]);

  // configurações mudaram: recomeça
  useEffect(() => { setQ(problema ? null : make()); setPhase('ask'); setPicked(null); }, [make, problema]);

  const submit: Submit = useCallback((response, pickedId) => {
    if (phase !== 'ask' || !q) return;
    const ok = validate(q.expected, response);
    const ns = { correct: score.correct + (ok ? 1 : 0), total: score.total + 1, seguidas: ok ? score.seguidas + 1 : 0 };
    setScore(ns);
    setPicked(pickedId);
    setPhase(ok ? 'right' : 'wrong');
    recordAnswer(def.id, ok);
    const readyAt = q.visual.kind === 'ear' ? earReadyAt.current ?? askedAt.current : askedAt.current;
    const attempt = buildAttempt({
      exercise: def, question: q, response, correct: ok, sessionId: session.current, locale, settings, params, respeita: def.respeita,
      presentation: q.sound ? presentationFor(q) : undefined,
      responseTimeMs: Date.now() - readyAt, repetitions: Math.max(0, listens.current - 1),
    });
    saveAttempt(attempt);
    series.current.push(attempt.id);
    if (series.current.length >= CONFIDENCE_SERIES) {
      if (shouldAskConfidence(series.current.length)) setConfidenceFor(series.current);
      series.current = [];
    }
    /**
     * Ao responder, o que soa.
     *
     * No `audiar` tocava `q.sound`, que ali é **só a tônica de contexto** — e o Paulo relatou
     * exatamente isso em 12/11: *"a cada vez que clico em consegui ou não consegui, ele toca o
     * mesmo dó. está confuso."* Ele estava certo: depois de dizer como foi, o que a pessoa quer
     * ouvir é **o que ela audiou**, que é o pedaço `resposta`. Conferir é isso.
     */
    const resposta = q.surface.kind === 'autoavaliacao' ? q.sound?.partes?.find(p => p.id === 'resposta') : undefined;
    if (resposta && soundOn) playParte(q, resposta);
    /**
     * **O `mapa` toca o seu próprio som, e por isso é exceção aqui.**
     *
     * A regra geral ("sem autoplay, ouça ao responder") serve a quem audia: o som é o gabarito, e
     * ouvi-lo ao fim é conferir. No `mapa` o som já aconteceu — uma nota por acerto —, e ouvir
     * `q.sound` inteiro de novo **tocava o arpejo completo mesmo com a opção desligada**, que foi o
     * que o Paulo relatou em 14/11. O parâmetro dele estava certo; quem tocava era esta linha.
     */
    else if (!q.autoplay && soundOn && q.surface.kind !== 'mapa') play(q);
    // Uma vez só. Antes disparava a CADA resposta depois do alvo, porque a condição é `>=` e nada
    // guardava que já tinha avisado — com a correção de 10/11 (ficar na etapa depois de completá-la)
    // isso passaria a chamar `onDone` sem parar.
    if (target && ns.total >= target && !avisouDoAlvo.current) {
      avisouDoAlvo.current = true;
      window.setTimeout(() => onDone?.({ correct: ns.correct, total: ns.total, seconds: Math.round((Date.now() - started.current) / 1000) }), ok ? 900 : 1800);
      return;
    }
    // Acertou: segue sozinho — a não ser que a pergunta diga que há o que fazer depois dela.
    /**
     * ⚠️ **Quem tem revelação visual também espera.** Medido na tela em 26/11: a Tônica de ouvido
     * autoavalia sempre como acerto, o Player avançava 850 ms depois, e o teclado da revelação
     * piscava e sumia — justamente o caso que ele pediu (*"seria bom que isso aparecesse mesmo
     * quando marca 'consegui com facilidade'"*).
     *
     * Fica aqui e não no item: revelação que ninguém alcança é defeito de qualquer item que venha a
     * declarar uma, e `aguardaDepois` continua existindo para quem espera sem revelação.
     */
    if (ok && !q.aguardaDepois && !q.revelacao) window.setTimeout(next, 850);
  }, [phase, score, def, q, soundOn, play, playParte, presentationFor, locale, settings, params, target, onDone, next]);

  // atalhos de teclado: 1-9 para opções, letras para notas, Enter para seguir, espaço para ouvir
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (!q) return;
      if (e.key === ' ' && q.sound && q.autoplay) { e.preventDefault(); play(q, true); }
      /**
       * Responder pelo teclado onde a resposta é uma NOTA (superfície `letters`). A letra monta, o
       * acidente modifica, `Enter` confirma — ver o comentário de `montada`.
       *
       * Os índices do app são diatônicos a partir do dó (0 = Dó … 6 = Si), e as teclas são os nomes
       * em inglês, que é o que está gravado no teclado de quem usa.
       */
      /**
       * **Também no `mapa`**, a pedido dele em 15/11: *"queria que desse pra dizer o nome das notas
       * por letras no teclado"*.
       *
       * O mecanismo é o mesmo de `letters` — uma montagem só, e não uma segunda cópia: nesta mesma
       * sessão eu recolhi cinco cópias de uma função de grafia, e abrir a sexta aqui seria piada.
       * O que muda é só o que se envia no fim, e isso o `MapaArea` resolve lendo a nota montada.
       *
       * ⚠️ **`b` não pode ser bemol**: `b` é a letra do Si. Daí `-`, que é tecla direta em qualquer
       * layout; e `+` com `3` de alternativa, porque `#` é Shift+3 no teclado americano.
       */
      const montaNota = (q.surface.kind === 'letters' || q.surface.kind === 'mapa') && phase === 'ask';
      if (montaNota) {
        /**
         * `length === 1` **não é zelo**: `''.indexOf` de string vazia devolve 0, e tecla que chega
         * com `key` vazia (composição de IME, tecla morta) montava um Dó do nada. Apareceu medindo
         * as setas no navegador, com um evento sintético de `key: ''`.
         */
        const daLetra = e.key.length === 1 ? 'CDEFGAB'.indexOf(e.key.toUpperCase()) : -1;
        if (daLetra >= 0) { e.preventDefault(); setMontada({ letter: daLetra, acc: 0 }); return; }
        if (montada) {
          /**
           * **As setas também alteram** (pedido dele em 16/11): ↑ sustenido, ↓ bemol. É a direção
           * que o acidente tem no som e na pauta, e não exige procurar o `+` no teclado — que em
           * teclado ABNT fica em outro lugar que no americano.
           *
           * Só valem com uma letra montada, então nada aqui atrapalha rolar a página.
           */
          if (e.key === '+' || e.key === '3' || e.key === 'ArrowUp') { e.preventDefault(); setMontada({ ...montada, acc: 1 }); return; }
          if (e.key === '-' || e.key === 'ArrowDown') { e.preventDefault(); setMontada({ ...montada, acc: -1 }); return; }
          if (e.key === 'Escape') { e.preventDefault(); setMontada(null); return; }
          if (e.key === 'Enter') {
            e.preventDefault();
            // No `mapa` quem envia é o próprio componente, que sabe qual posição está em jogo.
            if (q.surface.kind === 'mapa') { setConfirmada(montada); setMontada(null); return; }
            setMontada(null);
            submit({ kind: 'spelled', letter: montada.letter, acc: montada.acc }, `${montada.letter}:${montada.acc}`);
            return;
          }
        }
      }
      if (e.key === 'Enter' && phase === 'wrong') { e.preventDefault(); next(); }
      const n = Number(e.key);
      if (q.surface.kind === 'choices' && n >= 1 && n <= q.surface.options.length && phase === 'ask') {
        const o = q.surface.options[n - 1];
        submit(optionResponse(o), o.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, q, next, play, submit, montada]);
  // Pergunta nova (ou resposta enviada): o que estava montado não vale mais.
  useEffect(() => { setMontada(null); setConfirmada(null); setJuntadas([]); setOuviuAResposta(false); setViuARevelacao(false); }, [q]);

  const area = moduleById[def.primaryModule];


  // Configuração que não gera pergunta: explica e abre as configurações. Nunca sorteia.
  if (problema || !q) {
    return (
      <div className="player">
        <div className="player-head">
          <div>
            <div className="row"><Tag>{area.name}</Tag></div>
            <h1>{itemText(t, def.id, 'title')}</h1>
          </div>
        </div>
        <div className="panel" role="alert" style={{ display: 'grid', gap: 10 }}>
          <b>{t('player.cantAsk')}</b>
          <span className="muted">{problema ?? t('player.cantAsk')}</span>
        </div>
        <div className="player-foot">
          <div />
          <div className="row">
            <Btn small tone="ghost" onClick={() => setShowSettings(v => !v)}>{t(showSettings ? 'player.close' : 'player.customize')}</Btn>
          {!emRotina && <SalvarNaRotina itemId={def.id} settings={settings} params={pratica} />}
          </div>
          {!emRotina && noDoTrilho && <Trilho no={noDoTrilho} noTrilho={!!noAtual} />}
        </div>
        {showSettings && <SettingsPanel def={def} ctx={ctx} values={settings} onChange={guardarSettings} onPreset={aplicarPreset}
          /**
           * O painel de prática vem **antes** das configurações do item (pedido do Paulo em 13/11):
           * *"quero que pra todos exercicios que sigam esse padrao, o botão de só a tonalidade fique
           * acima do Só estes graus. Que fique na ordem: tonalidade, material, so estes graus."*
           *
           * A ordem importa porque a lista de graus **depende** do material: ver os graus mudarem
           * ao trocar de material só ensina se o material estiver logo acima deles.
           */
          antes={def.respeita?.length ? <PracticePanel respeita={def.respeita} params={params} onChange={mudar} instrumentoDeBraco={respondeNoBraco} parte="tonal" /> : null}
          depois={def.respeita?.length ? <PracticePanel respeita={def.respeita} params={params} onChange={mudar} instrumentoDeBraco={respondeNoBraco} parte="regiao" /> : null}
          onReset={() => { guardarSettings({ ...def.defaults }); limpar(); }} />}
      </div>
    );
  }

  return (
    <div className="player">
      <div className="player-head">
        <div>
          <div className="row"><Tag>{area.name}</Tag>{def.mobile && <Tag tone="dark">{t('common.mobile')}</Tag>}</div>
          <h1>{itemText(t, def.id, 'title')}</h1>
        </div>
        {/**
          * **O placar só existe onde há o que conferir.** Num item de cartão (`validation: ['none']`)
          * ele diria `0/12 acertos`, que é mentira e desanima: ninguém errou nada — não há veredito.
          * Fica a contagem de cartões vistos, que é informação verdadeira.
          */}
        {semVeredito ? (
          score.total > 0 && (
            <div className="score">
              <div><b className="num">{score.total}</b><span>{t('player.cards', { count: score.total })}</span></div>
            </div>
          )
        ) : (
          <div className="score">
            <div><b className="num">{score.correct}/{score.total}</b><span>{t('player.hits')}</span></div>
            {score.seguidas > 1 && <div><b className="num">{score.seguidas}</b><span>{t('player.inARow')}</span></div>}
          </div>
        )}
      </div>
      {target && <div className="progressbar" aria-label={t('player.progressOf', { done: score.total, total: target })}><i style={{ width: `${Math.min(100, (score.total / target) * 100)}%` }} /></div>}

      <Stage q={q} phase={phase} playing={playing} heard={heard} onPlay={() => play(q, true)} onPlayParte={p => playParte(q, p)} onTocarGrupos={g => tocarGrupos(q, g)} placar={score} ouviuAResposta={ouviuAResposta} temRevelacao={gabaritoEhVisual} viuARevelacao={viuARevelacao} aoVerRevelacao={virarCartao} aoAvancarCartao={avancarCartao} montada={montada} confirmada={confirmada} aoConsumir={() => setConfirmada(null)} naming={naming} picked={picked} acc={acc} onAnswer={submit}
        juntadas={juntadas} onJuntar={j => setJuntadas(v => [...v, j])} onDesfazer={() => setJuntadas(v => v.slice(0, -1))} onNext={next} />

      <AnswerArea q={q} phase={phase} picked={picked} acc={acc} setAcc={setAcc} onAnswer={submit} naming={naming} montada={montada} />

      {/**
        * **A revelação visual**, quando o item declara uma — ver `Question.revelacao`.
        *
        * Mora **fora do palco** de propósito: o palco é onde se responde, e cada superfície monta o
        * seu próprio. A revelação é a mesma coisa para todas, e pô-la aqui a torna disponível a
        * qualquer item sem mexer em oito ramos de `Stage`.
        */}
      {(phase !== 'ask' || viuARevelacao) && q.revelacao && <RevelacaoVisual r={q.revelacao} naming={naming} onTocar={m => tocarGrupos(q, [[m]])} />}

      <div className="player-foot">
        <div className="reveal" aria-live="polite">
          {phase === 'wrong' && <>{t('player.answer')} <b>{q.reveal}</b></>}
          {/**
            * **Acertando, a resposta por extenso aparece junto da revelação visual.**
            *
            * Visto na tela em 26/11, na `nota-comum`: o teclado mostrava as teclas e o rodapé dizia
            * só "Acertou!", então a cifra do acorde e o desenho cantado — que são o gabarito escrito
            * — ficavam invisíveis justo para quem acertou. Num item de audiar isso é meio gabarito.
            *
            * Vale só onde o item declarou revelação: é ele dizendo que esta pergunta tem o que
            * conferir depois. Onde não há, acertar continua sendo uma palavra e a próxima pergunta.
            */}
          {/**
            * ⚠️ **Quem espera depois também mostra a resposta ao acertar.** Visto na tela em 30/11,
            * no modo de nomes menos usuais do `nota-no-instrumento`: achando o Dó♭ certo, o rodapé
            * dizia só "Acertou!" e a equivalência `Dó♭ = Si` — que é o que o modo existe para
            * ensinar — ficava invisível para quem acertou.
            */}
          {phase === 'right' && (q.revelacao || q.aguardaDepois
            ? <><span className="muted">{t('player.right')}</span>{'  ·  '}<b>{q.reveal}</b></>
            : <span className="muted">{t('player.right')}</span>)}
          {/**
            * **No cartão virado, o rodapé é o gabarito escrito** — e aqui isso não é detalhe: num
            * exercício de soletrar acorde a GRAFIA é a resposta (em Fá maior é Si♭, nunca Lá♯), e o
            * teclado da revelação mostra onde as notas estão, não como se escrevem.
            */}
          {phase === 'ask' && (q.surface.kind === 'cartao' && viuARevelacao
            ? <b>{q.reveal}</b>
            : <span className="muted">{itemText(t, def.id, 'desc')}</span>)}
        </div>
        <div className="row acoes-do-rodape">
          {/* Acertando com revelação na tela, o avançar também precisa existir — sem ele a pessoa
              fica com o teclado aberto e sem saída (o automático não vem mais). */}
          {(phase === 'wrong' || (phase === 'right' && (!!q.revelacao || !!q.aguardaDepois))) && <Btn onClick={next} tone="mu">{t('player.next')}</Btn>}
          <Btn small tone="ghost" onClick={() => setShowSettings(v => !v)}>{t(showSettings ? 'player.close' : 'player.customize')}</Btn>
        </div>
      </div>
      {/* O trilho vem antes de "salvar numa rotina": andar no Caminho é o gesto mais provável de quem
          chegou por ele, e salvar é o de quem quer sair dele. Dentro de uma rotina, nenhum dos dois. */}
      {!emRotina && noDoTrilho && <Trilho no={noDoTrilho} noTrilho={!!noAtual} />}
      {/* Fora da `row` do rodapé: ao lado do texto do exercício, o painel espremia os dois em largura média. */}
      {!emRotina && <SalvarNaRotina itemId={def.id} settings={settings} params={pratica} />}

      {confidenceFor && (
        <div className="panel painel-confianca" role="group" aria-label={t('player.confidenceQuestion')} style={{ display: 'grid', gap: 10, marginTop: 12 }}>
          <span>{t('player.confidenceQuestion')}</span>
          <div className="row">
            {(['guess', 'unsure', 'sure'] as AttemptFeedback['confidence'][]).map(c => (
              <Chip key={c} onClick={() => { saveFeedback(buildFeedback(session.current, confidenceFor, c)); setConfidenceFor(null); }}>{t(`player.confidence.${c}`)}</Chip>
            ))}
            <Btn small tone="ghost" onClick={() => setConfidenceFor(null)}>{t('player.confidenceSkip')}</Btn>
          </div>
        </div>
      )}

      {showSettings && <SettingsPanel def={def} ctx={ctx} values={settings} onChange={guardarSettings} onPreset={aplicarPreset}
          /**
           * O painel de prática vem **antes** das configurações do item (pedido do Paulo em 13/11):
           * *"quero que pra todos exercicios que sigam esse padrao, o botão de só a tonalidade fique
           * acima do Só estes graus. Que fique na ordem: tonalidade, material, so estes graus."*
           *
           * A ordem importa porque a lista de graus **depende** do material: ver os graus mudarem
           * ao trocar de material só ensina se o material estiver logo acima deles.
           */
          antes={def.respeita?.length ? <PracticePanel respeita={def.respeita} params={params} onChange={mudar} instrumentoDeBraco={respondeNoBraco} parte="tonal" /> : null}
          depois={def.respeita?.length ? <PracticePanel respeita={def.respeita} params={params} onChange={mudar} instrumentoDeBraco={respondeNoBraco} parte="regiao" /> : null}
        onReset={() => { guardarSettings({ ...def.defaults }); limpar(); }} />}
    </div>
  );
}

// ---------------- palco: o que é perguntado ----------------
/**
 * **Quase um segundo por nota** (pedido do Paulo em 13/11: *"deixe ela lenta, com quase um segundo
 * por nota"*). É o tempo de olhar a casa, reconhecê-la e imaginar o som — correr aqui tornaria a
 * animação decorativa.
 */
const MS_POR_NOTA = 900;

/**
 * Percorre uma sequência de marcas, acendendo uma por vez.
 *
 * Devolve o índice da marca em foco e um jeito de recomeçar. As anteriores continuam marcadas, mais
 * fracas: ao fim da volta a melodia inteira está à vista, e o caminho dela também.
 *
 * Com `prefers-reduced-motion` ele **não anima** — devolve tudo aceso de uma vez, e quem desenha
 * numera as marcas. A ordem é informação do exercício, não enfeite: tirá-la junto com o movimento
 * seria tirar a pergunta.
 */
function useSequenciaAnimada(quantas: number, ativo: boolean, chave: unknown) {
  const semMovimento = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const [foco, setFoco] = useState(0);
  const [volta, setVolta] = useState(0);

  useEffect(() => { setFoco(0); }, [chave, volta]);
  useEffect(() => {
    if (!ativo || semMovimento || quantas < 2) return;
    if (foco >= quantas - 1) return;
    const t = window.setTimeout(() => setFoco(f => f + 1), MS_POR_NOTA);
    return () => window.clearTimeout(t);
  }, [ativo, semMovimento, quantas, foco]);

  return {
    /** Até qual marca mostrar. Sem movimento, todas. */
    ate: semMovimento ? quantas - 1 : foco,
    semMovimento,
    recomecar: () => setVolta(v => v + 1),
  };
}

/**
 * Uma altura posta numa superfície que acumula. No braço vem com a POSIÇÃO: duas cordas dão a mesma
 * nota, e marcar a altura sem saber onde ela foi tocada acenderia várias casas de uma vez.
 */
interface Junta { m: number; s?: number; f?: number }

/**
 * Esta altura faz parte do gabarito de um `contorno`? Serve para a REVELAÇÃO numa superfície que
 * acumula: errando um acorde desenhado, a pessoa precisa ver quais notas eram.
 *
 * Compara por classe de altura de propósito — o contorno aceita o conjunto deslocado por oitavas,
 * então marcar só uma oitava mentiria sobre o que era aceito.
 */
function alturaEsperada(e: Question['expected'], m: number): boolean {
  return e.kind === 'contorno' && e.midis.some(x => mod(x, 12) === mod(m, 12));
}

/**
 * A nota escrita de uma altura, na grafia com sustenido — para desenhar na pauta um gabarito que
 * veio como ALTURA, não como grafia. Dó♯ e Ré♭ soam igual, e a pauta precisa escolher uma.
 */
const notaDeAltura = (m: number): Note => fromMidi(m, 'sharp');

/**
 * O nome de uma altura, com a oitava — a casa tem de dizer qual altura entrou, não só a nota.
 *
 * `grafia` vem da PERGUNTA quando ela sabe se escrever (`Question.grafia`): em fá♯ maior a sétima é
 * Mi♯, e a tabela fixa abaixo — que é toda em sustenidos — diria Fá. Sem ela, nada muda.
 */
const nomeDaAltura = (m: number, naming: 'pt' | 'en', grafia?: Record<number, string>) =>
  `${grafia?.[mod(m, 12)] ?? noteName(fromStep(stepDePc(mod(m, 12)), accDePc(mod(m, 12))), naming)}${Math.floor(m / 12) - 1}`;
/**
 * ⚠️ **A tabela de doze pares letra/acidente mora em `fromMidi`, e só lá.**
 *
 * A varredura de 13/11 recolheu cinco cópias de `notaEscrita` e escreveu isto. Em 16/12 ainda havia
 * **quatro** vivas — duas neste arquivo, a catorze linhas uma da outra —, e elas sobreviveram à
 * recolha porque nenhuma se chamava `notaEscrita`: eram a tabela escrita como **literal**
 * dentro de outra coisa, e procurar por nome de função não acha literal.
 *
 * O CLAUDE.md diz, nessas palavras: *"`src/theory/core.ts` já resolve isso. Não contorne"*.
 */
const stepDePc = (pc: number) => fromMidi(pc, 'sharp').letter;
const accDePc = (pc: number) => fromMidi(pc, 'sharp').acc;

function Stage({ q, phase, playing, heard, onPlay, onPlayParte, onTocarGrupos, placar, naming, picked, acc, onAnswer, juntadas, onJuntar, onDesfazer, ouviuAResposta, temRevelacao, viuARevelacao, aoVerRevelacao, aoAvancarCartao, montada, confirmada, aoConsumir, onNext }: {
  q: Question; phase: Phase; playing: boolean; heard: boolean; onPlay: () => void;
  onPlayParte: (p: ParteDoSom) => void; onTocarGrupos: (g: number[][]) => void;
  /** Já ouviu o pedaço `resposta`? A autoavaliação, que mora no palco, espera por isso. */
  ouviuAResposta?: boolean;
  temRevelacao?: boolean;
  viuARevelacao?: boolean;
  aoVerRevelacao?: () => void;
  /** O que o teclado físico montou e ainda não valeu, e o que ele confirmou — ver `montada`. */
  montada?: { letter: number; acc: number } | null;
  confirmada?: { letter: number; acc: number } | null;
  aoConsumir?: () => void;
  /** Só o `mapa` usa: no modo de foco a moldura do app desaparece, e o placar vem para a linha fina. */
  placar: { correct: number; total: number; seguidas: number };
  naming: 'pt' | 'en';
  picked: string | null; acc: number; onAnswer: Submit;
  /** Alturas já postas, quando a superfície acumula (`Surface.quantas`). */
  juntadas: Junta[]; onJuntar: (j: Junta) => void; onDesfazer: () => void;
  /** Avançar, para o palco poder oferecê-lo no foco — onde o rodapé do Player não existe. */
  onNext: () => void;
  /** Avançar um cartão: conta o cartão visto, diferente de `onNext` cru. Ver `Surface.cartao`. */
  aoAvancarCartao?: () => void;
}) {
  const t = useT();
  const v = q.visual;
  const sf = q.surface;
  /**
   * **A sugestão de digitação** — *"daria também pro usuário pedir pro computador dar sugestões de
   * desenhos diferentes do que ele já tinha feito, a fim de expandir a visão do braço"* (Paulo,
   * 25/11).
   *
   * Só depois de responder: pedir sugestão antes seria pedir a resposta. Ela exclui o que a pessoa
   * acabou de montar E as sugestões já vistas, então apertar de novo traz sempre um desenho novo —
   * até acabarem os daquele modo naquela região, e aí a tela diz isso.
   */
  const [sugestoes, setSugestoes] = useState<PosicaoDaDigitacao[][]>([]);
  const [semMais, setSemMais] = useState(false);
  useEffect(() => { setSugestoes([]); setSemMais(false); }, [q]);
  /**
   * **Modo de foco no braço**, pedido dele em 25/11 para montar digitação — a mesma regra do
   * `mapa-do-braco` desde 13/11: num celular deitado a moldura do app (cabeçalho, placar, pé e
   * navegação) soma mais de 300 px dos 375 que existem, e o braço alto precisa deles.
   *
   * A tela manda, não o rótulo do aparelho: acima de 480 px de altura nada muda. E vale só onde o
   * braço é o exercício (`alto`), não em toda pergunta de braço.
   */
  const tela = useTela();
  /**
   * **O foco vale para o braço e para o teclado** (30/11). A condição é a mesma — a superfície
   * declarou que ela É o exercício —, e o que muda é a classe do palco, porque o CSS de cada um
   * aperta coisas diferentes: no braço, a altura das cordas; no teclado, a das teclas.
   */
  const bracoEOExercicio = sf.kind === 'fretboard' && sf.foco === true;
  const emFocoNoBraco = bracoEOExercicio && !tela.cabeAMoldura;
  const emFocoNoTeclado = sf.kind === 'keyboard' && sf.foco === true && !tela.cabeAMoldura;
  useFocoDeTela(emFocoNoBraco || emFocoNoTeclado);
  /**
   * Quantas alturas a superfície espera antes de valer. `1` (ou ausente) é o caminho de sempre:
   * um toque é a resposta.
   */
  const quantas = 'quantas' in sf ? (sf.quantas ?? 1) : 1;
  const acumula = quantas > 1;
  /**
   * ⚠️ **Comprimento zero não é resposta cheia.** Com `quantas = 0`, `0 >= 0` é verdade: o botão
   * nascia ativo, enviar nada batia com um gabarito vazio e **contava acerto**.
   *
   * Achado em 16/12 no cruzamento montar × esparso do `ritmo-ouvido` — ali a paleta saía das células
   * e o modo esparso não tem nenhuma. Aquele item já recusa o cruzamento, mas a rede é aqui: nenhuma
   * superfície de sequência, em item nenhum, pode se autoaprovar vazia.
   */
  const cheia = quantas > 0 && juntadas.length >= quantas;
  /** Um toque numa superfície que acumula: junta, nunca envia. O envio é botão à parte. */
  /**
   * Um toque numa superfície que acumula: junta, nunca envia. O envio é botão à parte.
   *
   * ⚠️ **O id da resposta carrega a POSIÇÃO quando ela existe** (`corda:casa`), e não só a altura.
   * O braço desenha a marca a partir desse id, e eu quebrei isto em 12/11 ao unificar o toque das
   * três superfícies: passei a mandar sempre `String(j.m)`, o `picked.split(':')` virou `NaN` e a
   * marca do que a pessoa clicou **deixou de aparecer**. Foi o que o Paulo relatou em 13/11 —
   * *"ainda não está tendo indicação visual da nota que tocou"* —, e a causa era minha refatoração.
   *
   * Duas cordas dão a mesma altura: a altura não diz onde se tocou, e é onde que a marca precisa.
   */
  const tocar = (j: Junta) => (acumula
    ? onJuntar(j)
    // A posição vai junto quando existe: há perguntas em que o lugar é a resposta (`Expected.posicao`).
    : onAnswer({ kind: 'pitch', midi: j.m, corda: j.s, casa: j.f }, j.s !== undefined ? `${j.s}:${j.f}` : String(j.m)));
  /**
   * ⚠️ **As POSIÇÕES vão junto das alturas** (25/11). Uma digitação de escala é onde se toca: duas
   * cordas dão a mesma altura, e o vão da mão só se mede em casas. Sem isto, o julgamento da
   * digitação não teria como recusar um desenho que não cabe na mão — e aceitaria calado.
   */
  const enviar = () => onAnswer(
    {
      kind: 'pitches',
      midis: juntadas.map(j => j.m),
      posicoes: juntadas.every(j => j.s !== undefined && j.f !== undefined)
        ? juntadas.map(j => ({ corda: j.s!, casa: j.f! }))
        : undefined,
    },
    juntadas.map(j => (j.s !== undefined ? `${j.s}:${j.f}` : j.m)).join(','),
  );
  /**
   * **O controle de ouvir, em qualquer superfície.**
   *
   * Ele existia só no ramo do teclado, e o Paulo relatou a consequência em 13/11: no braço e na
   * pauta *"não tem na interface um botão pra ouvir nada. só toca quando clico em próxima"* e *"na
   * primeira vez que abre, nao soa nada e tenho que chutar qualquer posicao"*.
   *
   * A causa é a mesma das duas frases: o navegador não toca som antes de um gesto da pessoa, então
   * a PRIMEIRA pergunta nunca soa sozinha — ela espera o botão. Sem botão, a única coisa que gerava
   * som era passar de pergunta, e aí o exercício virava chute.
   *
   * A condição é o visual ser de ouvido, não a superfície: quem pergunta pelo som põe `visual.ear`,
   * e é isso que diz que há o que ouvir.
   */
  const ouvir = v.kind === 'ear'
    ? <Listen playing={playing} heard={heard} onPlay={onPlay} partes={q.sound?.partes} onPlayParte={onPlayParte} />
    : null;

  /** As casas e os botões de desfazer/enviar, só quando a superfície acumula. */
  const acoes = acumula && phase === 'ask' ? (
    <div className="sequencia" style={{ marginTop: 12 }}>
      <div className="seq-casas" role="status" aria-label={t('player.sequenceSoFar')}>
        {Array.from({ length: quantas }, (_, i) => (
          <span key={i} className={`seq-casa ${juntadas[i] !== undefined ? 'cheia' : ''}`}>
            {juntadas[i] !== undefined ? nomeDaAltura(juntadas[i].m, naming, q.grafia) : ''}
          </span>
        ))}
      </div>
      <div className="row seq-acoes">
        <Btn small tone="ghost" disabled={!juntadas.length} onClick={onDesfazer}>{t('player.undoLast')}</Btn>
        <Btn disabled={!cheia} onClick={enviar}>{t('player.submitAnswer')}</Btn>
      </div>
    </div>
  ) : null;
  const ok = (r: Response) => validate(q.expected, r);
  const fb = phase === 'right' ? <div className="feedback ok">{t('player.feedbackRight')}</div> : phase === 'wrong' ? <div className="feedback bad">{t('player.feedbackWrong')}</div> : null;
  const isText = v.kind === 'text' && v.text;
  /**
   * A sequência animada do visual, quando ele pede (`animar`): as marcas acendem uma a uma, na
   * ordem, com quase um segundo em cada. A chave da animação é o enunciado — pergunta nova
   * recomeça do zero.
   */
  const animando = (v.kind === 'keyboard' || v.kind === 'fretboard') && v.animar === true;
  const seq = useSequenciaAnimada(animando ? v.marks.length : 0, animando, q.prompt);

  // superfícies que ficam no próprio palco (teclado, braço, pauta)
  if (sf.kind === 'keyboard') {
    const marks: Record<number, string> = {};
    /**
     * **O apoio que recusa o toque** — ver `Apoio.inerte`, e o pedido dele de 17/12 sobre a tecla de
     * referência. Só quando o ITEM declara: há apoio que faz parte da resposta.
     */
    const inertes = sf.apoio?.inerte ? sf.apoio.midis : [];
    // **O apoio primeiro**, para que uma resposta sobre a mesma tecla o sobreponha e não o contrário.
    for (const m of sf.apoio?.midis ?? []) marks[m] = 'var(--accent-quiet)';
    // As que já foram postas aparecem no acento: a pessoa precisa ver o acorde que está montando.
    for (const j of juntadas) marks[j.m] = 'var(--mu)';
    if (picked && !acumula) marks[Number(picked)] = phase === 'right' ? 'var(--ok)' : 'var(--err)';
    if (acumula && phase !== 'ask') for (const j of juntadas) marks[j.m] = phase === 'right' ? 'var(--ok)' : 'var(--err)';
    if (phase === 'wrong') for (let m = sf.lo; m <= sf.hi; m++) if (ok({ kind: 'pitch', midi: m }) || (acumula && alturaEsperada(q.expected, m))) marks[m] = 'var(--ok)';
    return (
      <div className={`stage dark teclado ${emFocoNoTeclado ? 'em-foco' : ''}`}>
        {fb}
        {/**
          * **A pauta do ENUNCIADO, acima da superfície de toque.**
          *
          * Este ramo desenha o braço (ou o teclado) da superfície e ignorava o visual — e até
          * 30/11 isso nunca fez falta, porque nenhum item mostrava pauta e pedia para tocar.
          * Medido naquele dia, antes de criar o `tocar-o-que-esta-escrito`: zero itens cruzavam as
          * duas coisas. Com ele, a pauta sumia e o enunciado pedia para tocar o que não se via.
          *
          * Em foco ela encolhe (ver o CSS), porque ali a altura é disputada com a superfície.
          */}
        {v.kind === 'staff' && (
          <div className="pauta-do-enunciado">
            <Staff clef={v.clef} fifths={v.fifths} columns={v.columns.map(c => ({ notes: c.map(n => ({ note: n })) }))}
              colWidth={v.columns.length > 4 ? 44 : 64} />
          </div>
        )}
        <div className="prompt">{q.prompt}</div>
        {ouvir}
        <div style={{ width: '100%', marginTop: 16, display: 'flex', justifyContent: 'center' }}>
          {/**
            * `tocada` e `inertes` existem porque **três estados estavam pintados numa cor só**:
            * `--ok` é `var(--accent)` (#c14a2b), `--err` é #a3372e e o apoio é `--accent-quiet` — o
            * mesmo vermelho-alaranjado em três tons. Quem separa os estados agora é a forma.
            */}
          <Keyboard lo={sf.lo} hi={sf.hi} marks={marks} marcasComTexto={sf.apoio?.rotulos ?? {}} naming={naming}
            tocada={picked !== undefined && !acumula && phase !== 'ask' ? Number(picked) : undefined}
            inertes={inertes}
            onPress={m => phase === 'ask' && !inertes.includes(m) && tocar({ m })} labels="do" />
        </div>
        {/* No foco o rodapé do Player some, e com ele o avançar e a revelação — como no braço. */}
        {emFocoNoTeclado && phase !== 'ask' && (
          <div className="row" style={{ justifyContent: 'center' }}>
            {phase === 'wrong' && <span className="muted" style={{ fontSize: 13 }}>{t('player.answer')} <b>{q.reveal}</b></span>}
            <Btn onClick={onNext} tone="mu">{t('player.next')}</Btn>
          </div>
        )}
        {acoes}
      </div>
    );
  }
  if (sf.kind === 'mapa') {
    return <MapaArea sf={sf} phase={phase} naming={naming} onAnswer={onAnswer} onTocarGrupos={onTocarGrupos} placar={placar}
      montada={montada} confirmada={confirmada} aoConsumir={aoConsumir} />;
  }
  if (sf.kind === 'fretboard') {
    const marks = [];
    /**
     * O apoio no braço, em **todas as posições** em que aquela altura existe — pedido do Paulo em
     * 13/11: *"no baixo agora a nota de referencia se mostra apenas em uma das suas posicoes. mostre
     * ela em todas."*
     *
     * Ele está certo, e a razão é do instrumento: a mesma altura vive em várias cordas, e o braço só
     * vira mapa quando se vê que o dó da casa 8 da quarta corda é o mesmo dó da casa 3 da terceira.
     * Mostrar uma posição só ensina um ponto; mostrar todas ensina o braço.
     *
     * Se nenhuma casa alcança, nada é desenhado — marca na casa errada é pior que marca nenhuma.
     */
    for (const m of sf.apoio?.midis ?? []) {
      for (let st = 0; st < sf.tuning.length; st++) {
        const casa = m - sf.tuning[st];
        if (casa >= sf.from && casa <= sf.to) {
          marks.push({ s: st, f: casa, color: 'var(--accent-quiet)', label: sf.apoio?.rotulos?.[m] });
        }
      }
    }
    /**
     * ⚠️ **As marcas do VISUAL entram aqui** — e não entravam.
     *
     * Quando a superfície é um braço, este ramo desenha o braço DA SUPERFÍCIE e ignorava
     * `visual.marks`. O `intervalo-no-instrumento`, no modo de construir, põe a nota de partida
     * exatamente ali — e ela sumia: ele relatou em 25/11 que *"em desenhar intervalo no
     * instrumento, não tem a tal da nota marcada"*. O item estava certo; quem apagava era o Player.
     */
    if (v.kind === 'fretboard') for (const m of v.marks) marks.push({ ...m, color: m.color ?? 'var(--accent-quiet)' });
    // Acumulando, a posição clicada é guardada pelo índice da corda e da casa — duas cordas podem
    // dar a mesma altura, e desenhar um acorde é escolher ONDE, não só qual nota.
    for (const j of juntadas) if (j.s !== undefined && j.f !== undefined) marks.push({ s: j.s, f: j.f, color: phase === 'ask' ? 'var(--mu)' : phase === 'right' ? 'var(--ok)' : 'var(--err)' });
    if (picked && !acumula) {
      const [s, f] = picked.split(':').map(Number);
      marks.push({ s, f, color: phase === 'right' ? 'var(--ok)' : 'var(--err)', label: phase === 'right' ? '✓' : undefined });
    }
    if (phase === 'wrong') {
      const strings = sf.onlyString !== undefined ? [sf.onlyString] : sf.tuning.map((_, i) => i);
      for (const s of strings) for (let f = sf.from; f <= sf.to; f++) {
        // `corda`/`casa` vão na sonda porque o gabarito pode ser a POSIÇÃO: sem elas, o braço não
        // marcaria em verde o lugar certo de "o Fá na 3ª corda".
        if (ok({ kind: 'pitch', midi: sf.tuning[s] + f, corda: s, casa: f }) || (acumula && alturaEsperada(q.expected, sf.tuning[s] + f))) {
          marks.push({ s, f, color: 'var(--ok)', label: '✓' });
        }
      }
    }
    /**
     * **A sugestão sai numa cor própria**, e numerada: ela não é o que a pessoa fez nem o gabarito
     * dela — é um desenho a mais, para olhar. Numerar diz a ordem de subida, que é o que se decora.
     */
    const ultima = sugestoes[sugestoes.length - 1];
    if (ultima) {
      const ordenada = [...ultima].sort((a, b) => (sf.tuning[a.corda] + a.casa) - (sf.tuning[b.corda] + b.casa));
      ordenada.forEach((p, i) => marks.push({ s: p.corda, f: p.casa, color: 'var(--ve)', label: String(i + 1) }));
    }
    /**
     * **Repetir nota não entra** (`Surface.semRepetir`), porque o veredito recusaria de qualquer
     * jeito e o toque só gastaria uma casa. A única repetição que vale é a oitava que fecha o
     * desenho: a tônica doze acima da primeira nota **deste** desenho.
     *
     * "Deste desenho" importa: numa rodada de vários, cada grupo de posições é um desenho novo, e
     * a conta de quantas posições cabem num grupo sai da própria pergunta.
     */
    const podeTocar = (m: number) => {
      if (!sf.semRepetir || !acumula) return true;
      const porDesenho = q.expected.kind === 'digitacao'
        ? Math.max(1, Math.floor(quantas / (q.expected.desenhos ?? 1)))
        : quantas;
      const doDesenho = juntadas.slice(Math.floor(juntadas.length / porDesenho) * porDesenho);
      if (!doDesenho.length) return true;
      const classes = doDesenho.map(j => mod(j.m, 12));
      if (!classes.includes(mod(m, 12))) return true;
      // a oitava de fecho: a classe da primeira, exatamente doze acima dela, e ainda não posta
      const primeira = Math.min(...doDesenho.map(j => j.m));
      return m === primeira + 12 && !doDesenho.some(j => j.m === m);
    };
    const podeSugerir = q.expected.kind === 'digitacao' && phase !== 'ask';
    const pedirSugestao = () => {
      if (q.expected.kind !== 'digitacao') return;
      /** O tamanho do desenho sai da pergunta: sete, ou oito fechando na oitava. */
      const quantosDesenhos = q.expected.desenhos ?? 1;
      const porDesenho = Math.max(1, Math.floor(juntadas.length / quantosDesenhos));
      const feitas: PosicaoDaDigitacao[][] = [];
      for (let k = 0; k + porDesenho <= juntadas.length; k += porDesenho) {
        const grupo = juntadas.slice(k, k + porDesenho);
        if (grupo.every(j => j.s !== undefined && j.f !== undefined)) feitas.push(grupo.map(j => ({ corda: j.s!, casa: j.f! })));
      }
      const nova = sugerirDigitacao(
        { ...q.expected, maxCasa: sf.to, maxVaoCasas: q.expected.maxVaoCasas, limite: 80, oitava: porDesenho > 7 },
        [...feitas, ...sugestoes],
      );
      if (nova) setSugestoes(v => [...v, nova]);
      else setSemMais(true);
    };
    return (
      <div className={`stage dark braco ${emFocoNoBraco ? 'em-foco' : ''}`}>
        {fb}
        {/**
          * **A pauta do ENUNCIADO, acima da superfície de toque.**
          *
          * Este ramo desenha o braço (ou o teclado) da superfície e ignorava o visual — e até
          * 30/11 isso nunca fez falta, porque nenhum item mostrava pauta e pedia para tocar.
          * Medido naquele dia, antes de criar o `tocar-o-que-esta-escrito`: zero itens cruzavam as
          * duas coisas. Com ele, a pauta sumia e o enunciado pedia para tocar o que não se via.
          *
          * Em foco ela encolhe (ver o CSS), porque ali a altura é disputada com a superfície.
          */}
        {v.kind === 'staff' && (
          <div className="pauta-do-enunciado">
            <Staff clef={v.clef} fifths={v.fifths} columns={v.columns.map(c => ({ notes: c.map(n => ({ note: n })) }))}
              colWidth={v.columns.length > 4 ? 44 : 64} />
          </div>
        )}
        <div className="prompt">{q.prompt}</div>
        {/**
          * **O avançar fica NA LINHA DO DISCO, acima do braço** — pedido dele em 01/12:
          *
          * > *"eles ficam mudando o layout quando aparece o botão de próximo (fica deslocando tudo
          * > pra cima). mudar isso seria bom. poderíamos pôr o botão de próximo em cima do braço,
          * > do lado do botão de play, quem sabe"*
          *
          * Medido antes de mexer, em 812×375: ao responder entravam a faixa de resultado (27 px) e
          * duas linhas abaixo do braço (65 px), e como o palco é centrado tudo subia junto. Com o
          * avançar aqui, o que aparece depois da resposta **não muda a altura de nada**.
          */}
        <div className="row linha-de-ouvir">
          {ouvir}
          {emFocoNoBraco && phase !== 'ask' && <Btn onClick={onNext} tone="mu">{t('player.next')}</Btn>}
        </div>
        <Fretboard tuning={sf.tuning} from={sf.from} to={sf.to} marks={marks} onlyString={sf.onlyString} naming={naming}
          alto={sf.alto} foco={sf.area}
          onPick={(s, f) => phase === 'ask' && podeTocar(sf.tuning[s] + f) && tocar({ m: sf.tuning[s] + f, s, f })} />
        {/**
          * **A linha de baixo existe sempre**, mesmo vazia: é o que impede o braço de pular quando a
          * revelação ou o botão de sugestão aparecem. Reservar o lugar custa 20 px e vale o braço
          * parado — ele relatou o pulo como incômodo no mesmo dia.
          */}
        <div className="row linha-depois" style={{ justifyContent: 'center' }}>
          {podeSugerir && <Btn small tone="ghost" onClick={pedirSugestao} disabled={semMais}>{t('scaleOnInstrument.suggest')}</Btn>}
          {semMais && <span className="muted" style={{ fontSize: 13 }}>{t('scaleOnInstrument.noMoreSuggestions')}</span>}
          {emFocoNoBraco && phase === 'wrong' && (
            <span className="muted" style={{ fontSize: 13 }}>{t('player.answer')} <b>{q.reveal}</b></span>
          )}
          {/* Sem nada a mostrar, a linha segura a própria altura com um espaço. */}
          {!podeSugerir && !semMais && !(emFocoNoBraco && phase === 'wrong') && <span style={{ visibility: 'hidden' }}>&nbsp;</span>}
        </div>
        {acoes}
      </div>
    );
  }
  if (sf.kind === 'staff') {
    const e = q.expected;
    /**
     * A nota certa, para a revelação.
     *
     * Era só o caso `spelled` com oitava — e o Paulo relatou o furo em 13/11: *"não está aparecendo
     * a posição certa. eu estou errando tudo e só aparece um vermelho onde cliquei."* Quando o
     * exercício pergunta por ALTURA (é o caso do `ouvido-tecla` respondendo na pauta), o gabarito é
     * `pitch`, e aí nada era desenhado: a pessoa errava sem nunca ver o que era.
     */
    const certa: Note | null = e.kind === 'spelled' && e.oct !== undefined
      ? { letter: mod(e.letter, 7) as 0, acc: e.acc, oct: e.oct }
      : e.kind === 'pitch' ? notaDeAltura(e.midi) : null;
    const minha = picked ? fromStep(Number(picked.split(':')[0]), Number(picked.split(':')[1])) : null;
    const mesmaNota = !!minha && !!certa && minha.letter === certa.letter && minha.acc === certa.acc && minha.oct === certa.oct;
    /**
     * Três defeitos que o Paulo relatou nesta tela, em 09/11/2026:
     *
     * 1. **"muda de tamanho quando clicamos"** — a pauta era desenhada com ZERO colunas antes da
     *    resposta e uma depois, e a largura dela vem do número de colunas. Agora há sempre uma
     *    coluna, vazia enquanto ninguém respondeu, e a largura não muda mais;
     * 2. **"grande demais"** — a coluna media 90 de largura, contra 44 a 64 da pauta de leitura;
     * 3. **"não diferencia a resposta que clicamos da resposta certa"** — as duas iam para a mesma
     *    coluna sem cor nenhuma, e viravam duas cabeças de nota empilhadas, indistinguíveis.
     *    `StaffNote.color` já existia e ninguém usava. Agora a errada sai na cor de erro e a certa
     *    na de acerto; quando acerta, uma nota só, na cor de acerto.
     */
    const notas: { note: Note; color?: string }[] = [];
    if (minha) notas.push({ note: minha, color: phase === 'ask' ? undefined : mesmaNota ? 'var(--ok)' : 'var(--err)' });
    if (phase === 'wrong' && certa && !mesmaNota) notas.push({ note: certa, color: 'var(--ok)' });
    /**
     * Acumulando, o que já foi escrito aparece na pauta: **empilhado** numa coluna quando é acorde,
     * **uma coluna por nota** quando é escala ou melodia. Sem a distinção, um acorde sairia como
     * arpejo e uma escala como cacho.
     */
    const escritas = acumula
      ? juntadas.map(j => ({ note: notaDeAltura(j.m), color: phase === 'ask' ? undefined : phase === 'right' ? 'var(--ok)' : 'var(--err)' }))
      : [];
    const colunasEscritas = sf.empilhar ? (escritas.length ? [{ notes: escritas }] : []) : escritas.map(n => ({ notes: [n] }));
    /** Errando, a resposta certa aparece ao lado, para a pessoa ver o que era. */
    const colunasCertas = acumula && phase === 'wrong' && q.expected.kind === 'contorno'
      ? (sf.empilhar
        ? [{ notes: q.expected.midis.map(m => ({ note: notaDeAltura(m), color: 'var(--ok)' })) }]
        : [...q.expected.midis].sort((a, b) => a - b).map(m => ({ notes: [{ note: notaDeAltura(m), color: 'var(--ok)' }] })))
      : [];
    return (
      <div className="stage">
        {fb}
        <div className="prompt">{q.prompt}</div>
        {ouvir}
        <Staff clef={sf.clef} fifths={sf.fifths} colWidth={64} ghostAcc={acc}
          /**
           * O apoio ganha **coluna própria, antes da resposta**: na pauta duas notas na mesma coluna
           * seriam um acorde, e a referência não é parte da resposta. Lado a lado, lê-se "daqui para
           * aquela", que é o que o exercício pede.
           */
          columns={acumula
            ? [...colunasEscritas, ...colunasCertas]
            : [
              ...(sf.apoio?.midis ?? []).map(m => ({ notes: [{ note: notaDeAltura(m), color: 'var(--accent-quiet)' }] })),
              { notes: notas },
            ]}
          /**
           * O acidente da resposta: o que a pessoa escolheu à mão (`acc`), ou — se ela não escolheu
           * nenhum — **o que a armadura manda** (`fifths`). Em Sol maior, clicar a linha do fá dá
           * Fá♯ sem precisar ligar sustenido, que era a queixa do Paulo em 12/11.
           */
          onPick={phase === 'ask' ? s => {
            const daArmadura = sf.fifths === undefined ? 0 : keyAccidentals(sf.fifths)[mod(s, 7)] ?? 0;
            const a = acc !== 0 ? acc : daArmadura;
            const nota = { letter: mod(s, 7) as 0, acc: a, oct: Math.floor(s / 7) };
            /**
             * ⚠️ **A pauta também ACUMULA desde 25/11.**
             *
             * Ela enviava sempre na primeira nota, ignorando `Surface.quantas` — e isso quebrava
             * calado tudo que pede VÁRIAS notas escritas: o `ouvido-acorde` desenhando na pauta
             * declarava `quantas` e `contorno` desde 12/11 e **nunca pôde acertar**, porque a
             * resposta saía com uma nota só. Achei montando o escrever acorde/escala na pauta, que
             * ele pediu ao ver a assimetria das famílias.
             */
            if (acumula) tocar({ m: midi(nota) });
            else onAnswer({ kind: 'spelled', letter: nota.letter, acc: a, oct: nota.oct }, `${s}:${a}`);
          } : undefined} />
        <div className="hint">{phase === 'wrong' && notas.length > 1 ? t('player.staffYoursAndRight') : t('player.tapStaff')}</div>
        {acoes}
      </div>
    );
  }

  return (
    <div className={`stage ${v.kind === 'staff' ? '' : 'dark'}`}>
      {fb}
      {isText ? <div className="prompt text">{q.prompt}</div> : <div className="prompt">{q.prompt}</div>}
      {v.kind === 'staff' && <Staff clef={v.clef} fifths={v.fifths} columns={v.columns.map(c => ({ notes: c.map(n => ({ note: n })) }))} colWidth={v.columns.length > 4 ? 44 : 64} />}
      {v.kind === 'keyboard' && (
        v.animar
          ? <Keyboard lo={v.lo} hi={v.hi} naming={naming}
              marks={Object.fromEntries(v.marks.slice(0, seq.ate + 1).map((m, i) => [m, i === seq.ate ? 'var(--mu)' : 'var(--accent-quiet)']))}
              marcasComTexto={seq.semMovimento ? Object.fromEntries(v.marks.map((m, i) => [m, String(i + 1)])) : {}} />
          : <Keyboard lo={v.lo} hi={v.hi} naming={naming}
              marks={Object.fromEntries(v.marks.map(m => [m, v.marcasFracas?.includes(m) ? 'var(--accent-quiet)' : 'var(--mu)']))}
              marcasComTexto={v.rotulos ?? {}} />
      )}
      {v.kind === 'fretboard' && (
        v.animar
          ? <Fretboard tuning={v.tuning} from={v.from} to={v.to} muted={v.muted} naming={naming}
              marks={v.marks.slice(0, seq.ate + 1).map((mk, i) => ({
                ...mk,
                color: i === seq.ate ? 'var(--mu)' : 'var(--accent-quiet)',
                // Sem movimento, a ordem vira número na própria marca.
                label: seq.semMovimento ? String(i + 1) : mk.label,
              }))} />
          : <Fretboard tuning={v.tuning} from={v.from} to={v.to} marks={v.marks} muted={v.muted} naming={naming} />
      )}
      {/* Ver de novo: a animação roda uma vez, e audiar costuma pedir mais de uma olhada. */}
      {animando && !seq.semMovimento && (
        <div className="row" style={{ marginTop: 10 }}>
          <Btn small tone="ghost" onClick={seq.recomecar}>{t('player.verDeNovo')}</Btn>
        </div>
      )}
      {v.kind === 'ear' && <><Listen playing={playing} heard={heard} onPlay={onPlay} partes={q.sound?.partes} onPlayParte={onPlayParte} />{v.hint && <div className="hint">{v.hint}</div>}</>}
      {/**
        * **Os pedaços também fora do visual de ouvido**, e isto conserta um defeito que o Paulo
        * relatou em 12/11: *"em nota na pauta, em audiar, não tem botão pra tocar o contexto. nem
        * pra ouvir a resposta"*.
        *
        * Ele estava certo, e o próprio comentário de `autoavaliacao` assumia um botão que não
        * existia — *"o gabarito mora em `sound.partes` e é tocado pelo botão de pedaço"*. Só que o
        * `Listen` só renderizava com `visual.kind === 'ear'`, e nas quatro direções `audiar` o
        * visual é a pauta ou o braço: a nota está ESCRITA, e o som é o que se confere depois.
        *
        * A condição é `partes`, não a superfície: pedaços são opt-in do item (ver `SoundContent`),
        * então quem os declara quer os botões, e nenhuma outra tela ganha controle que não pediu.
        *
        * ⚠️ **Depois do desenho, e não antes** — o Paulo relatou em 13/11 que eles ficavam *"meio
        * por cima do teclado, numa posicao estranha"*. Estavam renderizando entre o enunciado e o
        * teclado, o que empurrava o desenho para baixo e punha o controle no meio da leitura.
        * Audiando, o gesto é **olhar primeiro, ouvir depois**: a ordem na tela é a ordem do gesto.
        */}
      {v.kind !== 'ear' && !!q.sound?.partes?.length && (
        <Listen playing={playing} heard={heard} onPlay={onPlay} partes={q.sound.partes} onPlayParte={onPlayParte} semBotaoGrande />
      )}
      {/**
        * **A autoavaliação fica aqui, junto do botão que a libera** — conserto do que o Paulo
        * relatou em 15/11: *"está contraintuitivo o lugar das respostas de como foi"*.
        *
        * Ela renderizava na área de resposta, **fora** do palco: medido na tela, sobravam 65 px de
        * vazio entre o botão "ouvir a resposta" e a linha que mandava ouvi-lo. Clicava-se em cima e
        * o julgamento aparecia embaixo, separado do gesto que o habilita.
        *
        * O fluxo é ouvir o acorde → cantar → ouvir a resposta → julgar, e os dois últimos passos
        * agora ficam no mesmo bloco. Vale para **todo** item de audiar: `melodia-de-ouvido` e o
        * `ouvido-acorde` escrito ganham a mesma vizinhança.
        */}
      {q.surface.kind === 'autoavaliacao' && (
        <AutoAvaliacao phase={phase} onAnswer={onAnswer} ouviuAResposta={ouviuAResposta}
          temRevelacao={temRevelacao} viuARevelacao={viuARevelacao} aoVerRevelacao={aoVerRevelacao} />
      )}
      {/**
        * **O cartão**, pela mesma razão e no mesmo lugar: virar e avançar são o gesto, e o gesto
        * mora junto do que se vê. Ver `Surface.cartao` — aqui não há julgamento nenhum.
        */}
      {q.surface.kind === 'cartao' && (
        <Cartao virado={!!viuARevelacao} aoVirar={aoVerRevelacao} aoAvancar={aoAvancarCartao} />
      )}
    </div>
  );
}

/**
 * **O que soou, no teclado, depois de responder.**
 *
 * Pedido dele em 26/11, para a Tônica de ouvido e depois para os dois irmãos: *"poder ver os
 * voicings do piano (além de ler o nome do acorde) depois de ver a resposta. e poder conferir o som
 * de cada tecla, pra saber onde se confundiu."*
 *
 * ⚠️ **Só as teclas que soaram respondem ao toque** — decisão dele, contra a minha sugestão de
 * deixar o teclado inteiro tocável: *"só é tocável as notas do acorde, que são justamente as que
 * usuário se confunde"*.
 *
 * A fundamental vem em acento e as outras em tinta fraca: num exercício que pergunta a fundamental,
 * ver qual das teclas ela é faz parte da resposta.
 */
function RevelacaoVisual({ r, naming, onTocar }: { r: Revelacao; naming: Naming; onTocar: (m: number) => void }) {
  const t = useT();
  if (r.kind === 'ritmo') {
    return (
      <div className="revelacao-visual">
        <span className="eyebrow">{t('player.revealRhythm')}</span>
        <RhythmScore exercise={r.exercise} />
      </div>
    );
  }
  /**
   * **Tudo que soou vai em acento cheio**, e a fundamental se distingue pelo **nome escrito na
   * tecla**. Medi as três tentativas anteriores em 26/11, nos dois temas: um segundo tom para as
   * outras notas não existe nesta paleta — `--accent-quiet` numa tecla branca do tema escuro lê como
   * tecla preta (e clareado vira 1,27:1, invisível), e numa preta é 1,1:1. O nome não depende de
   * tom nenhum, e ainda diz mais do que uma cor diria. Quem grafa o nome é o item, pela tonalidade.
   */
  const marks = Object.fromEntries(r.notas.map(m => [m, 'var(--accent)']));
  const tocaveis = new Set(r.notas);
  return (
    <div className="revelacao-visual">
      <span className="eyebrow">{t('player.revealKeys')}</span>
      <Keyboard lo={r.lo} hi={r.hi} marks={marks} marcasComTexto={r.rotulos ?? {}} naming={naming} label={t('player.revealKeys')}
        onPress={m => tocaveis.has(m) && onTocar(m)} />
    </div>
  );
}

function Listen({ playing, heard, onPlay, partes, onPlayParte, semBotaoGrande }: {
  playing: boolean; heard: boolean; onPlay: () => void;
  partes?: ParteDoSom[]; onPlayParte?: (p: ParteDoSom) => void;
  /**
   * Esconde o botão grande de "ouvir tudo", deixando só os pedaços.
   *
   * É o caso do `audiar`: o estímulo é a nota ESCRITA, e o botão grande tocaria o contexto como se
   * fosse a pergunta. Ali os dois pedaços — contexto e resposta — são o que existe para ouvir, e
   * cada um é uma escolha diferente de quem estuda.
   */
  semBotaoGrande?: boolean;
}) {
  const t = useT();
  return (
    <>
      {!semBotaoGrande && <>
        <button type="button" className={`listen ${playing ? 'playing' : ''}`} onClick={onPlay} aria-label={t(heard ? 'player.listenAgain' : 'player.listen')}><PlayIcon /></button>
        <div className="hint">{t(heard ? 'player.hintAgain' : 'player.hintFirst')}</div>
      </>}
      {/* Os pedaços só aparecem onde o item os declarou — ver `SoundContent.partes`. Ficam abaixo
          do botão grande e menores que ele: repetir tudo continua sendo o gesto principal. O rótulo
          em cima entrou com o pedido do Paulo de deixá-los mais visíveis: sem ele, botões soltos
          embaixo do principal não dizem o que fazem. */}
      {partes && partes.length > 0 && onPlayParte && (
        <div className="listen-partes" role="group" aria-label={t('player.parts')}>
          <span className="eyebrow">{t('player.parts')}</span>
          <div className="partes-fila">
            {partes.map(p => (
              <button key={p.id} type="button" className="listen-parte" onClick={() => onPlayParte(p)}>{p.label}</button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

// ---------------- área de resposta ----------------
/**
 * **O mapa do braço**: as posições do arpejo no braço, uma destacada, e os nomes em botões.
 *
 * O estado de dentro do arpejo vive aqui, e não no Player, e a razão é o fluxo que o Paulo
 * desenhou: **uma pergunta é o arpejo inteiro**, mas a pessoa responde nota por nota e recebe
 * resposta imediata a cada uma. O Player só precisa saber do fim — se tudo foi nomeado, a pergunta
 * é um acerto. Pôr `acertadas` no Player faria o placar contar quatro perguntas onde há uma.
 *
 * Erro não avança: a posição fica, o botão pisca vermelho, nada soa. É o que o exercício pede —
 * pular a nota errada ensinaria a desistir, e o braço inteiro está à vista para contar as casas.
 */
function MapaArea({ sf, phase, naming, onAnswer, onTocarGrupos, placar, montada, confirmada, aoConsumir }: {
  sf: Extract<Surface, { kind: 'mapa' }>;
  phase: Phase; naming: 'pt' | 'en'; onAnswer: Submit;
  onTocarGrupos: (g: number[][]) => void;
  placar: { correct: number; total: number; seguidas: number };
  /** O que o teclado físico está montando, e o que ele confirmou — ver `montada` no Player. */
  montada?: { letter: number; acc: number } | null;
  confirmada?: { letter: number; acc: number } | null;
  aoConsumir?: () => void;
}) {
  const t = useT();
  /**
   * **O modo de foco**, decidido com o Paulo em 13/11 e medido antes: o Player pede 951 px de altura
   * e um celular deitado oferece 375. Braço (139) + fileira de botões (~56) + a linha fina (~32) são
   * 227 px e cabem; o que não cabe é a moldura — cabeçalho, placar, pé e navegação somam 306.
   *
   * Então abaixo de 480 px de altura a moldura sai e o placar vem para a linha fina. Acima disso
   * nada muda: no desktop o exercício é o mesmo, com a navegação no lugar. **A tela manda, não o
   * rótulo do aparelho** — é o que evita um item que se comporta diferente "porque é celular".
   */
  const tela = useTela();
  const emFoco = !tela.cabeAMoldura;
  useFocoDeTela(emFoco);
  /**
   * O lembrete do solfejo abre na entrada e depois fica atrás de um ícone (decisão de 13/11): uma
   * frase fixa ocupando linha permanente em 375 px é caro, e lembrete que está sempre lá não é lido.
   */
  const [lembrete, setLembrete] = useState(true);
  const [acertadas, setAcertadas] = useState(0);
  const [errado, setErrado] = useState<string | null>(null);
  /** O verde do acerto, pedido dele em 13/11: o certo também sinaliza, não só o errado. */
  const [acertou, setAcertou] = useState<string | null>(null);
  /**
   * Os avisos de cor duram 420 ms, e os temporizadores são **limpos ao sair**.
   *
   * Sem isto, responder e girar o celular (ou sair do exercício) deixava um `setState` marcado para
   * um componente que não existe mais. No React não é erro visível, mas é vazamento — e aqui o giro
   * de tela é parte do uso normal, não um caso de borda.
   */
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  const aviso = (fn: () => void) => { timers.current.push(window.setTimeout(fn, 420)); };
  const alvo = sf.posicoes[acertadas];
  /**
   * **Pergunta nova reinicia o progresso — e a identidade é o OBJETO, não as posições.**
   *
   * A primeira versão comparava a lista de casas, e isso travava o exercício num caso que a
   * revisão antes do deploy encontrou: se o sorteio devolvesse **as mesmas posições** duas vezes
   * seguidas, a chave não mudava, `acertadas` ficava cheio, nenhuma posição era destacada, `alvo`
   * saía `undefined` e os botões paravam de responder — tela morta.
   *
   * E repetir não é hipótese remota: o anti-eco é preferência, não garantia (ele desiste depois de
   * metade das tentativas), e com *uma nota por corda* num baixo existem só 41 desenhos.
   *
   * Comparar a identidade do objeto resolve de raiz: cada `make` produz uma superfície nova, então
   * duas perguntas iguais em conteúdo continuam sendo duas perguntas. Ajustar estado durante o
   * render é o padrão que o React documenta para isto — ele descarta o render e refaz antes de
   * pintar, então não há quadro intermediário.
   */
  const superficieAnterior = useRef(sf);
  if (superficieAnterior.current !== sf) {
    superficieAnterior.current = sf;
    setAcertadas(0);
    setErrado(null);
    setAcertou(null);
  }

  /**
   * Três intensidades da mesma cor, e elas são o exercício: **já foi** (apagado), **é esta agora**
   * (acento) e **ainda não** (fraco). As acertadas não desaparecem — a pedido de que, ao fechar, se
   * veja o desenho inteiro que acabou de ser nomeado.
   */
  /**
   * **A nota confirmada pelo teclado responde a posição em jogo.**
   *
   * A classe de altura sai de letra + acidente pela tabela diatônica, e é comparada do mesmo jeito
   * que o clique no botão — então digitar `F` `+` `Enter` vale exatamente o que clicar em "Fá♯"
   * valeria. Letra sem acidente é a natural: `F` `Enter` é Fá.
   */
  useEffect(() => {
    if (!confirmada || phase !== 'ask') return;
    const pc = mod([0, 2, 4, 5, 7, 9, 11][mod(confirmada.letter, 7)] + confirmada.acc, 12);
    responderRef.current(pc, `k:${confirmada.letter}:${confirmada.acc}`);
    aoConsumir?.();
  }, [confirmada, phase, aoConsumir]);

  const marks = sf.posicoes.map((p, i) => ({
    s: p.corda, f: p.casa,
    color: i < acertadas ? 'var(--accent-quiet)' : i === acertadas ? 'var(--mu)' : 'var(--line)',
  }));

  const responderRef = useRef<(pc: number, id: string) => void>(() => {});
  const responder = (pc: number, id: string) => {
    if (phase !== 'ask' || !alvo) return;
    if (mod(pc, 12) !== mod(alvo.pc, 12)) {
      setErrado(id);
      // o vermelho é um instante: o erro informa e sai, sem interromper o fluxo
      aviso(() => setErrado(null));
      return;
    }
    setErrado(null);
    setAcertou(id);
    aviso(() => setAcertou(null));
    const n = acertadas + 1;
    setAcertadas(n);
    if (n < sf.posicoes.length) {
      onTocarGrupos([[alvo.soa]]);
      return;
    }
    // fechou: toca a última (ou o arpejo inteiro, se o item pediu) e entrega a pergunta ao Player
    onTocarGrupos(sf.ouvirNoFim ? sf.posicoes.map(p => [p.soa]) : [[alvo.soa]]);
    // O id da resposta é a lista de posições: é o que o histórico guarda como "o que foi clicado".
    onAnswer({ kind: 'pitches', midis: sf.posicoes.map(p => p.midi) }, sf.posicoes.map(p => `${p.corda}.${p.casa}`).join(','));
  };
  responderRef.current = responder;

  /**
   * **Vire o celular** — e só aparece onde girar resolve: aparelho de toque, em retrato.
   *
   * Numa janela de desktop estreita não há o que girar, então não se pede nada: o braço desenha
   * menor e a pessoa redimensiona se quiser. O Paulo pegou essa confusão quando eu havia amarrado as
   * duas coisas ao mesmo número — *"isso significa que no computador vai pedir para rotacionar a
   * tela? Porque isso soa meio difícil"*.
   *
   * O arpejo **não se perde**: este retorno mostra outra coisa, não remonta o componente, então ao
   * voltar à horizontal a posição destacada é a mesma. Girar é acidente de bolso, não resposta errada.
   */
  if (!tela.cabeOBraco && tela.giravelAgora) {
    return (
      <div className="stage dark mapa mapa-gire" role="status">
        <svg viewBox="0 0 48 48" aria-hidden="true" className="mapa-gire-icone">
          <rect x="17" y="6" width="14" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path d="M10,36 a14,14 0 0 0 28,0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M34,32 l4,4 l-4,4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p>{t('player.mapaGire')}</p>
      </div>
    );
  }

  return (
    <div className={`stage dark mapa ${emFoco ? 'em-foco' : ''}`}>
      <div className="mapa-linha">
        {/* O campo em vigor: no foco, a única pista de que graus se trata. */}
        {sf.rotulo && <span className="mapa-campo">{sf.rotulo}</span>}
        <span className="mapa-progresso" aria-label={t('player.mapaProgresso', { feitas: String(acertadas), total: String(sf.posicoes.length) })}>
          {sf.posicoes.map((_, i) => <i key={i} className={i < acertadas ? 'feito' : i === acertadas ? 'agora' : ''} />)}
        </span>
        {/* O placar só entra no foco, onde a moldura do app (que o mostra) desapareceu. */}
        {emFoco && <span className="mapa-placar">{placar.correct}/{placar.total}</span>}
        <button type="button" className="mapa-dica" onClick={() => setLembrete(v => !v)}
          aria-label={t('player.mapaSolfeje')} aria-expanded={lembrete}>♪</button>
      </div>
      {/**
        * **O eco do teclado físico**: o que está montado, antes de valer.
        *
        * Ele pediu isto em 12/11, para a superfície `letters`: *"cuidar pra ficar claro na tela qual
        * resposta foi recebida, pra não deixar dúvidas"*. Vale igual aqui — sem o eco, digitar `F`
        * e esquecer o `+` daria um erro que a pessoa não entenderia.
        */}
      {montada && phase === 'ask' && (
        <div className="mapa-montada" role="status">
          <b>{noteName({ letter: mod(montada.letter, 7) as 0, acc: montada.acc }, naming)}</b>
          <span className="muted">{t('player.montadaDica')}</span>
        </div>
      )}
      {lembrete && (
        <p className="mapa-lembrete" role="note">
          {t('player.mapaSolfeje')}
          <button type="button" className="btn small ghost" onClick={() => setLembrete(false)}>{t('common.continue')}</button>
        </p>
      )}
      <Fretboard tuning={sf.tuning} from={sf.from} to={sf.to} marks={marks} naming={naming} foco={sf.foco} />
      <div className="answers mapa-nomes">
        {sf.opcoes.map(o => {
          const pc = Number(o.id);
          return (
            <button key={o.id} type="button" className={`ans compact ${errado === o.id ? 'wrong' : acertou === o.id ? 'right' : ''}`}
              disabled={phase !== 'ask'} onClick={() => responder(pc, o.id)}>
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * **O cartão**: "Ver a resposta" de um lado, "Próxima" do outro. Nada de julgamento — ver
 * `Surface.cartao` e o pedido do Paulo em 18/12.
 *
 * São dois botões e não um: virar e avançar são gestos diferentes, e emendá-los num só tiraria o
 * tempo que o exercício existe para dar — conferir nota por nota depois de virar.
 */
function Cartao({ virado, aoVirar, aoAvancar }: { virado: boolean; aoVirar?: () => void; aoAvancar?: () => void }) {
  const t = useT();
  return (
    <div className="row" style={{ marginTop: 12 }}>
      {virado
        ? <Btn onClick={() => aoAvancar?.()} tone="mu">{t('player.next')}</Btn>
        : <Btn onClick={() => aoVirar?.()} tone="mu">{t('session.verAResposta')}</Btn>}
    </div>
  );
}

/**
 * **Audiar e conferir**: não há resposta a validar, a pessoa diz como foi.
 *
 * Virou componente próprio em 15/11 para poder ficar **dentro do palco**, junto do botão que a
 * libera — o Paulo: *"está contraintuitivo o lugar das respostas de como foi"*. Antes vivia na área
 * de resposta, a 65 px de vazio do controle de ouvir.
 *
 * "Consegui" é o acerto; os outros dois contam como não-acerto para o placar da etapa, mas a
 * tentativa é gravada como `self_report`, então a análise nunca confunde isto com medição.
 */
function AutoAvaliacao({ phase, onAnswer, ouviuAResposta, temRevelacao, viuARevelacao, aoVerRevelacao }: {
  phase: Phase; onAnswer: Submit; ouviuAResposta?: boolean;
  temRevelacao?: boolean; viuARevelacao?: boolean; aoVerRevelacao?: () => void;
}) {
  const t = useT();
  const escolha = (id: 'facil' | 'esforco' | 'nao') => onAnswer({ kind: 'option', id }, id);
  if (phase !== 'ask') return <div className="answers compact" />;
  /**
   * **Os três botões só aparecem depois de ouvir a resposta** (Paulo, 13/11: *"faça com que eles
   * só apareçam depois que tu ouvir a resposta"*).
   *
   * E a razão é do exercício, não de arrumação: julgar "consegui" antes de conferir é julgar no
   * vácuo. A ordem do gesto é audiar → ouvir → julgar, e a tela segue essa ordem.
   */
  /**
   * **Conferir pode ser ver, não só ouvir.** Num item cujo gabarito é a escrita — o ritmo —, oferecer
   * "ouvir a resposta" é oferecer a própria pergunta de novo; o que revela é **ver**. Então aqui a
   * espera traz o botão que revela, e ele destrava o julgamento do mesmo jeito que ouvir destrava nos
   * itens de altura.
   */
  if (!ouviuAResposta && !viuARevelacao) {
    return (
      <div className="auto-aval-espera" role="status">
        <span className="muted">{t(temRevelacao ? 'session.verAntesDeJulgar' : 'session.ouvirAntesDeJulgar')}</span>
        {temRevelacao && <Btn small tone="mu" onClick={aoVerRevelacao}>{t('session.verAResposta')}</Btn>}
      </div>
    );
  }
  /**
   * **"Como foi?" visível, e não só como rótulo de leitor de tela.**
   *
   * Na foto que o Paulo mandou em 15/11, os três botões de julgamento tinham o mesmo peso dos dois
   * de ouvir, empilhados logo abaixo: a tela parecia uma lista de cinco ações iguais. Faltava dizer
   * que ali começa **outra coisa** — ouvir é estudo, julgar é a resposta.
   */
  return (
    <div className="auto-aval-bloco" role="group" aria-label={t('session.howWasIt')}>
      <span className="auto-aval-titulo">{t('session.howWasIt')}</span>
      <div className="answers compact auto-aval">
        <button type="button" className="ans compact" onClick={() => escolha('facil')}>{t('session.gotIt')}</button>
        <button type="button" className="ans compact" onClick={() => escolha('esforco')}>{t('session.withHelp')}</button>
        <button type="button" className="ans compact" onClick={() => escolha('nao')}>{t('session.again')}</button>
      </div>
    </div>
  );
}

function AnswerArea({ q, phase, picked, acc, setAcc, onAnswer, naming, montada }: {
  q: Question; phase: Phase; picked: string | null; acc: number; setAcc: (n: number) => void; onAnswer: Submit; naming: 'pt' | 'en';
  /** O que o teclado físico montou e ainda não foi enviado — mostrado como eco. */
  montada?: { letter: number; acc: number } | null;
}) {
  const t = useT();
  const sf = q.surface;
  const ok = (r: Response) => validate(q.expected, r);
  const state = (id: string, correct: boolean) => (phase === 'ask' ? '' : correct ? 'right' : picked === id ? 'wrong' : '');

  if (sf.kind === 'choices') {
    const rhythm = sf.options.some(o => o.rhythm || o.exercicio);
    /**
     * **Em grade, as alternativas deixam de ser uma lista e viram um mapa** — ver `GradeDeEscolhas`.
     *
     * Duas escolhas de desenho, e as duas por UX e não por gosto:
     *
     * - **o rótulo encurta** porque a coluna já diz a família: repetir "da Menor melódica" sete vezes
     *   é a parede de texto que ele relatou;
     * - **o número do atalho some**. Numerar 1 a 9 numa grade de 21 ensina a ordem errada: aqui quem
     *   orienta é a posição (coluna × linha), e um badge numérico competiria com ela. O atalho de
     *   teclado segue valendo para as nove primeiras, que é o que o teclado alcança.
     */
    if (sf.grade) {
      const porColuna = sf.grade.colunas.map(c => ({ ...c, opcoes: sf.options.filter(o => o.coluna === c.id) }));
      return (
        <div className="answers grade" style={{ gridTemplateColumns: `repeat(${porColuna.length}, minmax(0, 1fr))` }}>
          {porColuna.map(c => (
            <div className="grade-coluna" key={c.id}>
              <div className="grade-cabeca">{c.label}</div>
              {c.opcoes.map(o => (
                <button key={o.id} type="button" className={`ans compact ${state(o.id, ok(optionResponse(o)))}`}
                  disabled={phase !== 'ask'} aria-label={o.label} title={o.label}
                  onClick={() => onAnswer(optionResponse(o), o.id)}>{o.rotuloCurto ?? o.label}</button>
              ))}
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className={`answers ${sf.wide ? 'wide' : ''} ${sf.compact ? 'compact' : ''} ${rhythm ? 'rhythm' : ''}`}>
        {sf.options.map((o, i) => (
          <button key={o.id} type="button" className={`ans ${sf.compact ? 'compact' : ''} ${rhythm ? 'rhythm' : ''} ${state(o.id, ok(optionResponse(o)))}`} disabled={phase !== 'ask'} onClick={() => onAnswer(optionResponse(o), o.id)}>
            {i < 9 && <span className="k">{i + 1}</span>}
            {o.exercicio
              ? <RhythmScore exercise={o.exercicio} />
              : o.rhythm ? <RhythmLine bars={o.rhythm} label={t('player.option', { n: i + 1 })} /> : o.label}
          </button>
        ))}
      </div>
    );
  }
  // A autoavaliação mora no PALCO desde 15/11, junto do botão que a libera — ver `AutoAvaliacao`.
  if (sf.kind === 'autoavaliacao') return null;
  // O cartão também: virar e avançar ficam junto do que se vê, não a 65 px dele.
  if (sf.kind === 'cartao') return null;

  if (sf.kind === 'sequence') {
    return <SequenceArea sf={sf} q={q} phase={phase} picked={picked} onAnswer={onAnswer} />;
  }
  const accRow = (allowed: boolean) => allowed && (
    <div className="accrow" role="group" aria-label={t('player.accidental')}>
      {[[-1, '♭'], [0, '♮'], [1, '♯']].map(([v, l]) => <Chip key={v} on={acc === v} onClick={() => setAcc(Number(v))}>{l}</Chip>)}
    </div>
  );
  if (sf.kind === 'letters') {
    // na revelação, a letra certa aparece com o acidente certo
    const revealAcc = q.expected.kind === 'spelled' ? q.expected.acc : acc;
    return (
      <div>
        {accRow(sf.accidentals)}
        {/**
          * O eco do teclado físico: o que está montado, grande, antes de valer. Ele pediu em 12/11
          * *"cuidar pra ficar claro na tela qual resposta foi recebida, pra não deixar dúvidas"* —
          * então o estado parcial é visível, e diz o que falta fazer para enviar.
          */}
        {montada && phase === 'ask' && (
          <div className="montada" role="status">
            <b>{noteName({ letter: montada.letter as 0, acc: montada.acc }, naming)}</b>
            <span className="muted">{t('player.montadaDica')}</span>
          </div>
        )}
        <div className="letters">
          {[0, 1, 2, 3, 4, 5, 6].map(l => {
            const right = ok({ kind: 'spelled', letter: l, acc: revealAcc });
            const noTeclado = montada?.letter === l && phase === 'ask';
            return (
              <button key={l} type="button" className={`ans ${noTeclado ? 'montando' : ''} ${phase === 'ask' ? '' : right ? 'right' : picked?.startsWith(`${l}:`) ? 'wrong' : ''}`}
                disabled={phase !== 'ask'} onClick={() => onAnswer({ kind: 'spelled', letter: l, acc }, `${l}:${acc}`)}>
                {noteName({ letter: l as 0, acc: noTeclado ? montada.acc : phase !== 'ask' && right ? revealAcc : acc }, naming)}
                <span className="k">{'CDEFGAB'[l]}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  if (sf.kind === 'staff') return <div>{accRow(sf.accidentals)}</div>;
  return null;
}

// ---------------- personalizar ----------------
/**
 * O painel de ajustes de um item. **Exportado desde 09/12** para o mãos livres poder abrir o painel
 * de uma fonte da mesa — escrever um segundo renderizador de ajustes seria a mesma duplicação que a
 * regra do projeto proíbe nos motores, só que em tela.
 */
export function SettingsPanel({ def, ctx, values, onChange, onPreset, antes, depois, onReset }: { def: SeriesItem; ctx: Ctx; values: Record<string, SettingValue>; onChange: (v: Record<string, SettingValue>) => void; onPreset: (p: NonNullable<SeriesItem['presets']>[number]) => void; antes?: ReactNode; depois?: ReactNode; onReset: () => void }) {
  const t = useT();
  /**
   * O atalho acende quando **clicar nele não mudaria nada** — e isso é o que ele governa, não tudo
   * o que ele declara (ver `chavesDisputadas`). Comparar tudo deixava nenhum atalho aceso logo
   * depois de clicar em um: os quatro do mapa declaram `campo: maior`, então em fá menor harmônica
   * o atalho que acabou de ser aplicado aparecia apagado, como se não tivesse pegado.
   *
   * A tonalidade continua fora da conta: entra na identidade do atalho só onde os atalhos
   * discordam dela, e nesse caso compará-la pediria a camada resolvida, que o painel não tem.
   */
  const base = useMemo(() => ({ ...def.defaults, ...(def.defaultsDo?.(ctx) ?? {}) }), [def, ctx]);
  const visiveis = def.settings(ctx).filter(s => s.quando?.(values) ?? true);
  const destacados = visiveis.filter(s => s.destaque);
  const comuns = visiveis.filter(s => !s.destaque);
  /** Um campo comum do painel — o mesmo desenho de sempre, agora nomeado para caber nos dois lugares. */
  const campo = (s: Setting) => (
        <div className="field" key={s.id}>
      <span>{s.label}</span>
      {/* O aviso de que o valor escolhido não é o que vale — ver `Setting.aviso`. */}
      {s.aviso?.(values) && <span className="hint">{s.aviso(values)}</span>}
      {s.type === 'toggle' && (
        <label className="switch"><input type="checkbox" id={`set-${def.id}-${s.id}`} checked={!!values[s.id]} onChange={e => onChange({ ...values, [s.id]: e.target.checked })} />{t(values[s.id] ? 'common.yes' : 'common.no')}</label>
      )}
      {s.type === 'single' && (
        // `opcoesDe` manda quando existe: é o recorte que faz sentido com as outras escolhas.
        <div className="row">{(s.opcoesDe?.(values) ?? s.options ?? []).map(o => <Chip key={o.id} on={values[s.id] === o.id} onClick={() => onChange({ ...values, [s.id]: o.id })}>{o.label}</Chip>)}</div>
      )}
      {s.type === 'multi' && (
        <div className={`row ${s.justify ? 'row-justify' : ''}`}>{(s.opcoesDe?.(values) ?? s.options ?? []).map(o => {
          const cur = (values[s.id] as string[]) ?? [];
          const on = cur.includes(o.id);
          return <Chip key={o.id} on={on} onClick={() => {
            const nextV = on ? cur.filter(x => x !== o.id) : [...cur, o.id];
            // Lista vazia só onde o item declarou que vazio é estado legítimo (`podeVazio`).
            if (nextV.length || s.podeVazio) onChange({ ...values, [s.id]: nextV });
          }}>{o.label}</Chip>;
        })}</div>
      )}
      {s.type === 'range' && (() => {
        const v = Number(values[s.id] ?? s.min ?? 0);
        return (
          <div className="row">
            <input className="range" type="range" style={{ maxWidth: 240 }} id={`set-${def.id}-${s.id}`} aria-label={s.label}
              min={s.min} max={s.max} step={s.step} value={v} onChange={e => onChange({ ...values, [s.id]: Number(e.target.value) })} />
            <span className="num">{s.format ? s.format(v) : v}</span>
          </div>
        );
      })()}
    </div>
  );
  return (
    <div className="settings">
      {/* Atalhos nomeados pelo CONTEÚDO, nunca por nível (decisão 100) */}
      {def.presets?.length ? (
        <div className="field" style={{ display: 'grid', gap: 8 }}>
          <span>{t('presets.title')}</span>
          <div className="row">
            {def.presets.map(p => {
              return <Chip key={p.id} on={atalhoEmVigor(def, p, values, base, ctx.params)} onClick={() => onPreset(p)}>{t(p.nome)}</Chip>;
            })}
          </div>
        </div>
      ) : null}
      {antes}
      {/**
        * **O controle de destaque vem primeiro, em cartões, e o resto recolhe** — ver
        * `Setting.destaque`. É a proposta C, escolhida por ele em 17/12, e **só vale para o item que
        * declara**: sem destaque, este painel é exatamente o de antes.
        */}
      {destacados.map(s => (
        <div className="field destaque" key={s.id}>
          <span>{s.label}</span>
          <div className="cartoes">
            {(s.opcoesDe?.(values) ?? s.options ?? []).map(o => (
              <button key={o.id} type="button" className={`cartao ${values[s.id] === o.id ? 'on' : ''}`}
                aria-pressed={values[s.id] === o.id} onClick={() => onChange({ ...values, [s.id]: o.id })}>
                {o.figura ? <FiguraDaOpcao nome={o.figura} /> : null}
                <b>{o.label}</b>
                {o.apoio ? <span>{o.apoio}</span> : null}
              </button>
            ))}
          </div>
        </div>
      ))}
      {destacados.length && comuns.length
        ? <details className="mais-ajustes"><summary>{t('player.moreSettings')}</summary>{comuns.map(campo)}</details>
        : comuns.map(campo)}
      {depois}
      {/* UM botão só: antes o painel de prática trazia o seu, e apareciam dois lado a lado. */}
      <div className="row"><Btn small tone="ghost" onClick={onReset}>{t('player.resetDefaults')}</Btn></div>
    </div>
  );
}

/**
 * **O desenho de cada direção**: um círculo (a nota) sobre duas barras (o acorde), e o que está
 * **aceso é o que você tem de descobrir de ouvido**.
 *
 * O item nomeia a figura, a tela a desenha — o mesmo contrato da revelação. Tintas por token, porque
 * o painel é claro nos dois temas.
 */
function FiguraDaOpcao({ nome }: { nome: NonNullable<SettingOption['figura']> }) {
  const nota = nome !== 'acorde-sob-nota' ? 'var(--accent)' : 'var(--rule-strong)';
  const acorde = nome !== 'nota-sobre-acorde' ? 'var(--accent)' : 'var(--rule-strong)';
  return (
    <svg width="34" height="30" viewBox="0 0 34 30" aria-hidden="true">
      <circle cx="17" cy="7" r="5" fill={nota} />
      <rect x="5" y="19" width="24" height="4" rx="2" fill={acorde} />
      <rect x="5" y="25" width="24" height="4" rx="2" fill={acorde} />
    </svg>
  );
}

/**
 * Montar a resposta escolhendo entre **todas** as opções, em ordem.
 *
 * O estado parcial mora aqui, e a chave do componente é a pergunta: trocar de pergunta desmonta o
 * componente e zera a montagem, sem efeito nenhum para limpar. Nada é enviado antes de a sequência
 * estar cheia — meia resposta não é resposta, e enviar sozinho ao completar tiraria da pessoa a
 * chance de corrigir o último toque.
 */
function SequenceArea({ sf, q, phase, picked, onAnswer }: {
  sf: Extract<Surface, { kind: 'sequence' }>; q: Question; phase: Phase; picked: string | null; onAnswer: Submit;
}) {
  const t = useT();
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  /**
   * **A sequência zera a cada pergunta nova** — e não zerava.
   *
   * Defeito achado medindo os modos novos em 20/11, mas ele é antigo: este componente não remonta
   * entre perguntas, então o que a pessoa escolheu na anterior continuava nas casas da seguinte. Em
   * `ouvido-celulas` e em `reconhecer-padroes-escala`, que já respondiam por sequência, a pergunta
   * nova nascia meio respondida.
   *
   * `q` é objeto novo a cada `make()`, então a identidade dele é o sinal certo: muda a pergunta,
   * limpa as casas.
   */
  useEffect(() => { setEscolhidos([]); }, [q]);
  const sep = sf.separador ?? ' ';
  /**
   * **Com `passos`, cada passo tem a sua paleta e o seu rótulo** — e o comprimento sai deles.
   * Sem `passos`, tudo segue como antes: uma paleta só, repetida.
   */
  const passos = sf.passos;
  const quantos = passos ? passos.length : sf.comprimento;
  const cheia = escolhidos.length >= quantos;
  const paleta = passos ? (passos[Math.min(escolhidos.length, passos.length - 1)]?.options ?? []) : sf.options;
  const porId = new Map([...sf.options, ...(passos?.flatMap(p => p.options) ?? [])].map(o => [o.id, o]));
  const rotulo = (id: string) => porId.get(id)?.label ?? id;
  const certa = q.expected.kind === 'option' ? q.expected.id : '';

  return (
    <div className="sequencia">
      {/* As casas: o que já foi escolhido e o que falta. Mostrar as vazias é o que diz quantas
          notas a pessoa tem de informar sem precisar de texto explicando. */}
      <div className="seq-casas" role="status" aria-label={t('player.sequenceSoFar')}>
        {Array.from({ length: quantos }, (_, i) => (
          /* Com passos, a casa vazia leva o rótulo do passo: ela deixa de ser um buraco e vira a
             pergunta ("que acorde?"), que é o que o modo do par precisa dizer sem texto à parte. */
          <span key={i} className={`seq-casa ${escolhidos[i] ? 'cheia' : ''} ${!escolhidos[i] && passos ? 'rotulada' : ''}`}>
            {escolhidos[i] ? rotulo(escolhidos[i]) : (passos?.[i]?.label ?? '')}
          </span>
        ))}
      </div>

      {phase === 'ask' ? (
        <>
          <div className="answers compact seq-paleta">
            {paleta.map(o => (
              <button key={o.id} type="button" className={`ans compact ${o.exercicio ? 'rhythm' : ''}`} disabled={cheia}
                aria-label={o.label}
                onClick={() => setEscolhidos(v => (v.length >= quantos ? v : [...v, o.id]))}>
                {/* Paleta de ritmo mostra o ritmo. O nome fica no rótulo acessível: quem monta um
                    ritmo escolhe pela figura, não por ler "colcheia pontuada e semicolcheia". */}
                {o.exercicio ? <RhythmScore exercise={o.exercicio} /> : o.label}
              </button>
            ))}
          </div>
          <div className="row seq-acoes">
            <Btn small tone="ghost" disabled={!escolhidos.length} onClick={() => setEscolhidos(v => v.slice(0, -1))}>{t('player.undoLast')}</Btn>
            <Btn disabled={!cheia} onClick={() => onAnswer({ kind: 'option', id: escolhidos.join(sep) }, escolhidos.join(sep))}>{t('player.submitAnswer')}</Btn>
          </div>
        </>
      ) : (
        <div className="seq-conferido">
          <span className={picked === certa ? 'right' : 'wrong'}>{picked?.split(sep).map(rotulo).join(sep) || '—'}</span>
          {picked !== certa && <span className="right">{certa.split(sep).map(rotulo).join(sep)}</span>}
        </div>
      )}
    </div>
  );
}
