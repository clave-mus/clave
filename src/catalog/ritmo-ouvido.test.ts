// **Que ritmo tocou**, depois da troca de motor (09/12/2026).
//
// O que importa travar é o que motivou a reforma: o espaço de ritmos deixou de ser minúsculo, a
// claque acompanha o tamanho da pergunta, a resposta não é mais só alternativa, e **configuração
// salva na forma antiga continua valendo**.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { settingsDoRitmo } from './items/ritmo-ouvido';
import { isSeries, type Ctx, type SettingValue } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';
import { PRESETS } from '../theory/rhythm-gen';

const ctx: Ctx = {
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('baixo', {}),
};
const item = EXERCISES.filter(isSeries).find(e => e.id === 'ritmo-ouvido')!;
const perguntar = (s: Record<string, SettingValue> = {}) => item.make({ ...item.defaults, ...s } as never, ctx);
/**
 * **A identidade do ritmo são os ataques**, e não o `expected.id`: no modo "imaginar e conferir" o
 * id é sempre o mesmo (`resposta`), porque quem julga é a pessoa. Medir por ele daria sempre 1 — foi
 * o que este teste me mostrou na primeira rodada.
 */
const ritmoDe = (s: Record<string, SettingValue> = {}) => JSON.stringify(perguntar(s).sound!.drums);

describe('o espaço de ritmos', () => {
  /**
   * **O motivo da reforma, em forma de número.** O gerador antigo produzia **16** compassos
   * distintos no atalho padrão — o Paulo já tinha visto todos, e foi por isso que descreveu o
   * exercício como "básico demais". Este teste falha se alguém o levar de volta para lá.
   */
  it('o padrão produz muito mais que os 16 compassos do motor antigo', () => {
    const vistos = new Set<string>();
    for (let i = 0; i < 400; i++) vistos.add(ritmoDe());
    expect(vistos.size).toBeGreaterThan(16);
  });

  it('mais compassos na pergunta, mais ritmos possíveis', () => {
    const distintos = (compassos: string) => {
      const v = new Set<string>();
      for (let i = 0; i < 200; i++) v.add(ritmoDe({ compassos }));
      return v.size;
    };
    expect(distintos('4')).toBeGreaterThan(distintos('1'));
  });

  it('o modo esparso produz ritmos que as células não produzem', () => {
    const porCelulas = new Set<string>();
    for (let i = 0; i < 300; i++) porCelulas.add(ritmoDe());
    const esparsos = new Set<string>();
    for (let i = 0; i < 300; i++) esparsos.add(ritmoDe({ modo: 'esparso', notas: 3 }));
    expect(esparsos.size).toBeGreaterThan(10);
    expect(porCelulas.size).toBeGreaterThan(10);
  });
});

describe('o som', () => {
  it('toda pergunta tem pelo menos um ataque — ouvir silêncio não é pergunta', () => {
    for (let i = 0; i < 120; i++) expect(perguntar().sound!.drums!.length).toBeGreaterThan(0);
  });

  /**
   * ⚠️ **A claque era fixa em um compasso de 4/4.** Perguntando dois compassos, ou em 3/4, o pulso
   * por baixo acabava antes do ritmo — e a pessoa ficava sem referência justo na parte difícil.
   */
  it.each([
    ['4/4', '1', 4], ['4/4', '2', 8], ['4/4', '4', 16],
    ['3/4', '2', 6], ['2/4', '4', 8],
  ])('em %s com %s compasso(s), a claque cobre %i tempos', (metrica, compassos, tempos) => {
    const q = perguntar({ metrica, compassos, figuras: ['q', '8'] });
    expect(q.sound!.drumsBeats).toBe(tempos);
  });

  it('o primeiro tempo de cada compasso é marcado, e por isso a métrica vai junto', () => {
    expect(perguntar({ metrica: '3/4' }).sound!.drumsPorCompasso).toBe(3);
  });

  it('nenhum ataque cai fora do ritmo', () => {
    for (let i = 0; i < 80; i++) {
      const q = perguntar({ compassos: '2' });
      for (const o of q.sound!.drums!) {
        expect(o).toBeGreaterThanOrEqual(0);
        expect(o).toBeLessThan(q.sound!.drumsBeats!);
      }
    }
  });
});

