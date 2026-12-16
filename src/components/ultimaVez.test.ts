// A virada do dia é por DATA CIVIL, não por 24 horas corridas — senão praticar às 23h e abrir o app
// às 8h da manhã seguinte diria "hoje", que é falso para quem está olhando.
import { describe, expect, it } from 'vitest';
import { quando } from './ultimaVez';

const t = ((k: string, v?: Record<string, string | number>) => (v ? `${k}:${v.n}` : k)) as Parameters<typeof quando>[2];
const em = (iso: string) => new Date(iso).getTime();

describe('como a última vez se escreve', () => {
  const agora = em('2026-12-16T08:00:00');

  it('mesmo dia é "hoje"', () => {
    expect(quando(em('2026-12-16T01:00:00'), 'pt', t, agora)).toBe('caminho.hoje');
  });

  it('ontem às 23h é "ontem", e não "hoje" por ter menos de 24 horas', () => {
    expect(quando(em('2026-12-15T23:00:00'), 'pt', t, agora)).toBe('caminho.ontem');
  });

  it('dias contados por data civil', () => {
    expect(quando(em('2026-12-13T23:00:00'), 'pt', t, agora)).toBe('caminho.dias:3');
  });

  it('a partir de um mês vira data, porque "há 94 dias" não ajuda ninguém', () => {
    expect(quando(em('2026-09-13T12:00:00'), 'pt', t, agora)).toMatch(/\d{2}/);
    expect(quando(em('2026-09-13T12:00:00'), 'pt', t, agora)).not.toContain('caminho.');
  });

  it('data no futuro não vira número negativo', () => {
    expect(quando(em('2026-12-20T12:00:00'), 'pt', t, agora)).toBe('caminho.hoje');
  });
});
