// Mãos livres: a tela que não precisa ser olhada.
//
// O ciclo é: **a pergunta soa 3 vezes → espera → diz a resposta → o som volta uma última vez.** A
// pessoa nunca responde nada, e é isso que a torna possível de fazer no bolso, no ônibus ou
// caminhando.
//
// ## Duas telas, e o Paulo escolheu uma para cada momento
//
// Propus três direções em 09/12 e ele escolheu duas, uma por momento — *"a para rodar, b para
// montar"*:
//
// - **Montar** manda na mesa: as fontes são cartões que se somam, trocam de atalho e se abrem. É o
//   momento em que a pessoa está com o dedo na tela, antes de guardar o celular.
// - **Rodando** manda o transporte: um anel diz em que ponto do passo você está, um relógio grande
//   responde "falta quanto" de longe, e três botões redondos grandes bastam para o dedo achar
//   sozinho. Os mesmos três comandos estão na tela de bloqueio.
//
// O relógio grande veio da terceira proposta, que ele não escolheu — era a melhor peça dela, e ele
// concordou em trazê-la para dentro desta.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { exerciseById } from '../catalog/catalog';
import { SettingsPanel } from '../catalog/Player';
import { globalPresentation, useGlobalParams } from '../catalog/params';
import {
  codificarFonte, duracaoDoPasso, ENTRE, fontesDosSettings, ITENS_DE_FONTE, PENSAR, proximoPasso,
  REPETICOES, sugestaoDe, type Anuncio, type Fonte, type Passo,
} from '../catalog/maos-livres';
import { isSeries, type Ctx, type SeriesItem, type SettingValue } from '../catalog/types';
import { pararTudo } from '../audio/engine';
import { playContent, resolvePresentation } from '../audio/presentation';
import { calar, falar, vozDoIdioma } from '../audio/voz';
import { calarFala, dizer, prepararFala, temFalaPropria, termosDoGabarito } from '../audio/fala';
import { abrirSessaoDeMidia, estadoDaSessao, fecharSessaoDeMidia, tituloDaSessao } from '../audio/sessao-de-midia';
import { Btn, Chip } from '../components/ui';
import { useToolLog } from './common';
import { itemText, useLocale, useNaming, useT, type MessageKey } from '../i18n';

const ANUNCIOS: { id: Anuncio; label: MessageKey }[] = [
  { id: 'ambos', label: 'handsfree.anuncioAmbos' },
  { id: 'voz', label: 'handsfree.anuncioVoz' },
  { id: 'repetir', label: 'handsfree.anuncioRepetir' },
];

/** As fases de um passo. A tela só precisa saber em qual está. */
type Fase = 'toca' | 'pensa' | 'gabarito' | 'confere';