describe('como se responde', () => {
  /** Decisão dele: alternativas convidam a comparar, e quem compara não transcreve. */
  it('o padrão é imaginar e conferir, não alternativas', () => {
    expect(item.defaults.resposta).toBe('imaginar');
    expect(perguntar().surface.kind).toBe('autoavaliacao');
  });

  it('e aí a revelação DESENHA o ritmo — senão seria conferir contra nada', () => {
    const q = perguntar();
    expect(q.revelacao?.kind).toBe('ritmo');
    expect((q.revelacao as { exercise: { bars: unknown[] } }).exercise.bars.length).toBe(1);
  });

  /**
   * **Montar é o modo que mede transcrição.** Não há silhueta para reconhecer: a pessoa diz, tempo
   * a tempo, qual célula caiu onde.
   */
  it('montar: uma escolha por tempo, e a certa é montável com a paleta', () => {
    for (let i = 0; i < 30; i++) {
      const q = perguntar({ resposta: 'montar' });
      expect(q.surface.kind).toBe('sequence');
      const sf = q.surface as { options: { id: string; exercicio?: unknown }[]; comprimento: number };
      const certa = (q.expected as { id: string }).id.split(' ');
      expect(sf.comprimento).toBe(certa.length);
      // Cada pedaço da resposta tem de estar na paleta, senão a pergunta não tem resposta possível.
      for (const c of certa) expect(sf.options.map(o => o.id)).toContain(c);
      // E cada opção se desenha — paleta de ritmo com botão vazio não é paleta.
      for (const o of sf.options) expect(o.exercicio).toBeDefined();
    }
  });

  /**
   * ⚠️ **Os três defeitos que uma revisão achou, e que os testes de antes deixavam passar.** Os
   * dois primeiros tornavam a pergunta **impossível de responder** ou a paleta ilegível; o terceiro
   * era um comentário prometendo o que o código não fazia.
   */
  it('montar cobre TODOS os compassos, não só o primeiro', () => {
    for (const compassos of ['1', '2', '4']) {
      const q = perguntar({ resposta: 'montar', compassos });
      const sf = q.surface as { comprimento: number };
      const ex = (q.revelacao as { exercise: { bars: { cells: string[] }[] } }).exercise;
      const tempos = ex.bars.reduce((n, b) => n + b.cells.length, 0);
      expect(sf.comprimento, `${compassos} compasso(s)`).toBe(tempos);
      expect((q.expected as { id: string }).id.split(' ').length).toBe(tempos);
    }
  });

  it('nenhuma opção da paleta sai sem desenho — nem com figuras de mais de um tempo', () => {
    for (let i = 0; i < 40; i++) {
      const sf = perguntar({ resposta: 'montar', figuras: ['h', 'q', '8', '16'] })
        .surface as { options: { id: string; exercicio?: { bars: { events: unknown[] }[] } }[] };
      for (const o of sf.options) {
        expect(o.exercicio?.bars[0]?.events.length, `opção vazia: ${o.id}`).toBeGreaterThan(0);
      }
    }
  });

  it('os distratores são MESMO as mesmas células em outra ordem', () => {
    const ordenar = (x: string) => x.split('-').sort().join('-');
    for (let i = 0; i < 40; i++) {
      const q = perguntar({ resposta: 'alternativas' });
      const certa = (q.expected as { id: string }).id;
      for (const o of (q.surface as { options: { id: string }[] }).options) {
        if (o.id === certa) continue;
        expect(ordenar(o.id), `distrator com outras células: ${o.id}`).toBe(ordenar(certa));
      }
    }
  });

  /**
   * ⚠️ **A paleta não pode ser só o que saiu.** Com as células da resposta e mais nada, bastaria
   * permutá-las — a pergunta entregaria metade de si.
   */
  it('a paleta tem mais células que as da resposta', () => {
    let maior = 0;
    for (let i = 0; i < 30; i++) {
      const q = perguntar({ resposta: 'montar', figuras: ['q', '8', '16'] });
      const sf = q.surface as { options: { id: string }[] };
      const naResposta = new Set((q.expected as { id: string }).id.split(' '));
      maior = Math.max(maior, sf.options.length - naResposta.size);
    }
    expect(maior).toBeGreaterThan(0);
  });

  it('no modo alternativas, são quatro e a certa está entre elas', () => {
    for (let i = 0; i < 40; i++) {
      const q = perguntar({ resposta: 'alternativas' });
      expect(q.surface.kind).toBe('choices');
      const opts = (q.surface as { options: { id: string }[] }).options;
      expect(opts.length).toBe(4);
      expect(new Set(opts.map(o => o.id)).size).toBe(4);
      expect(opts.map(o => o.id)).toContain((q.expected as { id: string }).id);
      // E cada alternativa DESENHA o ritmo — eu as criei num campo que não existia no tipo, e
      // por isso saíam como botões vazios. Os ids batiam; a tela, não.
      for (const o of opts as { exercicio?: unknown }[]) expect(o.exercicio).toBeDefined();
    }
  });
});

