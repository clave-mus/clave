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
  it('o silêncio continua valendo como alternativa', () => {
    const base = { ...item.defaults, ...(item.defaultsDo?.(ctx) ?? {}), figuras: ['pausas'] };
    let comDistratorMudo = 0;
    for (let i = 0; i < 200; i++) {
      const q = item.make(base as never, ctx);
      if (q.surface.kind !== 'choices') throw new Error('a superfície deixou de ser alternativas');
      if (q.surface.options.some(o => /^(qr\|)+qr$/.test(o.id) || o.id === 'hr|hr')) comDistratorMudo++;
    }
    // Não é obrigatório em toda pergunta; o que importa é que o gerador não o proibiu por acidente.
    expect(comDistratorMudo).toBeGreaterThan(0);
  });

  /** Só pausas marcadas: recusar e explicar, como manda a decisão 13. */
  it('marcando só o que não soa, o item recusa', () => {
    expect(item.problema?.({ ...item.defaults, figuras: [] } as never, ctx)).toBeNull();
  });
});
