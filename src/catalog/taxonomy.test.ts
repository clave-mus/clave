import { describe, expect, it } from 'vitest';
import { MODULE_LIST } from '../data/modules';
import { EXERCISES } from './catalog';
import { AMBIENTES } from './index';
import { CONTENT_TAGS, MODULES, OBJETOS, SKILL_TAGS, TAREFAS, type Assunto, type Classification } from './taxonomy';

// exercise_id é estável: rotinas, tentativas e configurações salvas apontam para ele. Renomear ou
// tirar um id quebra esses dados em silêncio. Para mudar esta lista, migre os dados antes.
//
// Esta lista **mudou três vezes**: nas fusões por superfície de 04/11/2026 (decisão 16), onze ids
// viraram quatro (migração em `state/migrate.ts`, `FUNDIDOS`, e em `routines/storage.ts`); na
// revisão de 04/11 (`P7`), que tirou quatro itens de teoria sem equivalente — sem migração, porque
// não há para onde migrar: uma etapa de rotina que apontava para um deles passa a aparecer como
// "falta algo" (`session.missingTitle`), que é o caminho já existente para isso (F3-3); e no X9
// (06/11), que moveu o modo "intervalo" de `ache-a-nota` para `faca-o-intervalo` — também sem
// migração: o modo estava QUEBRADO (B4), então não havia resposta válida salva para preservar.
const STABLE_IDS = [
  'nota-na-pauta', 'nota-no-instrumento', 'intervalo-na-pauta', 'intervalo-no-instrumento', 'acorde-na-pauta', 'acorde-no-instrumento',
  // 20/11/2026: a escala era a única da família com só a metade da pauta. O nome é dele.
  'escala-no-instrumento',
  'pauta-armadura', 'pauta-escala',
  'teoria-intervalos',
  'ouvido-tecla', 'ouvido-intervalo',
  // 20/11/2026: o intervalo harmônico virou item próprio, por decisão dele. O id do melódico ficou
  // como estava — trocá-lo quebraria o histórico e as rotinas por nada, já que id não se vê.
  'ouvido-intervalo-harmonico',
  'ouvido-acorde', 'ouvido-campo',
  // 13/11/2026: desenhado com o Paulo numa conversa inteira. Nasce rascunho.
  'mapa-do-braco',
  // 15/11/2026: cantar a fundamental de um acorde num voicing de piano. Nasce rascunho.
  'tonica-de-ouvido',
  // 26/11/2026: a nota parada e os acordes em que ela cabe, do desenho dele sobre o Tim Collins.
  // O id vem depois da `tonica-de-ouvido` porque é onde o item entra na lista. Nasce rascunho.
  'nota-comum',
  // 30/11/2026: ler uma frase curta na pauta e tocá-la no instrumento. Medido antes: nenhum item
  // fazia esse caminho. Nasce rascunho.
  'tocar-o-que-esta-escrito',
  'melodia-de-ouvido', 'ouvido-escala', 'ouvido-celulas', 'reconhecer-padroes-escala', 'ritmo-ouvido',
      'baixo-de-ouvido',
  // 18/12/2026: o cartão de soletrar acorde, desenhado com ele. **O primeiro item sem veredito
  // nenhum** (`validation: ['none']` numa série) — ver `Surface.cartao`. Nasce rascunho.
  'soletrar-acorde',
];

const assuntos: [string, Assunto][] = [
  ...EXERCISES.map(e => [`exercício ${e.id}`, e as Assunto] as [string, Assunto]),
  ...AMBIENTES.map(a => [`ambiente ${a.id}`, a as Assunto] as [string, Assunto]),
];
const items: [string, Classification][] = [
  ...EXERCISES.map(e => [`exercício ${e.id}`, e] as [string, Classification]),
  ...AMBIENTES.map(a => [`ambiente ${a.id}`, a] as [string, Classification]),
];