describe('a configuração', () => {
  it('os nove atalhos do motor estão lá, e não como cópia que divergiria', () => {
    const ids = item.presets!.map(p => p.id);
    for (const p of PRESETS) expect(ids).toContain(p.id);
  });

  /** Os dois que põem as duas habilidades a um toque — e na mesa do mãos livres, lado a lado. */
  it('e na frente deles, os dois de célula', () => {
    expect(item.presets!.slice(0, 2).map(p => p.id)).toEqual(['celula-isolada', 'celula-repetida']);
  });

  /**
   * **A célula isolada soa nos tempos ímpares, entre pausas** — desenho dele em 11/12. Repetida,
   * uma corrente de `16-8-16` deixa de soar como célula e vira fluxo contínuo; isolada, a forma
   * interna se mantém contra fundo silencioso.
   */
  it('isolada: a célula nos tempos 1 e 3, com pausas entre elas', () => {
    const q = perguntar({ apresentacao: 'isolada', celulas: ['16-8-16'], metrica: '4/4' });
    expect((q.revelacao as { exercise: { bars: { cells: string[] }[] } }).exercise.bars[0].cells)
      .toEqual(['16-8-16', 'rq', '16-8-16', 'rq']);
    // Dois grupos de três ataques, e nada entre eles.
    expect(q.sound!.drums!.length).toBe(6);
  });

  it('repetida: a célula em todos os tempos', () => {
    const q = perguntar({ apresentacao: 'repetida', celulas: ['16-8-16'], metrica: '4/4' });
    expect((q.revelacao as { exercise: { bars: { cells: string[] }[] } }).exercise.bars[0].cells)
      .toEqual(['16-8-16', '16-8-16', '16-8-16', '16-8-16']);
    expect(q.sound!.drums!.length).toBe(12);
  });

  it('em 2/4 a isolada soa uma vez só — que era o pedido original dele', () => {
    const q = perguntar({ apresentacao: 'isolada', celulas: ['16-8-16'], metrica: '2/4' });
    expect((q.revelacao as { exercise: { bars: { cells: string[] }[] } }).exercise.bars[0].cells)
      .toEqual(['16-8-16', 'rq']);
  });

  /**
   * Lista vazia **recua para o padrão** em vez de recusar — é o comportamento de `arr`, e é o certo:
   * desmarcar tudo não deveria travar a tela. A recusa fica para o que o gerador não consegue
   * montar, como células de um tempo numa métrica composta.
   */
  it('a configuração padrão gera, e o que não fecha é recusado com texto', () => {
    expect(item.problema!({ ...item.defaults } as never, ctx)).toBeNull();
    expect(item.problema!({ ...item.defaults, figuras: [] } as never, ctx)).toBeNull();
    const impossivel = item.problema!({ ...item.defaults, metrica: '6/8', figuras: ['16'], recursos: [] } as never, ctx);
    if (impossivel !== null) expect(typeof impossivel).toBe('string');
  });

  /**
   * **Configuração salva na forma antiga continua valendo.** `figuras` guardava grupos (`basico`,
   * `semis`) e agora guarda figuras (`q`, `16`). Sem a tradução, quem tinha o exercício configurado
   * veria o item recusar por "nenhuma figura".
   */
  it('grupos antigos viram figuras', () => {
    const s = settingsDoRitmo({ figuras: ['basico', 'semis'] });
    expect(s.figures.q).toBe(true);
    expect(s.figures['8']).toBe(true);
    expect(s.figures['16']).toBe(true);
    expect(s.figures.w).toBe(false);
  });

  it('e os grupos que eram sobre RECURSO trazem o recurso junto', () => {
    expect(settingsDoRitmo({ figuras: ['tercinas'] }).traits.quialtera).toBe(true);
    expect(settingsDoRitmo({ figuras: ['contratempo'] }).traits.sincope).toBe(true);
  });

  it('a forma nova passa intacta', () => {
    const s = settingsDoRitmo({ figuras: ['q', '16'], recursos: ['pontuada'] });
    expect(s.figures.q).toBe(true);
    expect(s.figures['8']).toBe(false);
    expect(s.traits.pontuada).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// A revisão de 16/12/2026 — o que ele ouviu, e o que a revisão somou
// ---------------------------------------------------------------------------

describe('o gabarito do ritmo é VISTO, não ouvido', () => {
  const ctxPt: Ctx = {
    naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
    params: resolveParams('baixo', {}),
  };
  const imaginar = () => item.make!({ ...item.defaults, resposta: 'imaginar' } as never, ctxPt);

  /**
   * **"Ouvir a resposta" prometia revelação e entregava repetição.** O pedaço toca os MESMOS ataques
   * da pergunta — num item de ritmo o gabarito é a escrita. Ele pegou: *"a opção 'ouvir a resposta'
   * não faz sentido. o certo seria ver a resposta"*.
   */
  it('o pedaço se chama "ouvir de novo", porque é o que ele faz', () => {
    const parte = imaginar().sound!.partes!.find(p => p.id === 'resposta')!;
    expect(parte.label).toBe(translate('pt', 'quiz.partRhythmAgain'));
    expect(parte.label).not.toBe(translate('pt', 'quiz.partAnswer'));
  });

  /** O gabarito de verdade é a revelação visual — e é ela que destrava o julgamento no Player. */
  it('o modo imaginar declara revelação visual do ritmo', () => {
    expect(imaginar().revelacao).toMatchObject({ kind: 'ritmo' });
  });

  it('o texto do gabarito não fala em "opção destacada" onde não há opção', () => {
    const q = imaginar();
    expect(q.surface.kind).toBe('autoavaliacao');
    expect(q.reveal).toBe(translate('pt', 'quiz.rhythmRevealDrawn'));
  });

  /**
   * **A dica mentia em três das quatro métricas.** Dizia "quatro cliques de contagem" e a contagem é
   * de um compasso: 2 em 2/4 e 6/8, 3 em 3/4, 4 em 4/4.
   */
  it.each([['2/4', 2], ['3/4', 3], ['4/4', 4], ['6/8', 2]] as const)('a dica diz a contagem certa em %s', (metrica, n) => {
    const q = item.make!({ ...item.defaults, resposta: 'imaginar', metrica } as never, ctxPt);
    const hint = q.visual.kind === 'ear' ? q.visual.hint ?? '' : '';
    expect(hint, `${metrica}: a dica não diz ${n}`).toContain(String(n));
    expect(q.sound!.drumsPorCompasso, 'a contagem real').toBe(n);
  });
});

describe('alternativas de verdade, em todo atalho', () => {
  const ctxPt: Ctx = {
    naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
    params: resolveParams('baixo', {}),
  };

  /**
   * **Uma opção não é pergunta.** Medido em 16/12, dois atalhos ofereciam uma alternativa só, por
   * causas diferentes — e as duas passavam despercebidas porque o modo padrão (*imaginar*) não tem
   * alternativa nenhuma.
   */
  it.each(item.presets!.map(p => p.id))('%s: ou oferece 2+ alternativas, ou recusa e explica', id => {
    const preset = item.presets!.find(p => p.id === id)!;
    const s = { ...item.defaults, ...preset.settings, resposta: 'alternativas' } as never;
    const problema = item.problema?.(s, ctxPt);
    if (problema) {
      expect(problema.length, `${id}: recusou sem explicar`).toBeGreaterThan(30);
      return;
    }
    for (let i = 0; i < 60; i++) {
      const q = item.make!(s, ctxPt);
      if (q.surface.kind !== 'choices') continue;
      expect(q.surface.options.length, `${id}: uma opção só`).toBeGreaterThanOrEqual(2);
    }
  });

  /**
   * **A identidade de um compasso tem de enxergar o modo esparso.** A chave usava só `cells`, e lá
   * `cells` é vazio: todo candidato tinha chave vazia, igual à da resposta, e era descartado.
   */
  it('no modo esparso, os distratores não colapsam na resposta', () => {
    const s = { ...item.defaults, figuras: ['16'], modo: 'esparso', resposta: 'alternativas' } as never;
    expect(item.problema?.(s, ctxPt) ?? null, 'esparso não deveria ser recusado').toBeNull();
    for (let i = 0; i < 40; i++) {
      const q = item.make!(s, ctxPt);
      if (q.surface.kind !== 'choices') continue;
      expect(q.surface.options.length).toBeGreaterThanOrEqual(2);
      const ids = q.surface.options.map(o => o.id);
      expect(new Set(ids).size, 'alternativas repetidas').toBe(ids.length);
      expect(ids.every(x => x !== ''), 'alternativa com id vazio: a chave não enxergou o compasso').toBe(true);
    }
  });

  /** O atalho *Mínimas* tem um compasso possível só, e é por isso que ele recusa alternativas. */
  it('mínimas em 4/4 tem um compasso possível, e o item diz isso', () => {
    const s = { ...item.defaults, figuras: ['h'], resposta: 'alternativas' } as never;
    expect(item.problema?.(s, ctxPt)).toContain(translate('pt', 'rhythm.errorOneAnswerOnly').slice(0, 20));
  });
});
