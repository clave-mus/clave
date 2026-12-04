// **Onde o toque é a resposta, a superfície é o exercício** — a varredura de 30/11, a pedido dele:
// *"faça uma varredura pelo catálogo e procure onde o modo foco pode ser útil, e aplique ele nesses
// lugares"*.
//
// A regra que a varredura aplicou: **se a pessoa responde tocando na superfície, ela declara foco**
// (e `alto`, no braço). Onde a superfície é só o enunciado — o braço marcado de "que nota é essa" —,
// não: ali o foco do Player não tem o que fazer, porque a resposta mora noutro lugar da tela.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { isSeries, type Ctx, type SeriesItem } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';

/** Os eixos que fazem um item mostrar superfície de toque. Varrer só o padrão esconde a metade. */
const EIXOS: Record<string, unknown>[] = [{}, { direcao: 'achar' }, { direcao: 'desenhar' }, { direcao: 'montar' },
  { direcao: 'construir' }, { onde: 'teclado' }, { onde: 'baixo' }, { superficie: 'braco' }, { superficie: 'teclado' },
  { instrumento: 'piano' }, { instrumento: 'baixo' }];

describe('a varredura', () => {
  it('toda superfície em que se responde tocando declara foco', () => {
    const faltando: string[] = [];
    for (const item of EXERCISES.filter(isSeries) as SeriesItem[]) {
      for (const perfil of ['baixo', 'piano'] as const) {
        const c: Ctx = { naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
          params: resolveParams(perfil, {}) };
        const configs = [...EIXOS, ...(item.presets ?? []).map(p => p.settings),
          ...EIXOS.flatMap(e => (item.presets ?? []).map(p => ({ ...p.settings, ...e })))];
        for (const extra of configs) {
          const base = { ...item.defaults, ...(item.defaultsDo?.(c) ?? {}), ...extra };
          if (item.problema?.(base as never, c)) continue;
          let q; try { q = item.make(base as never, c); } catch { continue; }
          const sf = q.surface;
          if (sf.kind !== 'fretboard' && sf.kind !== 'keyboard') continue;
          if (sf.foco !== true) faltando.push(`${item.id} · ${sf.kind} · ${JSON.stringify(extra).slice(0, 40)}`);
        }
      }
    }
    expect([...new Set(faltando)], 'superfície de toque sem foco declarado').toEqual([]);
  });

  /** No braço, o toque também pede o espaçamento de dedo — 24 px por corda é metade de um alvo. */
  it('todo braço de resposta declara o espaçamento alto', () => {
    const faltando: string[] = [];
    for (const item of EXERCISES.filter(isSeries) as SeriesItem[]) {
      const c: Ctx = { naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
        params: resolveParams('baixo', {}) };
      const configs = [...EIXOS, ...(item.presets ?? []).map(p => p.settings)];
      for (const extra of configs) {
        const base = { ...item.defaults, ...(item.defaultsDo?.(c) ?? {}), ...extra };
        if (item.problema?.(base as never, c)) continue;
        let q; try { q = item.make(base as never, c); } catch { continue; }
        if (q.surface.kind === 'fretboard' && q.surface.alto !== true) {
          faltando.push(`${item.id} · ${JSON.stringify(extra).slice(0, 40)}`);
        }
      }
    }
    expect([...new Set(faltando)], 'braço de resposta sem espaçamento de dedo').toEqual([]);
  });
});

/**
 * **O braço não pode pular quando a resposta entra** — ele relatou em 01/12: *"eles ficam mudando o
 * layout quando aparece o botão de próximo (fica deslocando tudo pra cima)"*.
 *
 * Medido na tela antes de mexer, em 812×375: ao responder entravam a faixa de resultado (27 px) e
 * duas linhas abaixo do braço (65 px), e o palco centrado subia tudo. Depois: **0 px de
 * deslocamento**, com o avançar na linha do disco e a linha de baixo existindo sempre.
 *
 * O que este teste guarda é a estrutura que sustenta isso — o resto é CSS, e CSS se mede na tela.
 */
describe('o palco do braço não se mexe', () => {
  it('a revelação e o avançar não dependem de a pergunta ter sido respondida para existir', () => {
    // A linha de baixo é declarada sempre no `Stage`; aqui se guarda o que o item promete: uma
    // pergunta de braço com `foco` tem revelação para mostrar quando se erra.
    const c: Ctx = { naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
      params: resolveParams('baixo', {}) };
    for (const item of EXERCISES.filter(isSeries) as SeriesItem[]) {
      for (const extra of EIXOS) {
        const base = { ...item.defaults, ...(item.defaultsDo?.(c) ?? {}), ...extra };
        if (item.problema?.(base as never, c)) continue;
        let q; try { q = item.make(base as never, c); } catch { continue; }
        if (q.surface.kind !== 'fretboard' || q.surface.foco !== true) continue;
        expect(q.reveal, `${item.id}: braço em foco sem revelação`).toBeTruthy();
      }
    }
  });
});