export default function MaosLivres({ onRunning, settings }: { onRunning?: (r: boolean) => void; settings?: Record<string, SettingValue> }) {
  const t = useT();
  const naming = useNaming();
  const locale = useLocale();
  const params = useGlobalParams();

  // A configuração da etapa, quando o item vem de uma rotina. `fontesDosSettings` cuida do recuo
  // para os seis objetos antigos, que é o que mantém rotina já salva funcionando.
  const [fontes, setFontes] = useState<Fonte[]>(() => fontesDosSettings(settings));
  const num = (chave: string, padrao: number) => (typeof settings?.[chave] === 'number' ? settings[chave] as number : padrao);
  const [pensar, setPensar] = useState(() => num('pensar', PENSAR.padrao));
  const [repeticoes, setRepeticoes] = useState(() => num('repeticoes', REPETICOES.padrao));
  const [entre, setEntre] = useState(() => num('entre', ENTRE.padrao));
  const [anuncio, setAnuncio] = useState<Anuncio>(() => {
    const v = settings?.anuncio;
    return v === 'repetir' || v === 'voz' || v === 'ambos' ? v : 'ambos';
  });

  const [rodando, setRodando] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [passo, setPasso] = useState<Passo | null>(null);
  const [fase, setFase] = useState<Fase>('toca');
  const [vez, setVez] = useState(1);
  const [feitas, setFeitas] = useState(0);
  const [decorrido, setDecorrido] = useState(0);
  const [faltam, setFaltam] = useState(0);
  /** Qual fonte está com o painel aberto, por índice. `null` = nenhuma. */
  const [ajustando, setAjustando] = useState<number | null>(null);
  const [somando, setSomando] = useState(false);

  /**
   * Sem voz do idioma instalada, prometer "dita em voz alta" seria mentira — mas isso vale cada vez
   * menos: desde 08/12 a voz vem com o app (`audio/fala.ts`), e o `speechSynthesis` só entra como
   * recuo para idioma que ainda não tenha arquivos.
   */
  const [temVoz, setTemVoz] = useState(() => vozDoIdioma(locale));
  const [vozPropria, setVozPropria] = useState(false);
  useEffect(() => { void temFalaPropria(locale).then(setVozPropria); }, [locale]);
  useEffect(() => {
    if (temVoz || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const conferir = () => setTemVoz(vozDoIdioma(locale));
    window.speechSynthesis.addEventListener('voiceschanged', conferir);
    const id = window.setTimeout(conferir, 500);
    return () => { window.speechSynthesis.removeEventListener('voiceschanged', conferir); window.clearTimeout(id); };
  }, [locale, temVoz]);
  const anuncioReal: Anuncio = anuncio !== 'repetir' && !temVoz && !vozPropria ? 'repetir' : anuncio;

  useToolLog('maos-livres', 'Mãos livres', 'ouvido', rodando, {
    settings: { fontes: fontes.map(codificarFonte), pensar, repeticoes, entre, anuncio },
  });
  useEffect(() => { onRunning?.(rodando); }, [rodando, onRunning]);

  /** A pergunta no ar, para o "repetir" ter o que repetir. Em referência: quem a lê são os
   * controles do sistema, fora do ciclo de renderização. */
  const noAr = useRef<{ som: NonNullable<Passo['pergunta']['sound']>; apresentacao: ReturnType<typeof resolvePresentation> } | null>(null);
  const relogios = useRef<number[]>([]);
  const pulso = useRef<number | undefined>(undefined);

  const limpar = useCallback(() => {
    relogios.current.forEach(window.clearTimeout);
    relogios.current = [];
    if (pulso.current !== undefined) { window.clearInterval(pulso.current); pulso.current = undefined; }
  }, []);
  const depois = (ms: number, fn: () => void) => { relogios.current.push(window.setTimeout(fn, ms)); };

  useEffect(() => () => { limpar(); pararTudo(); calar(); calarFala(); fecharSessaoDeMidia(); }, [limpar]);

  /**
   * ⚠️ **Em `useMemo` de propósito.** Montado solto, `ctx` é um objeto novo a cada render, e aí todo
   * `useCallback` que depende dele se recria também — inclusive o `ciclo`. Foi assim que o anel
   * acumulou relógios: função instável é função que escapa da limpeza.
   */
  const ctx: Ctx = useMemo(() => ({ naming, conv: locale, t, params }), [naming, locale, t, params]);
  const itemDe = (id: string): SeriesItem | null => {
    const i = exerciseById[id];
    return i && isSeries(i) ? i : null;
  };

  /**
   * **O nome de uma fonte na tela**: o do exercício, e embaixo o do atalho — ou "ajustado à mão",
   * quando a pessoa mexeu. Listar doze intervalos num cartão não caberia nem ajudaria.
   */
  const nomeDaFonte = (f: Fonte) => itemText(t, f.itemId, 'title');
  const subtituloDaFonte = (f: Fonte) => {
    const item = itemDe(f.itemId);
    const atalho = item?.presets?.find(p => p.id === f.preset);
    if (atalho) return t(atalho.nome as MessageKey);
    // Uma das sugestões diz o nome dela; "ajustado à mão" só quando alguém ajustou de fato.
    const sugestao = sugestaoDe(f);
    if (sugestao) return t(`handsfree.obj_${sugestao}` as MessageKey);
    return Object.keys(f.settings).length ? t('handsfree.ajustado') : t('handsfree.comoVem');
  };

  /** A configuração com que a fonte chama o item: padrões, mais o atalho, mais o que foi mexido. */
  const settingsDaFonte = (f: Fonte): Record<string, SettingValue> => {
    const item = itemDe(f.itemId);
    if (!item) return f.settings;
    const atalho = item.presets?.find(p => p.id === f.preset);
    return { ...item.defaults, ...(atalho?.settings ?? {}), ...f.settings };
  };

  /**
   * Um ciclo. Agendado com `setTimeout` de propósito — e isso **não** contraria a regra do relógio
   * de áudio: as notas de cada pergunta são agendadas pelo relógio do áudio, dentro de
   * `playContent`. O que o `setTimeout` marca é quando começa a repetição seguinte, que é uma pausa
   * de segundos, não um evento musical.
   */
  const ciclo = useCallback(() => {
    const p = proximoPasso(fontes, (itemId, s) => {
      const item = itemDe(itemId);
      if (!item) throw new Error(`fonte sem exercício: ${itemId}`);
      return item.make(s, ctx);
    }, ctx, Math.random);
    if (!p) { setRodando(false); return; }

    const item = itemDe(p.itemId)!;
    const apresentacao = resolvePresentation([globalPresentation(params, p.pergunta.sound?.instrument), item.presentation]);
    const som = p.pergunta.sound;

    setPasso(p);
    setFase('toca');
    setVez(1);
    if (som) noAr.current = { som, apresentacao };
    tituloDaSessao(`${t('handsfree.title')} · ${itemText(t, p.itemId, 'title')}`);
    void prepararFala(termosDoGabarito(p.resposta) ?? [], locale);

    const dur = som ? playContent(som, apresentacao) : 0;
    /**
     * **As repetições são o mesmo som, idêntico** — pedido dele, e o motivo é que repetir igual é o
     * que fixa o som na memória. Variar a altura a cada vez seria outro exercício, mais difícil.
     */
    const passoDeRepeticao = dur + entre;
    for (let i = 1; i < repeticoes; i++) {
      depois(i * passoDeRepeticao * 1000, () => {
        setVez(i + 1);
        if (som) playContent(som, apresentacao);
      });
    }
    const fimDoSom = dur * repeticoes + entre * Math.max(0, repeticoes - 1);

    /**
     * O relógio do passo, para o anel e para a contagem grande. 200 ms basta para o olho.
     *
     * ⚠️ **Apagar o anterior é obrigatório, e faltava.** `ciclo` se chama de volta no fim de cada
     * passo **sem passar pelo `limpar`**, então cada pergunta deixava um `setInterval` vivo: depois
     * de cinco perguntas havia cinco relógios, cada um com o seu próprio início, escrevendo no
     * mesmo anel a cada 200 ms. Ele descreveu exatamente o sintoma — *"como se tivesse o círculo
     * completo e o novo sobrepostos, flickering"* —, e piorava quanto mais tempo rodava.
     */
    if (pulso.current !== undefined) window.clearInterval(pulso.current);
    const inicio = performance.now();
    const total = duracaoDoPasso(dur, { pensar, repeticoes, entre, anuncio: anuncioReal });
    setDecorrido(0);
    pulso.current = window.setInterval(() => {
      const s = (performance.now() - inicio) / 1000;
      setDecorrido(Math.min(s / total, 1));
      setFaltam(Math.max(0, Math.ceil(fimDoSom + pensar - s)));
    }, 200);

    depois(fimDoSom * 1000, () => setFase('pensa'));

    depois((fimDoSom + pensar) * 1000, () => {
      setFase('gabarito');
      void (async () => {
        let espera = 0;
        if (anuncioReal !== 'repetir') {
          /**
           * A voz do app primeiro, e **a duração vem dela**, medida nos arquivos — não estimada. O
           * `falar` só entra quando o gabarito não é dizível com os termos que existem.
           */
          const dito = await dizer(p.resposta, locale);
          espera = dito || falar(p.resposta, locale);
        }
        /**
         * **E o som volta uma última vez, depois do nome** — nessa ordem, decisão dele: para você
         * ouvir o som já sabendo o que é.
         */
        depois(espera * 1000 + 250, () => {
          if (anuncioReal !== 'voz' && som) {
            setFase('confere');
            const d = playContent(som, apresentacao);
            depois(d * 1000 + 500, () => { setFeitas(n => n + 1); ciclo(); });
          } else {
            setFeitas(n => n + 1);
            depois(600, ciclo);
          }
        });
      })();
    });
  }, [fontes, pensar, repeticoes, entre, anuncioReal, locale, params, ctx, t]);

  /** Os quatro comandos, escritos uma vez só para servir à tela e à tela de bloqueio. */
  const calarTudo = useCallback(() => { limpar(); pararTudo(); calar(); calarFala(); }, [limpar]);
  const pausar = useCallback(() => { calarTudo(); setPausado(true); estadoDaSessao('paused'); }, [calarTudo]);

  /** Tocar de novo a pergunta que está no ar, do começo, sem trocá-la. Serve ao ↺ e ao despausar. */
  const repetirDoInicio = useCallback(() => {
    const atual = noAr.current;
    if (!atual) return;
    calarTudo();
    setFase('toca');
    setVez(1);
    const dur = playContent(atual.som, atual.apresentacao);
    depois(dur * 1000, () => setFase('pensa'));
    depois((dur + pensar) * 1000, () => setFase('gabarito'));
  }, [calarTudo, pensar]);
  /**
   * **Despausar continua a pergunta que estava no ar** — não sorteia outra.
   *
   * Chamava `ciclo`, que gera uma pergunta nova, e ele relatou: *"quando pauso e despauso, reseta o
   * intervalo"*. Está certo que é defeito: pausar é interromper, não desistir. O passo recomeça do
   * princípio (o som já tinha sido cortado), mas **com o mesmo intervalo**.
   */
  const retomar = useCallback(() => {
    setPausado(false);
    estadoDaSessao('playing');
    if (noAr.current) repetirDoInicio();
    else ciclo();
    /**
     * ⚠️ `repetirDoInicio` **precisa estar aqui**: ele fecha sobre `pensar`, e sem a dependência o
     * despausar usaria o tempo de pensar de quando a função foi criada, não o atual.
     */
  }, [ciclo, repetirDoInicio]);
  const proxima = useCallback(() => { calarTudo(); setPausado(false); estadoDaSessao('playing'); ciclo(); }, [calarTudo, ciclo]);
  const repetir = useCallback(() => {
    setPausado(false);
    estadoDaSessao('playing');
    repetirDoInicio();
  }, [repetirDoInicio]);

  const comecar = () => {
    if (fontes.length === 0) return;
    setFeitas(0);
    setRodando(true);
    setPausado(false);
    setAjustando(null);
    setSomando(false);
    abrirSessaoDeMidia({ titulo: t('handsfree.title'), pausar, retomar, proxima, repetir });
    ciclo();
  };
  const parar = () => {
    calarTudo();
    fecharSessaoDeMidia();
    setRodando(false);
    setPausado(false);
    setPasso(null);
  };

  const trocarFonte = (i: number, f: Fonte) => setFontes(fs => fs.map((x, j) => (j === i ? f : x)));
  const tirarFonte = (i: number) => setFontes(fs => fs.filter((_, j) => j !== i));

  const umPasso = Math.round(duracaoDoPasso(2.5, { pensar, repeticoes, entre, anuncio: anuncioReal }));

  /* ---------------------------------------------------------------- *
   * Rodando: o transporte (proposta A)
   * ---------------------------------------------------------------- */
  if (rodando) {
    const dizQuePonto = fase === 'toca' ? t('handsfree.faseToca')
      : fase === 'pensa' ? t('handsfree.fasePensa')
        : fase === 'gabarito' ? (passo?.resposta ?? '') : t('handsfree.faseConfere');
    const conta = fase === 'toca' ? `${vez}/${repeticoes}` : fase === 'pensa' ? String(faltam) : '♪';
    const rotulo = fase === 'toca' ? t('handsfree.faseToca')
      : fase === 'pensa' ? t('handsfree.gabaritoEm') : t('handsfree.resposta');

    return (
      <div className="maos-rodando">
        <div className="maos-anel">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--rule)" strokeWidth="7" />
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" strokeWidth="7"
              strokeLinecap="round" strokeDasharray="327"
              strokeDashoffset={327 * (1 - (pausado ? 0 : decorrido))}
              transform="rotate(-90 60 60)" />
          </svg>
          <div className="maos-meio">
            <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>
              {passo ? itemText(t, passo.itemId, 'title') : ''}
            </span>
            <b style={{ fontSize: 20, letterSpacing: '-0.01em' }}>{pausado ? t('handsfree.paused') : dizQuePonto}</b>
            <span className="eyebrow">{pausado ? '' : rotulo}</span>
          </div>
        </div>

        {/* O relógio grande: a peça que ele trouxe da terceira proposta. Responde "falta quanto"
            de longe, que é o que se olha de relance sem parar de caminhar. */}
        <div className="maos-conta" aria-live="off">{pausado ? '❚❚' : conta}</div>

        <div className="maos-transporte">
          <Btn onClick={repetir} label={t('handsfree.repeat')}>↺</Btn>
          <Btn onClick={pausado ? retomar : pausar} label={t(pausado ? 'handsfree.start' : 'handsfree.paused')}>
            {pausado ? '▶' : '❚❚'}
          </Btn>
          <Btn onClick={proxima} label={t('handsfree.next')}>▸▸</Btn>
        </div>

        <p className="muted" style={{ textAlign: 'center', margin: 0, fontSize: 13 }}>
          {t('handsfree.naTelaDeBloqueio')}
        </p>

        <div className="row" style={{ justifyContent: 'center' }}>
          <Btn onClick={parar} tone="ghost">{t('handsfree.stop')}</Btn>
          <span className="muted">{t('handsfree.count', { n: feitas })}</span>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------- *
   * Montar: a mesa (proposta B)
   * ---------------------------------------------------------------- */
  const aberta = ajustando !== null ? fontes[ajustando] : null;
  const itemAberto = aberta ? itemDe(aberta.itemId) : null;

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <p className="muted">{t('handsfree.hint')}</p>

      <div style={{ display: 'grid', gap: 8 }}>
        <span className="eyebrow">{t('handsfree.asFontes')}</span>

        {fontes.map((f, i) => (
          <div key={`${f.itemId}-${i}`} className="maos-fonte">
            <div style={{ minWidth: 0 }}>
              <b style={{ fontSize: 14.5 }}>{nomeDaFonte(f)}</b>
              <div className="muted" style={{ fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {subtituloDaFonte(f)}
              </div>
            </div>
            <div className="row" style={{ gap: 6, flex: 'none' }}>
              <Btn small tone="ghost" onClick={() => setAjustando(ajustando === i ? null : i)}>
                {t('handsfree.ajustar')}
              </Btn>
              <Btn small tone="ghost" onClick={() => tirarFonte(i)} label={t('handsfree.tirar')}>✕</Btn>
            </div>
          </div>
        ))}

        {fontes.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('handsfree.noObjects')}</p>}

        {/* O painel inteiro do exercício, atrás de "ajustar" — decisão dele: atalho por padrão,
            painel cheio para quem quer escolher intervalo por intervalo. É o MESMO painel do
            exercício, exportado do Player. */}
        {aberta && itemAberto && (
          <div className="panel" style={{ display: 'grid', gap: 10 }}>
            <SettingsPanel
              def={itemAberto}
              ctx={ctx}
              values={settingsDaFonte(aberta)}
              onChange={v => trocarFonte(ajustando!, { itemId: aberta.itemId, settings: v })}
              onPreset={p => trocarFonte(ajustando!, { itemId: aberta.itemId, preset: p.id, settings: {} })}
              onReset={() => trocarFonte(ajustando!, { itemId: aberta.itemId, settings: {} })}
            />
            <Btn small tone="ghost" onClick={() => setAjustando(null)}>{t('common.continue')}</Btn>
          </div>
        )}

        {somando ? (
          <div className="panel" style={{ display: 'grid', gap: 8 }}>
            <span className="eyebrow">{t('handsfree.qualExercicio')}</span>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {ITENS_DE_FONTE.filter(id => itemDe(id)).map(id => (
                <Chip key={id} onClick={() => { setFontes(fs => [...fs, { itemId: id, settings: {} }]); setSomando(false); }}>
                  {itemText(t, id, 'title')}
                </Chip>
              ))}
            </div>
            <Btn small tone="ghost" onClick={() => setSomando(false)}>{t('common.cancel')}</Btn>
          </div>
        ) : (
          <Btn tone="ghost" onClick={() => setSomando(true)}>{t('handsfree.acrescentar')}</Btn>
        )}
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        <span className="eyebrow">{t('handsfree.oCiclo')} · ~{umPasso}s</span>
        <Numero rotulo={t('handsfree.repeticoes')} valor={`${repeticoes}×`} v={repeticoes} faixa={REPETICOES} passo={1} set={setRepeticoes} />
        <Numero rotulo={t('handsfree.entre')} valor={`${entre.toFixed(1)} s`} v={entre} faixa={ENTRE} passo={0.5} set={setEntre} />
        <Numero rotulo={t('handsfree.pensar')} valor={`${pensar} s`} v={pensar} faixa={PENSAR} passo={1} set={setPensar} />
      </div>

      <div style={{ display: 'grid', gap: 6 }}>
        <span className="eyebrow">{t('handsfree.anuncio')}</span>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {ANUNCIOS.map(a => <Chip key={a.id} on={anuncio === a.id} onClick={() => setAnuncio(a.id)}>{t(a.label)}</Chip>)}
        </div>
        {anuncio !== 'repetir' && !temVoz && !vozPropria && <p className="muted" style={{ margin: 0 }}>{t('handsfree.noVoice')}</p>}
      </div>

      <div className="row">
        <Btn onClick={comecar} disabled={fontes.length === 0}>{t('handsfree.start')}</Btn>
      </div>
    </div>
  );
}

/** Uma linha de número com menos e mais. Alvo grande, porque esta tela se usa com um dedo. */
function Numero({ rotulo, valor, v, faixa, passo, set }: {
  rotulo: string; valor: string; v: number;
  faixa: { min: number; max: number }; passo: number; set: (n: number) => void;
}) {
  const mexer = (d: number) => set(Math.min(faixa.max, Math.max(faixa.min, Number((v + d * passo).toFixed(1)))));
  return (
    <div className="maos-numero">
      <span style={{ fontSize: 13.5, fontWeight: 560, flex: 1 }}>{rotulo}</span>
      <span className="mono" style={{ fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{valor}</span>
      <span className="row" style={{ gap: 5, flex: 'none' }}>
        <Btn small tone="ghost" onClick={() => mexer(-1)} label={`${rotulo} −`}>−</Btn>
        <Btn small tone="ghost" onClick={() => mexer(1)} label={`${rotulo} +`}>+</Btn>
      </span>
    </div>
  );
}
