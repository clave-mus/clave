// O inventário do catálogo (`docs/catalogo-hoje.md`) só vale se ele for verdade.
//
// É o mesmo remédio que `publicacao.test.ts` aplica ao `revisao-pendente.md`, pela mesma razão: um
// documento que descreve o catálogo e envelhece em silêncio é **pior** que nenhum documento — foi o
// que aconteceu com a tabela de motores do `catalogo.md`, que por semanas disse "não existe" sobre
// dois motores prontos e convidou alguém a reconstruí-los.
//
// Então aqui não há julgamento nenhum: só a conferência de que **cada item aparece** e de que **cada
// número da seção "Os números" bate com a medição**. Mexeu no catálogo e um destes falhou? O
// documento é que está atrasado.
import { describe, expect, it } from 'vitest';
import { ITEMS } from './index';
import { estadoDe } from './publicacao';
import { isSeries, type Ctx } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';
// o documento, lido como texto pelo próprio bundler (não há `node:fs` nos tipos do app)
import doc from '../../docs/catalogo-hoje.md?raw';

const ctx: Ctx = {
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('baixo', {}),
};

/** Os rótulos das cinco áreas **no documento** — ele é só em português, e o teste também. */
const AREAS: Record<string, string> = {
  ouvido: 'Ouvido',
  instrumento: 'Mapear o instrumento',
  leitura: 'Leitura',
  tecnica: 'Técnica',
  teoria: 'Teoria',
};

const porKind = (k: string) => ITEMS.filter(i => i.kind === k).length;
const atalhos = (i: (typeof ITEMS)[number]) => (i.presets ?? []).length;
const totalAtalhos = ITEMS.reduce((a, i) => a + atalhos(i), 0);

describe('docs/catalogo-hoje.md descreve o catálogo que existe', () => {
  it('cada item aparece pelo id', () => {
    for (const i of ITEMS) {
      expect(doc, `${i.id} existe no catálogo mas não está no inventário`).toContain(`\`${i.id}\``);
    }
  });

  it('nenhum id citado no documento sumiu do catálogo', () => {
    const citados = [...doc.matchAll(/`([a-z0-9-]+)`/g)].map(m => m[1]);
    const conhecidos = new Set<string>(ITEMS.map(i => i.id));
    // Só acusa o que *parece* id de item: cita um id que não existe mais, ou errado.
    for (const c of citados) {
      if (!conhecidos.has(c) && ITEMS.some(i => i.id.split('-')[0] === c.split('-')[0] && c.includes('-'))) {
        expect(conhecidos.has(c), `o documento cita \`${c}\`, que não é item do catálogo`).toBe(true);
      }
    }
  });

  it('a contagem de itens e de tipos bate', () => {
    expect(doc).toContain(`**${ITEMS.length}** — ${porKind('serie')} séries, ${porKind('tarefa')} tarefas, ${porKind('ambiente')} ambientes`);
  });

  it('a contagem de atalhos bate, e em quantos itens eles estão', () => {
    const comAtalho = ITEMS.filter(i => atalhos(i) > 0).length;
    expect(doc).toContain(`**${totalAtalhos}**, em ${comAtalho} dos ${ITEMS.length} itens`);
  });

  it('a contagem de configurações declaradas bate', () => {
    const total = ITEMS.reduce((a, i) => {
      try { return a + i.settings(ctx).length; } catch { return a; }
    }, 0);
    expect(doc).toContain(`**${total}** no total`);
  });

  it('os três estados de publicação batem', () => {
    const n = (e: string) => ITEMS.filter(i => estadoDe(i.publicacao) === e).length;
    expect(doc).toContain(`${n('publicado')} publicados · ${n('legado')} legados · ${n('rascunho')} rascunhos`);
  });

  it('a tabela por área bate, item e atalho', () => {
    for (const [id, rotulo] of Object.entries(AREAS)) {
      const da = ITEMS.filter(i => (i as unknown as { primaryModule: string }).primaryModule === id);
      const linha = `| **${rotulo}** | ${da.length} | ${da.reduce((a, i) => a + atalhos(i), 0)} |`;
      expect(doc, `a linha de ${rotulo} mudou: deveria ser "${linha}"`).toContain(linha);
    }
  });

  /**
   * Daqui para baixo a conferência é **dentro da ficha do item**, não no documento inteiro: um
   * `toContain` solto passaria com o número certo escrito na ficha errada, que é exatamente o tipo
   * de erro que um inventário precisa não cometer.
   *
   * A ficha começa em `**`id` — Título**` e vai até a próxima que comece assim.
   */
  const ficha = (id: string): string => {
    const inicio = doc.indexOf(`**\`${id}\` — `);
    if (inicio < 0) return '';
    const resto = doc.slice(inicio + 3);
    const fim = resto.search(/\n\*\*`[a-z0-9-]+` — /);
    // Espaços colapsados: o documento quebra linha em 100 colunas, e "**exige\ninstrumento**" é a
    // mesma frase que "**exige instrumento**" — quem lê não vê a quebra, e o teste também não deve.
    return (fim < 0 ? resto : resto.slice(0, fim)).replace(/\s+/g, ' ');
  };

  it('cada item tem ficha própria', () => {
    for (const i of ITEMS) expect(ficha(i.id), `${i.id} não tem ficha`).not.toBe('');
  });

  it('cada ficha declara o número certo de atalhos do item', () => {
    for (const i of ITEMS) {
      const n = atalhos(i);
      if (n === 0) continue;
      expect(ficha(i.id), `${i.id} tem ${n} atalhos; a ficha dele não diz "Atalhos (${n})"`)
        .toContain(`**Atalhos (${n}):**`);
    }
  });

  // Uma série sem atalho abre nos `defaults` crus, sem nenhuma entrada nomeada. A ficha precisa
  // dizer isso, porque é a diferença entre "ninguém escreveu atalho" e "eu não li direito".
  it('toda série sem atalho está marcada como tal na ficha dela', () => {
    for (const i of ITEMS.filter(x => isSeries(x) && atalhos(x) === 0)) {
      expect(ficha(i.id), `${i.id} é série sem atalho e a ficha não diz`).toContain('**sem atalhos**');
    }
  });

  it('nenhuma ficha anuncia atalho onde o item não tem', () => {
    for (const i of ITEMS.filter(x => atalhos(x) === 0)) {
      expect(ficha(i.id), `${i.id} não tem atalho, mas a ficha anuncia um`).not.toContain('**Atalhos (');
    }
  });

  it('cada ficha declara o estado de publicação do item', () => {
    for (const i of ITEMS) {
      expect(ficha(i.id), `${i.id} está em ${estadoDe(i.publicacao)} e a ficha não diz`)
        .toContain(estadoDe(i.publicacao));
    }
  });

  it('cada ficha de item que exige instrumento diz que exige', () => {
    for (const i of ITEMS.filter(x => x.requires.instrumento)) {
      expect(ficha(i.id), `${i.id} exige instrumento e a ficha não diz`).toContain('exige instrumento');
    }
  });
});