describe('taxonomia', () => {
  it('os ids dos exercícios não mudaram', () => {
    expect(EXERCISES.map(e => e.id)).toEqual(STABLE_IDS);
  });

  it.each(items)('%s tem módulo principal e etiquetas do vocabulário controlado', (_, c) => {
    expect(Object.keys(MODULES)).toContain(c.primaryModule);
    expect(c.skillTags.length).toBeGreaterThan(0);
    expect(c.contentTags.length).toBeGreaterThan(0);
    c.skillTags.forEach(t => expect(Object.keys(SKILL_TAGS)).toContain(t));
    c.contentTags.forEach(t => expect(Object.keys(CONTENT_TAGS)).toContain(t));
    expect(new Set(c.skillTags).size).toBe(c.skillTags.length);
    expect(new Set(c.contentTags).size).toBe(c.contentTags.length);
  });

  it('toda ferramenta mora num módulo que existe, e todo módulo tem exercício ou ferramenta', () => {
    AMBIENTES.forEach(t => expect(Object.keys(MODULES)).toContain(t.primaryModule));
    const filled = new Set<string>([...EXERCISES.map(e => e.primaryModule), ...AMBIENTES.map(t => t.primaryModule)]);
    expect(Object.keys(MODULES).filter(m => !filled.has(m))).toEqual([]);
    expect(MODULE_LIST.map(m => m.id)).toEqual(Object.keys(MODULES));
  });

  it('toda etiqueta do vocabulário é usada por algum exercício ou ferramenta', () => {
    const used = new Set<string>(assuntos.flatMap(([, c]) => [...c.skillTags, ...c.contentTags]));
    expect([...Object.keys(SKILL_TAGS), ...Object.keys(CONTENT_TAGS)].filter(t => !used.has(t))).toEqual([]);
  });
});

// ===========================================================================
// FM-3 · objeto × tarefa
// ===========================================================================

describe('objeto e tarefa', () => {
  it.each(assuntos)('%s tem pelo menos um objeto, e todos do vocabulário', (_, c) => {
    expect(c.objetos.length).toBeGreaterThan(0);
    c.objetos.forEach(o => expect(Object.keys(OBJETOS)).toContain(o));
  });

  it.each(items)('%s tem pelo menos uma tarefa, e todas do vocabulário', (_, c) => {
    expect(c.tarefas.length).toBeGreaterThan(0);
    c.tarefas.forEach(t => expect(Object.keys(TAREFAS)).toContain(t));
  });

  it.each(assuntos)('%s não repete objeto', (_, c) => {
    expect(new Set(c.objetos).size).toBe(c.objetos.length);
  });

  it('o buraco de "Notas e o braço × Ouvir" está tapado', () => {
    // "achar no braço/teclado a nota que você ouviu" existia, mas etiquetada em Escalas e
    // Intervalos — quem entrava por "quero conhecer o braço" não a encontrava (catalogo.md)
    const naCasaNotas = [...EXERCISES, ...AMBIENTES].filter(i => i.objetos[0] === 'notas' && i.tarefas.includes('ouvir'));
    expect(naCasaNotas.length).toBeGreaterThan(0);
  });

  it('todo objeto com item tem pelo menos uma tarefa coberta', () => {
    const porObjeto = new Map<string, Set<string>>();
    for (const i of [...EXERCISES, ...AMBIENTES]) {
      for (const o of i.objetos) {
        porObjeto.set(o, new Set([...(porObjeto.get(o) ?? []), ...i.tarefas]));
      }
    }
    for (const [objeto, tarefas] of porObjeto) {
      expect(tarefas.size, `${objeto} sem tarefa`).toBeGreaterThan(0);
    }
  });

  it('a matriz de hoje, impressa, para conferir contra a curadoria', () => {
    const linhas: string[] = [];
    for (const o of Object.keys(OBJETOS)) {
      const conta = Object.keys(TAREFAS).map(t =>
        [...EXERCISES, ...AMBIENTES].filter(i => i.objetos[0] === o && i.tarefas.includes(t as never)).length,
      );
      linhas.push(`${o.padEnd(12)} ${conta.join(' ')}`);
    }
    // não é asserção de valor: é o retrato que o time compara com a matriz de curadoria
    expect(linhas).toHaveLength(Object.keys(OBJETOS).length);
  });
});
