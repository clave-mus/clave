// **O vocabulário do Caminho** — a regra da decisão 100 virada em teste, que era o que faltava.
//
// A decisão 100 afirma existir um teste recusando nome de atalho com número, "nível", "básico",
// "avançado", "fácil" ou "difícil". **Ele não existia** — só o documento impedia. A `CA-4` passou a
// exigi-lo, e é este arquivo.
//
// O recorte é **nome e rótulo, não prosa**: a frase de um passo pode e deve dizer "três notas" ou
// "12 compassos de blues", porque ali o número é conteúdo. O que não pode é um nome de linha, de
// seção ou um botão do trilho classificar quem está lendo.
import { describe, expect, it } from 'vitest';
import { CAMINHOS } from './caminho';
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
