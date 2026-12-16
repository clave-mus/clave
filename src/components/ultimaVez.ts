// Como a marca de "última vez" se escreve (decisão 111, CA-5).
//
// Mora fora do componente por dois motivos: exportar função ao lado de componente quebra o fast
// refresh do Vite, e esta tem lógica que vale testar — a virada do dia é por **data civil**, não por
// 24 horas corridas, senão praticar às 23h e olhar às 8h da manhã seguinte diria "hoje".
//
// **Escala humana, sem contagem.** Não é tempo acumulado nem número de sessões: é a data da última
// vez, que responde "por onde eu retomo" sem afirmar domínio nenhum.
export type TextoDeQuando = (k: 'caminho.hoje' | 'caminho.ontem' | 'caminho.dias', v?: Record<string, string | number>) => string;

const DIA = 24 * 60 * 60 * 1000;
const meiaNoite = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);

export function quando(at: number, locale: string, t: TextoDeQuando, agora = Date.now()): string {
  const dias = Math.round((meiaNoite(agora) - meiaNoite(at)) / DIA);
  if (dias <= 0) return t('caminho.hoje');
  if (dias === 1) return t('caminho.ontem');
  if (dias < 30) return t('caminho.dias', { n: dias });
  return new Date(at).toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en-GB', { day: '2-digit', month: 'short' });
}
