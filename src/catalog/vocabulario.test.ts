// **O app não classifica quem lê** — a regra da decisão 100 virada em teste.
//
// A decisão 100 afirma, desde 09/11, existir um teste recusando nome de atalho com número, "nível",
// "básico", "avançado", "fácil" ou "difícil". **Ele não existia** — só o documento impedia. Entrou em
// 16/12 pela `CA-4`, primeiro para os rótulos do Caminho, e aqui também para **os 125 nomes de
// atalho do catálogo**, nos dois idiomas.
//
// ## Por que a regra do número vale para seção e NÃO vale para nome de atalho
//
// Medido ao escrever este teste: aplicada aos nomes de atalho, a regra "começa por número" acusa **um
// caso, e é falso positivo** — `backing/blues` em inglês é `"12-bar blues"`, onde 12 é a quantidade de
// compassos. Conteúdo, não degrau.
//
// Então o recorte é por **o que o número afirma**, não pela presença dele:
//
//   - em **nome de linha e de seção**, um número na frente afirma posição numa escada, e é recusado;
//   - em **nome de atalho**, o número costuma ser o conteúdo ("três notas", "12 compassos"), e só o
//     vocabulário de nível é recusado.
//
// A frase de um passo é prosa e fica fora das duas regras, pelo mesmo motivo, com mais folga ainda.
import { describe, expect, it } from 'vitest';
import { CAMINHOS } from './caminho';
import { ITEMS } from './index';
import ptUI from '../i18n/pt';
import enUI from '../i18n/en';
import ptContent from '../i18n/content.pt';
import enContent from '../i18n/content.en';

const UI = { pt: ptUI, en: enUI };
const CONTENT = { pt: ptContent, en: enContent };
const LOCALES = ['pt', 'en'] as const;

/** Palavras que rotulam a pessoa em vez de descrever o conteúdo, nos dois idiomas. */
const PROIBIDAS = [
  'nível', 'nivel', 'level', 'básico', 'basico', 'basic', 'avançado', 'avancado', 'advanced',
  'fácil', 'facil', 'easy', 'difícil', 'dificil', 'hard', 'iniciante', 'beginner',
  'intermediário', 'intermediario', 'intermediate', 'expert',
];

/** Os nomes que a pessoa lê na estrutura: Caminho, linha e seção. Prosa de apoio fica de fora. */
function nomes(locale: (typeof LOCALES)[number]): [string, string][] {
  const out: [string, string][] = [];
  const cams = CONTENT[locale].caminhos as unknown as Record<string, {
    nome: string; linhas: Record<string, { nome: string; secoes: Record<string, string> }>;
  }>;
  for (const c of CAMINHOS) {
    out.push([`${c.id}.nome`, cams[c.id].nome]);
    for (const l of c.linhas) {
      out.push([`${c.id}.${l.id}.nome`, cams[c.id].linhas[l.id].nome]);
      for (const s of l.secoes) out.push([`${c.id}.${l.id}.${s.id}`, cams[c.id].linhas[l.id].secoes[s.id]]);
    }
  }
  return out;
}

const rotulosDoTrilho = (locale: (typeof LOCALES)[number]) =>
  Object.entries(UI[locale].caminho as unknown as Record<string, string>);

/** O texto de um nome de atalho, no idioma — a chave é montada e pode não existir. */
function nomeDoAtalho(chave: string, locale: (typeof LOCALES)[number]): string {
  let n: unknown = UI[locale];
  for (const parte of chave.split('.')) n = (n as Record<string, unknown> | undefined)?.[parte];
  return typeof n === 'string' ? n : '';
}

describe('nenhum nome de atalho classifica quem lê', () => {
  const atalhos = ITEMS.flatMap(i => (i.presets ?? []).map(p => [`${i.id}/${p.id}`, p.nome as string] as const));

  it('há atalhos para conferir (senão este bloco não afirma nada)', () => {
    expect(atalhos.length).toBeGreaterThanOrEqual(100);
  });

  it.each(LOCALES)('%s: nenhum dos nomes usa palavra de nível', locale => {
    for (const [onde, chave] of atalhos) {
      const texto = nomeDoAtalho(chave, locale);
      expect(texto, `${onde}: a chave ${chave} não tem texto em ${locale}`).toBeTruthy();
      for (const p of PROIBIDAS) {
        expect(texto.toLowerCase(), `${onde}: "${texto}" contém "${p}"`).not.toContain(p);
      }
    }
  });
});

describe('o Caminho não classifica quem lê', () => {
  it.each(LOCALES)('%s: nenhum nome de linha ou seção usa palavra de nível', locale => {
    for (const [onde, texto] of nomes(locale)) {
      for (const p of PROIBIDAS) {
        expect(texto.toLowerCase(), `${onde}: "${texto}" contém "${p}"`).not.toContain(p);
      }
    }
  });

  it.each(LOCALES)('%s: nenhum rótulo do trilho usa palavra de nível', locale => {
    for (const [chave, texto] of rotulosDoTrilho(locale)) {
      for (const p of PROIBIDAS) {
        expect(texto.toLowerCase(), `caminho.${chave}: "${texto}" contém "${p}"`).not.toContain(p);
      }
    }
  });

  it.each(LOCALES)('%s: nenhum nome de linha ou seção começa por número', locale => {
    for (const [onde, texto] of nomes(locale)) {
      expect(texto, `${onde}: "${texto}" começa por número — isso afirma degrau`).not.toMatch(/^\s*\d/);
    }
  });

  /**
   * **O botão do trilho não pode ser o botão de próxima pergunta.** Os dois moram na mesma tela, e em
   * inglês isto já tinha acontecido: `player.next` é "Next ↵" e o trilho dizia "Next: …".
   *
   * A conta é pela PRIMEIRA palavra, que é o que a pessoa lê de relance.
   */
  it.each(LOCALES)('%s: o botão de seguir no trilho não repete a palavra do "próxima pergunta"', locale => {
    const primeira = (s: string) => s.toLowerCase().replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/)[0];
    const doPlayer = primeira((UI[locale].player as unknown as Record<string, string>).next);
    for (const chave of ['proximo', 'anterior', 'trocaDeSecao'] as const) {
      const doTrilho = primeira((UI[locale].caminho as unknown as Record<string, string>)[chave]);
      expect(doTrilho, `caminho.${chave} começa com "${doTrilho}", igual a player.next`).not.toBe(doPlayer);
    }
  });
});
