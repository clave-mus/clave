// A vista do Caminho no Catálogo (decisão 111, tarefa CA-3).
//
// **Um mapa, não um curso.** Nada aqui tranca, nada se marca como concluído, e a tela diz que a
// ordem é uma sugestão — o texto de apoio é conteúdo, não decoração: é ele que impede o Caminho de
// afirmar uma pedagogia que ninguém assinou.
//
// Três regras que vêm da decisão e que é fácil quebrar sem querer:
//
//   1. **Nó que não cabe no contexto ESCURECE no lugar, nunca some.** Sumir quebra a ordem: some o
//      sétimo e o sexto passa a ser seguido pelo oitavo sem explicação. O motivo vem de
//      `porQueNaoCabe`, que devolve um **id de motivo** (`audio`, `instrumento`, …) — a frase é a
//      mesma que a Praticar escreve, `home.why<Motivo>`, para as duas telas dizerem igual.
//   2. **O contexto é o que a Praticar lembra.** Nada de um segundo seletor aqui — duas telas com o
//      mesmo controle é como a pessoa se perde.
//   3. **Nenhuma marca de progresso onde não houve prática.** Zero nunca é desenhado: quarenta nós
//      com "0" ao lado de três marcados não é mapa, é lista de pendências.
import { Link } from 'react-router-dom';
import { itemById } from '../catalog';
import { cabeNoContexto, porQueNaoCabe } from '../catalog/context';
import { lerCantar, lerContexto } from '../state/contextoLembrado';
import { ESTADO_DO_CAMINHO } from '../catalog/caminho-marca';
import { visivel } from '../catalog/publicacao';
import { useRevisao, useStore } from '../state/store';
import { useContent } from '../data/localized';
import { itemText, useLocale, useT } from '../i18n';
import { Field } from './ui';
import { quando } from './ultimaVez';

export default function Caminho({ caminhoId }: { caminhoId?: string }) {
  const t = useT();
  const locale = useLocale();
  const revisao = useRevisao();
  const history = useStore(s => s.history);
  const { CAMINHOS } = useContent();
  // Lê o contexto que a Praticar lembrou; não oferece um segundo seletor, de propósito.
  const contexto = lerContexto();
  const podeCantar = lerCantar();
  const marcas = ESTADO_DO_CAMINHO(history);
  const mostrar = caminhoId ? CAMINHOS.filter(c => c.id === caminhoId) : CAMINHOS;

  return (
    <>
      {mostrar.map(caminho => (
        <section key={caminho.id} className="sec" id={`caminho-${caminho.id}`}>
          <div className="sec-title"><h2>{caminho.name}</h2></div>
          <p className="note-line muted">{caminho.apoio}</p>

          {caminho.linhas.map(linha => (
            <div key={linha.id} className={`caminho-linha${linha.foraDoEixo ? ' fora' : ''}`}>
              <header>
                <h3>{linha.name}</h3>
                <p>{linha.apoio}</p>
              </header>

              {linha.secoes.map(secao => (
                <div key={secao.id} className="caminho-secao">
                  <h4>{secao.name}</h4>
                  <ol>
                    {secao.nos.map(no => {
                      const item = itemById[no.itemId];
                      // Rascunho segue o portão do app, sem regra própria (decisão dele em 15/12).
                      if (!item || !visivel(item.publicacao, revisao)) return null;
                      const cabe = cabeNoContexto(item, contexto, podeCantar);
                      const porque = cabe ? null : motivo(item, contexto, podeCantar, t);
                      const marca = marcas.get(`${no.itemId}/${no.presetId}`);
                      return (
                        <li key={`${no.itemId}/${no.presetId}`} className={cabe ? undefined : 'nao-cabe'}>
                          <Link
                            to={`/catalogo/${no.itemId}`}
                            state={{ caminho: { caminhoId: caminho.id, presetId: no.presetId } }}
                            className="caminho-no"
                            aria-describedby={porque ? `nc-${no.itemId}-${no.presetId}` : undefined}
                          >
                            <Field seed={`${no.itemId}-${no.presetId}`} className="field-square" style={{ width: 34, flex: 'none' }} />
                            <span className="no-texto">
                              <b>{t(presetNome(no.itemId, no.presetId))}</b>
                              <span className="de">{itemText(t, no.itemId, 'title')}</span>
                              {no.frase && <span className="frase">{no.frase}</span>}
                            </span>
                            {/* A marca é a ÚLTIMA VEZ, e só aparece onde houve prática. */}
                            {marca !== undefined && (
                              <span className="ultima" title={t('caminho.ultimaAjuda')}>
                                {t('caminho.ultima', { quando: quando(marca, locale, t) })}
                              </span>
                            )}
                          </Link>
                          {porque && <span id={`nc-${no.itemId}-${no.presetId}`} className="motivo">{porque}</span>}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}
      <p className="note-line muted">{t('caminho.janela')}</p>
    </>
  );
}

/**
 * Por que este nó não cabe no contexto, **na mesma frase que a Praticar usa** (`home.why<Motivo>`).
 * Duas telas dizendo a mesma coisa com palavras diferentes é como a pessoa desconfia do app.
 */
function motivo(item: Parameters<typeof porQueNaoCabe>[0], contexto: Parameters<typeof porQueNaoCabe>[1], podeCantar: boolean, t: ReturnType<typeof useT>): string | null {
  const q = porQueNaoCabe(item, contexto, podeCantar);
  return q ? t(`home.why${q.charAt(0).toUpperCase()}${q.slice(1)}` as never) : null;
}

/** O nome do atalho, como o item o declara. O Caminho não renomeia nada. */
function presetNome(itemId: string, presetId: string) {
  const p = itemById[itemId]?.presets?.find(x => x.id === presetId);
  return p!.nome;
}
