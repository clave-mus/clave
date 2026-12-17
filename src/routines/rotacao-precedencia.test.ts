// **A instância vence a rotação nos OITO eixos** — 17/12/2026.
//
// Até aqui a precedência era contraditória, em duas linhas vizinhas da Sessão: para `params` a
// instância vencia (decisão 97, documentado) e para `settings` a **rotação vencia**, calada. Como
// `ALVO_DA_ROTACAO` manda `tonalidade` e `regiao` para `params` e os outros seis para `settings`, a
// mesma colisão se resolvia de um jeito ou do outro conforme o eixo escolhido — e só o caso da
// tonalidade era avisado na tela.
//
// A regra do `camadas.md` é "a mais específica vence", com duas exceções nomeadas. Os seis eram uma
// terceira, não documentada e contrária à regra.
import { describe, expect, it } from 'vitest';
import { ALVO_DA_ROTACAO, etapaDesligaARotacao, resolverComRotacao } from './rotacao';
import { ROTACIONAVEIS, FORMATO_ROTINA, type Instancia, type Rotacionavel, type Rotina } from './types';

const comRotacao = (param: Rotacionavel, valor: unknown, inst: Partial<Instancia>): Rotina => ({
  formato: FORMATO_ROTINA, id: 'r', nome: 'T', modo: 'guiado', embaralhar: false, params: {},
  etapas: [{ id: 'e', politica: 'ordem', instancias: [{ itemId: 'ouvido-acorde', settings: {}, ...inst } as Instancia] }],
  rotacao: { param, valores: [valor], posicao: 0, avanco: { kind: 'manual' }, visitas: [] },
} as Rotina);

/**
 * O que a execução de fato usa — **a função que a Sessão chama**, não uma cópia dela.
 *
 * A primeira versão deste arquivo repetia a conta aqui dentro, e aí desfazer a precedência na tela
 * deixava o teste verde: ele guardava a cópia, não o app.
 */
const resolvido = (r: Rotina) => resolverComRotacao(r, r.etapas[0].instancias[0]);

describe('a etapa desliga a rotação, em todos os eixos', () => {
  it('os oito eixos estão cobertos (senão este arquivo afirma menos do que diz)', () => {
    expect(ROTACIONAVEIS.length).toBe(8);
    for (const p of ROTACIONAVEIS) expect(ALVO_DA_ROTACAO[p], p).toBeDefined();
  });

  it.each([...ROTACIONAVEIS])('%s: a instância que declara o eixo vence a rotação', param => {
    const alvo = ALVO_DA_ROTACAO[param];
    const daRotacao = alvo.kind === 'param' ? { lo: 1, hi: 2 } : 'da-rotacao';
    const daEtapa = alvo.kind === 'param' ? { lo: 9, hi: 9 } : 'da-etapa';
    const inst = alvo.kind === 'param' ? { params: { [alvo.key]: daEtapa } } : { settings: { [alvo.id]: daEtapa } };
    const r = comRotacao(param, daRotacao, inst as Partial<Instancia>);

    expect(etapaDesligaARotacao(r, r.etapas[0].instancias[0]), `${param}: a colisão não foi detectada`).toBe(true);
    const fim = resolvido(r);
    const valor = alvo.kind === 'param'
      ? (fim.params as Record<string, unknown>)[alvo.key]
      : fim.settings[alvo.id];
    expect(valor, `${param}: a rotação sobrescreveu a etapa`).toEqual(daEtapa);
  });

  it.each([...ROTACIONAVEIS])('%s: sem declaração na etapa, a rotação vale', param => {
    const alvo = ALVO_DA_ROTACAO[param];
    const daRotacao = alvo.kind === 'param' ? { lo: 1, hi: 2 } : 'da-rotacao';
    const r = comRotacao(param, daRotacao, {});
    expect(etapaDesligaARotacao(r, r.etapas[0].instancias[0])).toBe(false);
    const fim = resolvido(r);
    const valor = alvo.kind === 'param'
      ? (fim.params as Record<string, unknown>)[alvo.key]
      : fim.settings[alvo.id];
    expect(valor, `${param}: a rotação não chegou`).toEqual(daRotacao);
  });

  it('sem rotação, não há colisão para avisar', () => {
    const sem = { ...comRotacao('tonalidade', { lo: 1, hi: 2 }, {}), rotacao: undefined } as Rotina;
    expect(etapaDesligaARotacao(sem, sem.etapas[0].instancias[0])).toBe(false);
  });
});
