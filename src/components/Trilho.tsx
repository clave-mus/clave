// O trilho do Caminho dentro do exercício (decisão 111, tarefa CA-4).
//
// Anda na **ordem achatada** do Caminho: a árvore é hierárquica para o olho e linear para o
// próximo/anterior. Quatro regras da decisão, e todas elas são fáceis de quebrar sem querer:
//
//   1. **Os botões se nomeiam pelo que muda**, nunca por dificuldade. O texto vem da frase do passo —
//      a mesma que a vista do Caminho mostra — e não de "mais difícil" / "mais básico", que
//      classificariam a pessoa ao clicar.
//   2. **Nunca a palavra "Próxima"**: na mesma tela ela já significa *próxima pergunta*. Aqui é
//      "Seguir".
//   3. **Na borda de seção o passo é explícito.** Pular de "Tríades" para "Tétrades" em silêncio
//      apagaria a estrutura que as seções existem para marcar.
//   4. **No último nó não há próximo, e nada é dito** além de que é o último. Sem elogio, sem
//      "concluído" — e seria mentira, porque com a marca sendo data o app não sabe se alguém concluiu
//      coisa nenhuma.
//
// **Sair do trilho não some com ele.** Se a pessoa mexeu no painel até nenhum atalho valer, o nó
// deixa de estar em vigor — o trilho avisa e continua andando a partir do último nó que valia.
// Esconder puniria quem configura, que é o comportamento central do produto.
import { useNavigate } from 'react-router-dom';
import { caminhoPorId, vizinhos, type NoAchatado } from '../catalog/caminho';
import { itemById } from '../catalog';
import { useContent } from '../data/localized';
import { useT } from '../i18n';
import { Btn } from './ui';

/** A frase do passo, no idioma — é ela que nomeia o botão. */
function useFrase() {
  const { CAMINHOS } = useContent();
  return (n: NoAchatado) => {
    for (const c of CAMINHOS) {
      if (c.id !== n.caminhoId) continue;
      for (const l of c.linhas) for (const s of l.secoes) {
        const achado = s.nos.find(x => x.itemId === n.itemId && x.presetId === n.presetId);
        if (achado) return { frase: achado.frase, secao: s.name, caminho: c.name };
      }
    }
    return { frase: '', secao: '', caminho: '' };
  };
}

/** O nome do atalho, como o item o declara. O trilho não renomeia nada. */
const nomeDoAtalho = (n: NoAchatado) =>
  itemById[n.itemId]?.presets?.find(p => p.id === n.presetId)?.nome;

export default function Trilho({ no, noTrilho }: {
  /** O nó em que a pessoa está — ou o último em que esteve, se ela saiu do trilho. */
  no: NoAchatado;
  /** O atalho do nó ainda está em vigor? Falso = a pessoa mexeu nas configurações. */
  noTrilho: boolean;
}) {
  const t = useT();
  const navigate = useNavigate();
  const frase = useFrase();
  const caminho = caminhoPorId(no.caminhoId);
  if (!caminho) return null;
  const v = vizinhos(caminho, no.itemId, no.presetId);
  if (!v) return null;

  const ir = (destino: NoAchatado) => navigate(`/catalogo/${destino.itemId}`, {
    state: { caminho: { caminhoId: destino.caminhoId, presetId: destino.presetId } },
  });

  const rotulo = (destino: NoAchatado, chave: 'caminho.anterior' | 'caminho.proximo') => {
    const nome = nomeDoAtalho(destino);
    return t(chave, { passo: nome ? t(nome) : frase(destino).frase });
  };

  return (
    <nav className="panel trilho" aria-label={frase(no).caminho}>
      <p className="trilho-onde">
        {noTrilho
          ? t('caminho.noTrilho', { caminho: frase(no).caminho })
          : t('caminho.foraDoTrilho')}
      </p>
      <div className="row trilho-botoes">
        {v.anterior
          ? (
            <Btn small tone="ghost" onClick={() => ir(v.anterior!)}>
              {v.voltaDeSecao
                ? t('caminho.trocaDeSecao', { secao: frase(v.anterior).secao })
                : rotulo(v.anterior, 'caminho.anterior')}
            </Btn>
          )
          : <span />}
        {v.proximo
          ? (
            <Btn small tone="mu" onClick={() => ir(v.proximo!)}>
              {v.trocaDeSecao
                ? t('caminho.trocaDeSecao', { secao: frase(v.proximo).secao })
                : rotulo(v.proximo, 'caminho.proximo')}
            </Btn>
          )
          : <span className="muted trilho-fim">{t('caminho.semProximo')}</span>}
      </div>
    </nav>
  );
}
