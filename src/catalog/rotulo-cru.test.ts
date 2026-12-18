// **Nenhum rótulo chega à tela como chave de i18n** (17/12/2026).
//
// `translate` devolve a própria chave quando não acha o texto, e o comentário dela já dizia onde isso
// acontece: *"só acontece com chave montada em tempo de execução (ex.: por id)"*. É exatamente o que
// uma chamada como `ctx.t(\`rhythm.cellNames.${id}\` as MessageKey)` faz — o `as MessageKey` cala o
// compilador, e a guarda de tradução completa confere chave contra chave, nunca **id contra chave**.
//
// ## O que a varredura achou
//
// **54 das 63 células de ritmo não tinham nome traduzido.** A tabela `rhythm.cellNames` cobria as nove
// que o Paulo listou em 09/11 — as que aparecem na configuração *Células* — e o modo **montar** do
// `ritmo-ouvido` monta a paleta a partir do gerador, cujos ids são outros. Na tela, a casa preenchida
// da sequência mostrava `rhythm.cellNames.q` por extenso, e o `aria-label` do botão dizia o mesmo.
//
// Passou meses despercebido porque o botão da paleta **desenha o ritmo**: o rótulo só aparece depois de
// escolher, e só no modo montar. Os testes do item conferiam o dado — quantas opções, se a certa está
// entre elas — e nenhum lia o texto.
import { describe, expect, it } from 'vitest';
import { CELL_DEFS } from '../theory/rhythm-cells';
import { EXERCISES } from './catalog';
import { MESSAGES } from '../i18n';
import { isSeries, type Ctx, type SeriesItem, type SettingValue } from './types';
import { resolveParams } from './params';
import { translate, type Locale, type MessageKey, type Vars } from '../i18n';

/** Parece chave de i18n: `grupo.chave`, minúsculo, sem espaço — e nenhum texto de verdade é assim. */
const pareceChave = (s: string) => /^[a-z][\w-]*(\.[\w-]+)+$/.test(s.trim());

describe('toda célula de ritmo tem nome nos dois idiomas', () => {
  const tabela = (l: Locale) => (MESSAGES[l] as never as { rhythm: { cellNames: Record<string, string> } }).rhythm.cellNames;

  it.each(['pt', 'en'] as Locale[])('%s tem uma linha por célula de CELL_DEFS', locale => {
    const nomes = tabela(locale);
    expect(CELL_DEFS.filter(c => !(c.id in nomes)).map(c => c.id)).toEqual([]);
  });

  it('e nenhuma linha a mais, que seria nome de célula que não existe', () => {
    const ids = new Set(CELL_DEFS.map(c => c.id));
    expect(Object.keys(tabela('pt')).filter(k => !ids.has(k))).toEqual([]);
  });

  it('as duas tabelas têm as mesmas chaves', () => {
    expect(Object.keys(tabela('en')).sort()).toEqual(Object.keys(tabela('pt')).sort());
  });
});

/**
 * **A varredura, que é a guarda de verdade**: a tabela acima conferida só cobre ritmo, e o mesmo
 * padrão (`ctx.t(\`grupo.${id}\`)`) está em figuras, recursos, timbres e materiais. Esta mede o que
 * a pessoa vê — rótulo de opção e rótulo de configuração, em todo item, atalho e modo de resposta.
 */
describe('nenhum rótulo é chave de i18n', () => {
  const base = (locale: Locale): Ctx => ({
    naming: locale === 'pt' ? 'pt' : 'en', conv: locale === 'pt' ? 'pt' : 'en',
    t: (k: MessageKey, v?: Vars) => translate(locale, k, v),
    params: resolveParams('baixo', {}),
  });

  const alvos = (locale: Locale) => {
    const ctx = base(locale);
    return (EXERCISES.filter(isSeries) as SeriesItem[]).flatMap(def => {
      let eixo; try { eixo = def.settings(ctx).find(x => x.id === 'resposta'); } catch { /* item sem settings legíveis */ }
      const modos = eixo?.options?.length ? eixo.options.map(o => o.id) : [null];
      const presets = def.presets?.length
        ? def.presets.map(p => ({ nome: p.id, s: { ...def.defaults, ...p.settings } as Record<string, SettingValue>, params: p.params }))
        : [{ nome: '(padrão)', s: { ...def.defaults } as Record<string, SettingValue>, params: undefined }];
      return presets.flatMap(p => modos.map(modo => ({
        def, nome: modo ? `${p.nome}·resposta=${modo}` : p.nome,
        s: modo ? { ...p.s, resposta: modo } : p.s, params: p.params,
      })));
    });
  };

  it.each(['pt', 'en'] as Locale[])('%s: rótulo de opção, em todo atalho e modo', locale => {
    const cruas: string[] = [];
    for (const a of alvos(locale)) {
      const ctx = { ...base(locale), params: resolveParams('baixo', (a.params ?? {}) as never) };
      if (a.def.problema?.(a.s, ctx)) continue;
      // Vinte sorteios: a paleta do montar sai do exercício gerado, e uma célula rara só aparece em alguns.
      for (let i = 0; i < 20; i++) {
        let q; try { q = a.def.make(a.s, ctx); } catch { break; }
        const sf = q.surface;
        const opcoes = sf.kind === 'choices' ? sf.options
          : sf.kind === 'sequence' ? [...sf.options, ...(sf.passos?.flatMap(x => x.options) ?? [])] : [];
        for (const o of opcoes) if (pareceChave(o.label)) cruas.push(`${a.def.id}/${a.nome}: "${o.label}"`);
      }
    }
    expect([...new Set(cruas)]).toEqual([]);
  });

  it.each(['pt', 'en'] as Locale[])('%s: rótulo de configuração', locale => {
    const ctx = base(locale);
    const cruas: string[] = [];
    for (const def of EXERCISES.filter(isSeries) as SeriesItem[]) {
      let campos; try { campos = def.settings(ctx); } catch { continue; }
      for (const c of campos) {
        if (pareceChave(c.label)) cruas.push(`${def.id}/${c.id}: "${c.label}"`);
        for (const o of c.options ?? []) if (pareceChave(o.label)) cruas.push(`${def.id}/${c.id}: "${o.label}"`);
      }
    }
    expect([...new Set(cruas)]).toEqual([]);
  });

  it('a varredura reconhece uma chave crua quando vê uma', () => {
    expect(pareceChave('rhythm.cellNames.q')).toBe(true);
    expect(pareceChave('settings.whichChords')).toBe(true);
    // E não confunde texto de verdade com chave: cifras, graus e nomes com ponto.
    for (const ok of ['C7', '♭9', 'ii', 'Duas colcheias', 'Dó♯', '3.ª', 'q q 8-8 q', 'Eighth, rest and sixteenth']) {
      expect(pareceChave(ok), ok).toBe(false);
    }
  });
});
