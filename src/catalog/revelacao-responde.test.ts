// **A revelação responde na língua da pergunta** (17/12/2026).
//
// Nasceu de uma varredura sobre o `reveal` de todo item, atalho e modo de resposta, e achou um caso:
// no `ouvido-campo` em modo **"só o grau"** os botões são `1 … 7` — o modo existe justamente para
// parar de perguntar a qualidade, e ali `IV` e `iv` viram o MESMO botão `4` — e a revelação dizia
// `iv`, notação que não aparecia em lugar nenhum da pergunta.
//
// A regra que esta varredura guarda: **a revelação precisa conter o rótulo do botão certo.** Pode
// dizer mais — `4 · iv`, `V7 · G7(♯9)` —, mas não pode dizer *outra coisa*. Quem acertou tem de se
// reconhecer na resposta.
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
 * **A exceção, e ela é uma só.** No modo *montar* do ritmo a resposta é um ritmo **desenhado**: não há
 * texto que a nomeie, e a revelação aponta para o desenho (`quiz.rhythmRevealDrawn`) em vez de
 * escrever `q q 8-8 q`. É o conserto de 16/12, não um descuido — e `revelacao.test.ts` já confere que
 * o desenho existe. A lista é por par item+modo, e não por item, para que um modo novo do ritmo não
 * herde a isenção calado.
 */
const ISENTOS: readonly { itemId: string; modo: string; motivo: string }[] = [
  { itemId: 'ritmo-ouvido', modo: 'montar', motivo: 'a resposta é um ritmo desenhado; a revelação aponta para o desenho' },
];

const alvos = (EXERCISES.filter(isSeries) as SeriesItem[]).flatMap(def => {
  let eixo; try { eixo = def.settings(base).find(x => x.id === 'resposta'); } catch { /* sem settings legíveis */ }
  const modos = eixo?.options?.length ? eixo.options.map(o => o.id) : [null];
  const presets = def.presets?.length
    ? def.presets.map(p => ({ nome: p.id, s: { ...def.defaults, ...p.settings } as Record<string, SettingValue>, params: p.params }))
    : [{ nome: '(padrão)', s: { ...def.defaults } as Record<string, SettingValue>, params: undefined }];
  return presets.flatMap(p => modos.map(modo => ({
    def, modo, nome: modo ? `${p.nome}·resposta=${modo}` : p.nome,
    s: modo ? { ...p.s, resposta: modo } : p.s, params: p.params,
  })));
}).filter(a => !ISENTOS.some(i => i.itemId === a.def.id && i.modo === a.modo));

describe('a revelação responde na língua da pergunta', () => {
  it('há alvos para varrer', () => {
    expect(alvos.length).toBeGreaterThanOrEqual(100);
  });

  it('a revelação contém o rótulo do botão certo', () => {
    const falhas = new Set<string>();
    for (const a of alvos) {
      const ctx = { ...base, params: resolveParams('baixo', (a.params ?? {}) as never) };
      if (a.def.problema?.(a.s, ctx)) continue;
      for (let i = 0; i < 30; i++) {
        let q; try { q = a.def.make(a.s, ctx); } catch { break; }
        // Autoavaliação não tem botão certo: o `expected` é sempre `facil`, e a revelação é o gabarito.
        const esperado = q.expected;
        if (q.surface.kind === 'autoavaliacao' || esperado.kind !== 'option') continue;
        // Resposta composta (sequência de vários passos) não tem um rótulo só a conter.
        if (q.surface.kind === 'sequence' && (q.surface.passos?.length || q.surface.comprimento > 1)) continue;
        if (q.surface.kind !== 'choices' && q.surface.kind !== 'sequence') continue;
        const certa = q.surface.options.find(o => o.id === esperado.id);
        const rotulo = certa?.label ?? esperado.id;
        if (!q.reveal.includes(rotulo)) falhas.add(`${a.def.id}/${a.nome}: reveal="${q.reveal}" não contém "${rotulo}"`);
      }
    }
    expect([...falhas]).toEqual([]);
  });

  /**
   * **A conferência que prova que a varredura mede alguma coisa**: no modo "só o grau" a revelação
   * tem de começar pelo número, e seguir dizendo o romano — que é a informação a mais, não a troca.
   */
  it('ouvido-campo em "só o grau" revela número E romano', () => {
    const def = EXERCISES.filter(isSeries).find(d => d.id === 'ouvido-campo') as SeriesItem;
    const p = def.presets!.find(x => x.id === 'maior-emprestimos')!;
    const s = { ...def.defaults, ...p.settings, resposta: 'grau' } as Record<string, SettingValue>;
    const ctx = { ...base, params: resolveParams('baixo', (p.params ?? {}) as never) };
    let viuRomano = 0;
    for (let i = 0; i < 60; i++) {
      const q = def.make(s, ctx);
      expect(q.expected.kind).toBe('option');
      const id = (q.expected as { id: string }).id;
      // Começa pelo que a pessoa clicou.
      expect(q.reveal.startsWith(id), `reveal="${q.reveal}" devia começar por "${id}"`).toBe(true);
      // E o romano continua ali: a informação a mais não se perdeu.
      if (/[ivIV]/.test(q.reveal.slice(id.length))) viuRomano++;
    }
    expect(viuRomano).toBe(60);
  });

  it('no modo romano a revelação segue sendo só o romano', () => {
    const def = EXERCISES.filter(isSeries).find(d => d.id === 'ouvido-campo') as SeriesItem;
    const p = def.presets!.find(x => x.id === 'maior-triades')!;
    const s = { ...def.defaults, ...p.settings, resposta: 'romano' } as Record<string, SettingValue>;
    const ctx = { ...base, params: resolveParams('baixo', (p.params ?? {}) as never) };
    for (let i = 0; i < 30; i++) {
      const q = def.make(s, ctx);
      expect(q.reveal).toBe((q.expected as { id: string }).id);
    }
  });
});
