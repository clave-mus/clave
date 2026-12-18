// **Todo atalho oferece escolha de verdade — ou recusa e explica** (16/12/2026).
//
// Nasceu de uma varredura: o `ritmo-ouvido` tinha **dois atalhos oferecendo uma alternativa só**, por
// causas diferentes, e os dois passaram meses despercebidos porque o modo padrão daquele item não tem
// alternativa nenhuma. Uma opção não é pergunta.
//
// A varredura que achou os dois não achou mais nada em nenhum dos outros 24 itens — então este arquivo
// existe para que **continue** não achando. É guarda, não diagnóstico.
//
// ## O recorte, que é onde a primeira versão da varredura errou
//
// Três formas de "não ter opção" são legítimas e **não** entram na conta:
//
//   - **autoavaliação** não tem alternativa nenhuma, por definição: o `expected` é sempre `facil`, e
//     medir "respostas distintas" ali acusa os dez itens de audiar de uma vez;
//   - **`sequence` com `passos`** guarda as opções nos passos, e `surface.options` fica vazio de
//     propósito — o Player funde os dois em `porId`;
//   - **atalho que o item recusa** (`problema`) não gera pergunta, e recusar é o comportamento certo.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { isSeries, type Ctx, type SeriesItem, type SettingValue } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';

const base: Ctx = {
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('baixo', {}),
};

/**
 * Cada atalho de cada item — **e cada modo de resposta dele**.
 *
 * O eixo do modo de resposta entrou depois, e por um motivo medido: a primeira versão varria só a
 * configuração **declarada** no atalho, e com isso **não pegava** o defeito que a motivou. O atalho
 * *Notas esparsas* do ritmo declara o modo padrão (imaginar, que não tem alternativa nenhuma), e a
 * única alternativa só aparecia quando a pessoa trocava para o modo de alternativas — que é
 * configuração, não atalho. Guarda que não pega o próprio caso de origem não é guarda.
 */
const alvos = (EXERCISES.filter(isSeries) as SeriesItem[]).flatMap(def => {
  const eixo = (() => {
    try { return def.settings(base).find(x => x.id === 'resposta'); } catch { return undefined; }
  })();
  const modos = eixo?.options?.length ? eixo.options.map(o => o.id) : [null];
  const presets = def.presets?.length
    ? def.presets.map(p => ({ nome: p.id, s: { ...def.defaults, ...p.settings } as Record<string, SettingValue>, params: p.params }))
    : [{ nome: '(padrão)', s: { ...def.defaults } as Record<string, SettingValue>, params: undefined }];
  return presets.flatMap(p => modos.map(modo => ({
    def,
    nome: modo ? `${p.nome} · resposta=${modo}` : p.nome,
    s: modo ? { ...p.s, resposta: modo } : p.s,
    params: p.params,
  })));
});

const ctxDe = (params: unknown) => ({ ...base, params: resolveParams('baixo', (params ?? {}) as never) });

/** Quantas opções a pessoa de fato vê — com `passos`, são as do passo. */
function quantasOpcoes(q: ReturnType<SeriesItem['make']>): number | null {
  const sf = q.surface;
  if (sf.kind === 'choices') return sf.options.length;
  if (sf.kind === 'sequence') return sf.passos?.length ? Math.min(...sf.passos.map(p => p.options.length)) : sf.options.length;
  return null; // teclado, braço, pauta, letras, autoavaliação: não há lista de alternativas
}

describe('todo atalho oferece escolha de verdade', () => {
  it('há atalhos para varrer (senão este arquivo não afirma nada)', () => {
    expect(alvos.length).toBeGreaterThanOrEqual(100);
  });

  it.each(alvos.map(a => `${a.def.id}/${a.nome}`))('%s', chave => {
    const a = alvos.find(x => `${x.def.id}/${x.nome}` === chave)!;
    const ctx = ctxDe(a.params);
    // Atalho recusado não gera pergunta — e recusar é o comportamento certo (decisão 13).
    if (a.def.problema?.(a.s as never, ctx)) return;

    const respostas = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const q = a.def.make(a.s as never, ctx);
      const n = quantasOpcoes(q);
      if (n !== null) {
        expect(n, `${chave}: ${n} alternativa(s) — uma opção não é pergunta`).toBeGreaterThanOrEqual(2);
      }
      // Autoavaliação responde sempre `facil`: contar respostas distintas ali não diz nada.
      /**
       * **No cartão, o que precisa variar é a PERGUNTA** — o `expected` dele é sempre `visto` e não
       * afirma nada (ver `Surface.cartao`). Então aqui a conta é a cifra na tela: um atalho de
       * cartão que mostrasse sempre o mesmo acorde seria tão morto quanto o atalho de uma
       * alternativa só, e é justamente isso que esta varredura existe para não deixar passar.
       */
      if (q.surface.kind === 'cartao') respostas.add(q.prompt);
      else if (q.surface.kind !== 'autoavaliacao') respostas.add(JSON.stringify(q.expected));
    }

    /**
     * **Pergunta que não varia é pergunta morta** — é a decisão 101, quando três itens de braço
     * davam 1 posição distinta em 200 sorteios. Dois é o mínimo defensável: há atalho cuja graça é
     * justamente ser pequeno (*Maior e menor* tem duas qualidades, e está certo).
     */
    if (respostas.size) {
      expect(respostas.size, `${chave}: ${respostas.size} resposta distinta em 60 sorteios`).toBeGreaterThanOrEqual(2);
    }
  });
});
