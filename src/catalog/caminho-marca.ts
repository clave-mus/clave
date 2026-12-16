// A marca de "última vez" nos nós do Caminho (decisão 111, tarefa CA-5).
//
// **Derivada, não guardada.** `Activity` já grava `snapshot.settings` e `snapshot.params`, e
// `atalhoEmVigor` já é função pura — então a data sai de rodar uma contra a outra sobre o histórico
// que existe. Nenhum campo novo, nenhuma migração, e **vale retroativamente**.
//
// Três regras da decisão, e as três moram aqui:
//
//   - **a marca é a DATA da última vez**, não tempo acumulado nem contagem de perguntas;
//   - **nó sem registro não devolve nada** — `undefined`, nunca zero. Zero desenhado vira lista de
//     pendências, que é o defeito que matou o streak;
//   - **prática fora do trilho não conta para ninguém.** Se a pessoa mexeu no painel até nenhum atalho
//     valer, aquela sessão não pertence a nó nenhum. Contar para o nó de onde ela saiu faria a marca
//     mentir, e é assim que `atalhoEmVigor` já pensa.
//
// ⚠️ **A janela é a do histórico**: ele guarda 500 práticas (`state/store.ts`). Prática mais antiga
// que isso já não existe para ninguém, então a marca some junto — e a tela diz isso.
import type { Activity } from '../state/store';
import type { GlobalParams } from './params';
import { atalhoEmVigor } from './atalhos';
import { itemById } from './index';
import { isSeries, type Ctx, type SettingValue } from './types';
import { todosOsNos } from './caminho';

/** A chave de um nó: é o que a tela usa para procurar a marca. */
export const chaveDoNo = (itemId: string, presetId: string) => `${itemId}/${presetId}`;

/**
 * Qual atalho do item estava em vigor nesta prática — ou `null`, que é o caso comum de quem
 * configura à mão.
 *
 * `base` é o padrão estático do item. **Não resolve `defaultsDo`**, de propósito: aquilo depende do
 * instrumento do perfil *de agora*, e a prática aconteceu com o instrumento daquele dia, que o
 * snapshot guardou. Usar o de agora faria a marca mudar de nó quando a pessoa trocasse de
 * instrumento no perfil, o que seria reescrever o passado.
 */
export function atalhoDaPratica(a: Activity): string | null {
  const def = itemById[a.id];
  if (!def || !isSeries(def) || !def.presets?.length) return null;
  const settings = a.snapshot?.settings;
  if (!settings) return null; // atividade anterior à F3-9: não dá para atribuir, e tudo bem
  const base = def.defaults;
  const pratica = a.snapshot?.params as Partial<GlobalParams> | undefined;
  const achado = def.presets.find(p =>
    atalhoEmVigor(def, p, settings as Record<string, SettingValue>, base, pratica as GlobalParams | undefined));
  return achado?.id ?? null;
}

/**
 * **A última vez em cada nó**, em milissegundos. Só contém nó que de fato foi praticado: a ausência
 * de chave é a resposta "nunca", e a tela não desenha nada nesse caso.
 */
export function ESTADO_DO_CAMINHO(history: readonly Activity[]): Map<string, number> {
  const nos = new Set(todosOsNos().map(n => chaveDoNo(n.itemId, n.presetId)));
  const out = new Map<string, number>();
  for (const a of history) {
    const presetId = atalhoDaPratica(a);
    if (!presetId) continue;
    const chave = chaveDoNo(a.id, presetId);
    if (!nos.has(chave)) continue; // atalho que não é nó de Caminho nenhum
    const antes = out.get(chave);
    if (antes === undefined || a.at > antes) out.set(chave, a.at);
  }
  return out;
}

/**
 * A última vez num nó só. Existe para o painel do exercício, onde a pergunta é sobre **este** atalho
 * e montar o mapa inteiro seria desperdício.
 */
export function ultimaVezNoNo(history: readonly Activity[], itemId: string, presetId: string): number | undefined {
  let ultima: number | undefined;
  for (const a of history) {
    if (a.id !== itemId || atalhoDaPratica(a) !== presetId) continue;
    if (ultima === undefined || a.at > ultima) ultima = a.at;
  }
  return ultima;
}

/** Só para teste e para a tela do exercício: o `Ctx` não entra na conta da marca. */
export type SemCtx = Omit<Ctx, 'params'>;
