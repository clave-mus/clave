import { defineConfig, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { configDefaults } from 'vitest/config'

// Sem `@types/node` no projeto, e não vale acrescentá-lo por uma linha de configuração.
declare const process: { env: Record<string, string | undefined> }

/**
 * Respeita `PORT` quando ele vem do ambiente, para que duas sessões possam subir o dev server ao
 * mesmo tempo sem disputar a 5173. Sem a variável, o Vite escolhe como sempre.
 */
const porta = Number(process.env.PORT)

/**
 * A chave `test` é do vitest, e o `UserConfig` do vite não a conhece. Importar o `defineConfig` do
 * `vitest/config` resolveria o tipo e quebraria o do `plugins` (as duas cópias do tipo `Plugin` no
 * grafo de dependências não são a mesma) — então a extensão fica declarada aqui, que é honesto e não
 * acrescenta dependência nenhuma.
 */
type ConfigComTeste = UserConfig & { test?: { exclude?: string[] } }

const config: ConfigComTeste = {
  plugins: [react()],
  server: Number.isFinite(porta) && porta > 0 ? { port: porta } : {},
  test: {
    /**
     * **Fora da varredura: os worktrees de agente.**
     *
     * O Claude Code cria worktrees em `.claude/worktrees/<id>/`, que são cópias completas do
     * repositório. Sem esta linha o vitest acha os testes das duas árvores e roda **tudo duas
     * vezes** — medido em 16/12: 230 arquivos e 4.468 testes onde havia 115 e 2.244. Além de dobrar
     * o tempo, isso confunde quem lê a falha: o mesmo teste aparece com dois caminhos, e o da cópia
     * pode estar numa branch diferente da que você está olhando.
     */
    exclude: [...configDefaults.exclude, '**/.claude/**'],
  },
}

// https://vite.dev/config/
export default defineConfig(config)
