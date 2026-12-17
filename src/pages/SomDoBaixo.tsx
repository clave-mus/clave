/**
 * **Comparação cega do timbre do baixo** — tela de decisão, atrás do modo de revisão.
 *
 * Pergunta dele em 17/12: *"seria possível o baixo ter um som melhor que o sintetizado? tipo o do
 * piano?"*. Pode — a máquina de amostras do piano serve igual. Mas qual soa melhor é questão de
 * ouvido, e a memória do projeto é explícita: **questão de som se resolve ouvindo, sem saber qual é
 * qual**, não com argumento. Daí esta tela, e daí ela ser cega.
 *
 * Quatro candidatos, a mesma frase, a mesma cadeia de áudio, o mesmo volume (igualado por RMS) e a
 * mesma afinação. A ordem é sorteada a cada visita, e o nome de cada um só aparece depois da
 * escolha. Escolhido um, esta tela e as amostras de teste saem do repositório.
 */
import { useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Btn, Chip } from '../components/ui';
import { CANDIDATOS, carregar, tocarFrase } from '../audio/teste-de-baixo';
import { audio, now, pararTudo } from '../audio/engine';
import { useRevisao } from '../state/store';
import { useT } from '../i18n';

export default function SomDoBaixo() {
  const t = useT();
  /**
   * ⚠️ **O portão lê a URL também, e não só a loja.** Quem liga o modo de revisão é um efeito do
   * `Layout`, que roda DEPOIS deste render — abrir `/som-do-baixo?revisao=1` direto redirecionava
   * para a home antes de o parâmetro valer. Medido na tela, não lido no código.
   */
  const { search } = useLocation();
  const revisao = useRevisao() || new URLSearchParams(search).get('revisao') === '1';
  // A ordem é sorteada UMA vez por visita: resortear a cada render trocaria os rótulos no meio do
  // teste, e o que ele está comparando são as letras.
  const ordem = useMemo(() => [...CANDIDATOS].sort(() => Math.random() - 0.5), []);
  const [comAcorde, setComAcorde] = useState(true);
  const [tocando, setTocando] = useState<number | null>(null);
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => () => pararTudo(), []);

  const ouvir = async (i: number) => {
    setErro(null);
    try {
      await carregar(ordem[i], audio());
    } catch (e) {
      setErro(String(e));
      return;
    }
    pararTudo();
    setTocando(i);
    const dur = tocarFrase(ordem[i], { comAcorde, t0: now() + 0.12 });
    window.setTimeout(() => setTocando(v => (v === i ? null : v)), dur * 1000);
  };

  if (!revisao) return <Navigate to="/" replace />;

  return (
    <div className="wrap narrow">
      <h1>{t('bassTest.title')}</h1>
      <p className="muted">{t('bassTest.intro')}</p>

      <div className="row" style={{ gap: 8, margin: '16px 0' }}>
        <Chip on={comAcorde} onClick={() => setComAcorde(true)}>{t('bassTest.withChord')}</Chip>
        <Chip on={!comAcorde} onClick={() => setComAcorde(false)}>{t('bassTest.bassOnly')}</Chip>
      </div>

      <div className="cards">
        {ordem.map((cand, i) => (
          <div key={cand} className={`card ${escolhida === i ? 'sel' : ''}`} style={{ display: 'grid', gap: 10, padding: 16 }}>
            <strong style={{ fontSize: '1.3rem' }}>{t('bassTest.option', { n: 'ABCD'[i] })}</strong>
            <div className="row" style={{ gap: 8 }}>
              <Btn small onClick={() => void ouvir(i)}>{tocando === i ? t('bassTest.playing') : t('bassTest.listen')}</Btn>
              <Btn small tone="ghost" onClick={() => setEscolhida(i)}>{t('bassTest.choose')}</Btn>
            </div>
            {/* O nome só depois da escolha — antes disso ele contaminaria o ouvido. */}
            {escolhida !== null && (
              <span className={escolhida === i ? '' : 'muted'}>{t(`bassTest.names.${cand}` as 'bassTest.names.dedo')}</span>
            )}
          </div>
        ))}
      </div>

      {erro && <p className="muted" role="alert">{t('bassTest.failed', { erro })}</p>}

      {escolhida !== null && (
        <div style={{ marginTop: 24, display: 'grid', gap: 12 }}>
          <p><strong>{t('bassTest.chosen', { nome: t(`bassTest.names.${ordem[escolhida]}` as 'bassTest.names.dedo') })}</strong></p>
          <p className="muted">{t('bassTest.next')}</p>
          <div className="row"><Btn small tone="ghost" onClick={() => { setEscolhida(null); pararTudo(); }}>{t('bassTest.again')}</Btn></div>
        </div>
      )}
    </div>
  );
}
