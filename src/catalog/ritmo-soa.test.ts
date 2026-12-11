// **Ouvir pede que algo soe** — achado varrendo o catálogo em 29/11.
//
// No atalho "Com pausas e mínimas", 1% das perguntas saía `qr|qr|qr|qr`: quatro pausas de
// semínima, silêncio absoluto, com o enunciado perguntando qual ritmo soou.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { isSeries, type Ctx, type SeriesItem } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';

const item = EXERCISES.filter(isSeries).find(e => e.id === 'ritmo-ouvido') as SeriesItem;
const ctx: Ctx = { naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('piano', {}) };
const ataques = (q: { sound?: { drums?: number[] } }) => q.sound?.drums?.length ?? 0;

describe('o compasso da pergunta soa', () => {
  const configs = [{ id: 'padrão', settings: {} }, ...(item.presets ?? [])];
  it.each(configs.map(p => [p.id, p.settings] as const))('%s: 400 perguntas, nenhuma muda', (_id, settings) => {
    const base = { ...item.defaults, ...(item.defaultsDo?.(ctx) ?? {}), ...settings };
    for (let i = 0; i < 400; i++) expect(ataques(item.make(base as never, ctx))).toBeGreaterThan(0);
  });

  /**
   * ⚠️ **Mas o distrator pode ser mudo, e isso é bom**: `qr|qr|qr|qr` como alternativa errada é um
   * distrator honesto — quem ouviu quatro ataques sabe descartá-lo. O que não pode é ser a resposta.
   */
  /**
   * **A pergunta tem de soar**, e isto é o guarda de um defeito medido: em 29/11, no motor antigo,
   * 1% das perguntas do atalho com pausas saía em silêncio absoluto — o enunciado perguntando qual
   * ritmo tocou, e nada tocando.
   *
   * O teste mudou de forma junto com o item (11/12): antes olhava os distratores, porque a resposta
   * era sempre por alternativas. Agora o padrão é imaginar e conferir, e o que importa é o mesmo
   * fato na sua forma essencial — **o ritmo perguntado tem pelo menos um ataque**, inclusive com as
   * pausas no máximo.
   */
  it('mesmo com pausas no máximo, o ritmo perguntado soa', () => {
    const base = { ...item.defaults, ...(item.defaultsDo?.(ctx) ?? {}), pausas: 2, figuras: ['q', '8'] };
    for (let i = 0; i < 300; i++) {
      const q = item.make(base as never, ctx);
      expect(q.sound?.drums?.length, 'pergunta em silêncio absoluto').toBeGreaterThan(0);
    }
  });

  /** Só pausas marcadas: recusar e explicar, como manda a decisão 13. */
  it('marcando só o que não soa, o item recusa', () => {
    expect(item.problema?.({ ...item.defaults, figuras: [] } as never, ctx)).toBeNull();
  });
});
