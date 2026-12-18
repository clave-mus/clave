// A marca de "última vez" (decisão 111, CA-5): o que ela afirma e o que ela se recusa a afirmar.
//
// O contrato é curto e as três linhas que importam são negativas: **nó nunca praticado não devolve
// zero**, **prática fora do trilho não conta para ninguém**, e **atalho que não é nó não entra**.
import { describe, expect, it } from 'vitest';
import { ESTADO_DO_CAMINHO, atalhoDaPratica, chaveDoNo, ultimaVezNoNo } from './caminho-marca';
import { EXERCISES } from './catalog';
import { isSeries, type SeriesItem, type SettingValue } from './types';
import type { Activity } from '../state/store';

const item = (id: string) => EXERCISES.filter(isSeries).find(e => e.id === id) as SeriesItem;

/** Uma prática sintética: o que o histórico de fato grava. */
function pratica(id: string, settings: Record<string, SettingValue>, at: number, params?: Record<string, unknown>): Activity {
  return {
    at, id, title: id, module: 'ouvido', seconds: 600,
    snapshot: { settings, params: params as Activity['snapshot'] extends infer S ? S extends { params?: infer P } ? P : never : never },
  } as Activity;
}

/** As configurações exatas de um atalho, resolvidas contra os padrões do item. */
function comoOAtalhoDeixa(itemId: string, presetId: string) {
  const def = item(itemId);
  const p = def.presets!.find(x => x.id === presetId)!;
  return { settings: { ...def.defaults, ...p.settings }, params: p.params as Record<string, unknown> | undefined };
}

const DIA = 24 * 60 * 60 * 1000;
const ontem = Date.now() - DIA;

describe('a que nó uma prática pertence', () => {
  it('prática com um atalho em vigor marca aquele nó', () => {
    const { settings, params } = comoOAtalhoDeixa('ouvido-celulas', 'uma-nota');
    expect(atalhoDaPratica(pratica('ouvido-celulas', settings, ontem, params))).toBe('uma-nota');
  });

  /**
   * **O caso mais comum de quem configura, e ele não pode mentir.** `atalhoEmVigor` existe porque
   * estar *entre* atalhos é normal; contar essa prática para o nó de onde a pessoa saiu faria a marca
   * afirmar o que não aconteceu.
   */
  it('prática fora de qualquer atalho não pertence a nó nenhum', () => {
    const { settings, params } = comoOAtalhoDeixa('ouvido-celulas', 'uma-nota');
    // Mexe numa chave que os atalhos deste item disputam. Era `tamanho` até 17/12 — e deixou de
    // servir quando os atalhos caíram de doze para cinco: os cinco usam `tamanho: '1'`, então a
    // chave parou de distinguir um do outro e `chavesDisputadas` passou a ignorá-la. `graus`
    // distingue (1, 5, e o campo inteiro), e nenhum atalho pede o grau 3.
    const mexido = { ...settings, graus: ['3'] };
    expect(atalhoDaPratica(pratica('ouvido-celulas', mexido, ontem, params))).toBeNull();
  });

  it('atividade antiga, sem snapshot, não é atribuída a nada', () => {
    const velha = { at: ontem, id: 'ouvido-celulas', title: 'x', module: 'ouvido', seconds: 60 } as Activity;
    expect(atalhoDaPratica(velha)).toBeNull();
  });

  it('item sem atalho nenhum não é atribuído a nada', () => {
    expect(atalhoDaPratica(pratica('nota-no-instrumento', {}, ontem))).toBeNull();
  });
});

describe('o mapa de marcas', () => {
  it('marca só o nó praticado, e nenhum outro', () => {
    const { settings, params } = comoOAtalhoDeixa('ouvido-celulas', 'uma-nota');
    const mapa = ESTADO_DO_CAMINHO([pratica('ouvido-celulas', settings, ontem, params)]);
    expect([...mapa.keys()]).toEqual([chaveDoNo('ouvido-celulas', 'uma-nota')]);
  });

  // Decisão 111: zero nunca é desenhado — ausência é a resposta, e `undefined` é como ela chega.
  it('nó nunca praticado devolve ausência, não zero', () => {
    const mapa = ESTADO_DO_CAMINHO([]);
    expect(mapa.get(chaveDoNo('ouvido-celulas', 'uma-nota'))).toBeUndefined();
    expect(mapa.size).toBe(0);
  });

  it('entre duas práticas do mesmo nó, vale a mais recente', () => {
    const { settings, params } = comoOAtalhoDeixa('ouvido-celulas', 'uma-nota');
    const mapa = ESTADO_DO_CAMINHO([
      pratica('ouvido-celulas', settings, ontem - 5 * DIA, params),
      pratica('ouvido-celulas', settings, ontem, params),
    ]);
    expect(mapa.get(chaveDoNo('ouvido-celulas', 'uma-nota'))).toBe(ontem);
  });

  it('a ordem do histórico não muda o resultado', () => {
    const { settings, params } = comoOAtalhoDeixa('ouvido-celulas', 'uma-nota');
    const a = pratica('ouvido-celulas', settings, ontem - 5 * DIA, params);
    const b = pratica('ouvido-celulas', settings, ontem, params);
    expect(ESTADO_DO_CAMINHO([a, b])).toEqual(ESTADO_DO_CAMINHO([b, a]));
  });

  /** Os dois atalhos de `FORA_DO_CAMINHO` existem no catálogo e não são nó: praticá-los não marca nada. */
  it('atalho que não é nó de Caminho nenhum não entra no mapa', () => {
    const { settings, params } = comoOAtalhoDeixa('ouvido-tecla', 'sem-ancora');
    expect(ESTADO_DO_CAMINHO([pratica('ouvido-tecla', settings, ontem, params)]).size).toBe(0);
  });

  it('`ultimaVezNoNo` concorda com o mapa inteiro', () => {
    const { settings, params } = comoOAtalhoDeixa('ouvido-celulas', 'menor');
    const h = [pratica('ouvido-celulas', settings, ontem, params)];
    expect(ultimaVezNoNo(h, 'ouvido-celulas', 'menor')).toBe(ESTADO_DO_CAMINHO(h).get(chaveDoNo('ouvido-celulas', 'menor')));
    expect(ultimaVezNoNo(h, 'ouvido-celulas', 'uma-nota')).toBeUndefined();
  });
});
