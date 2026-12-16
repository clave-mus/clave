// O Caminho (decisão 111), e o que não pode deixar de ser verdade nele.
//
// O contrato de saída da `CA-2` é este arquivo: nó apontando para atalho que não existe, nó repetido,
// atalho de Ouvido esquecido, ou ponta que oferece "próximo" — qualquer um desses falha aqui.
//
// **O teste mais importante é o do atalho esquecido.** Sem ele, alguém acrescenta um atalho num item
// de Ouvido, ele não entra no Caminho, e ninguém percebe — que é exatamente o modo de falha que este
// projeto já pagou caro (a tabela de motores do `catalogo.md` dizendo "não existe" por semanas).
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { AMBIENTES } from './ambientes';
import { achatar, caminhoPorId, CAMINHOS, FORA_DO_CAMINHO, noDoAtalho, nosFantasma, todosOsNos, vizinhos } from './caminho';
import ptContent from '../i18n/content.pt';
import enContent from '../i18n/content.en';

const ouvido = () => caminhoPorId('ouvido')!;
const chave = (n: { itemId: string; presetId: string }) => `${n.itemId}/${n.presetId}`;

describe('a estrutura', () => {
  it('todo nó aponta para um atalho que existe', () => {
    expect(nosFantasma()).toEqual([]);
  });

  it('nenhum nó se repete, nem dentro de um Caminho nem entre eles', () => {
    const todos = todosOsNos().map(chave);
    expect(new Set(todos).size).toBe(todos.length);
  });

  it('a ordem achatada tem exatamente os nós da árvore', () => {
    for (const c of CAMINHOS) {
      const naArvore = c.linhas.reduce((a, l) => a + l.secoes.reduce((b, s) => b + s.nos.length, 0), 0);
      expect(achatar(c), c.id).toHaveLength(naArvore);
    }
  });

  it('os índices da ordem achatada são 0..n-1, em sequência', () => {
    for (const c of CAMINHOS) {
      expect(achatar(c).map(n => n.indice), c.id).toEqual(achatar(c).map((_, i) => i));
    }
  });

  it('nenhuma seção é vazia — seção vazia é título sem conteúdo', () => {
    for (const c of CAMINHOS) for (const l of c.linhas) for (const s of l.secoes) {
      expect(s.nos.length, `${c.id}/${l.id}/${s.id}`).toBeGreaterThan(0);
    }
  });

  it('as linhas fora do eixo vêm depois das que estão nele', () => {
    for (const c of CAMINHOS) {
      const i = c.linhas.findIndex(l => l.foraDoEixo);
      if (i < 0) continue;
      expect(c.linhas.slice(i).every(l => l.foraDoEixo), c.id).toBe(true);
    }
  });
});

describe('o trilho', () => {
  it('anterior e próximo são os vizinhos imediatos na ordem de leitura', () => {
    const ordem = achatar(ouvido());
    for (let i = 0; i < ordem.length; i++) {
      const v = vizinhos(ouvido(), ordem[i].itemId, ordem[i].presetId)!;
      expect(v.anterior && chave(v.anterior)).toBe(i > 0 ? chave(ordem[i - 1]) : undefined);
      expect(v.proximo && chave(v.proximo)).toBe(i < ordem.length - 1 ? chave(ordem[i + 1]) : undefined);
    }
  });

  // Decisão 111: "o último nó não tem próximo, e nada é dito". Não é fim, não é volta ao começo.
  it('o último nó de cada Caminho não oferece próximo', () => {
    for (const c of CAMINHOS) {
      const ordem = achatar(c);
      const ultimo = ordem[ordem.length - 1];
      expect(vizinhos(c, ultimo.itemId, ultimo.presetId)!.proximo, c.id).toBeUndefined();
    }
  });

  it('o primeiro nó não oferece anterior', () => {
    for (const c of CAMINHOS) {
      const primeiro = achatar(c)[0];
      expect(vizinhos(c, primeiro.itemId, primeiro.presetId)!.anterior, c.id).toBeUndefined();
    }
  });

  it('`trocaDeSecao` acende exatamente na borda de seção, e em nenhum outro lugar', () => {
    const ordem = achatar(ouvido());
    for (let i = 0; i < ordem.length - 1; i++) {
      const v = vizinhos(ouvido(), ordem[i].itemId, ordem[i].presetId)!;
      expect(v.trocaDeSecao, `${chave(ordem[i])} → ${chave(ordem[i + 1])}`)
        .toBe(ordem[i].secaoId !== ordem[i + 1].secaoId);
    }
  });

  it('nó que não está no Caminho devolve nulo, em vez de fingir uma posição', () => {
    expect(vizinhos(ouvido(), 'ouvido-tecla', 'sem-ancora')).toBeNull();
    expect(vizinhos(ouvido(), 'nao-existe', 'nada')).toBeNull();
  });

  it('`noDoAtalho` encontra o nó, e só devolve algo para atalho que é nó', () => {
    expect(noDoAtalho('ouvido-tecla', 'tonica-e-quinta')?.indice).toBe(0);
    expect(noDoAtalho('ouvido-tecla', 'sem-ancora')).toBeNull();
    // Atalho de fora de Ouvido: existe no catálogo, não é nó de Caminho nenhum.
    expect(noDoAtalho('nota-na-pauta', 'ler')).toBeNull();
  });
});

describe('a cobertura dos atalhos de Ouvido', () => {
  const daArea = [...EXERCISES, ...AMBIENTES]
    .filter(i => (i as unknown as { primaryModule: string }).primaryModule === 'ouvido')
    .flatMap(i => (i.presets ?? []).map(p => `${i.id}/${p.id}`));

  it('há atalhos de ouvido para cobrir (senão este arquivo não afirma nada)', () => {
    expect(daArea.length).toBeGreaterThanOrEqual(80);
  });

  /**
   * **Atalho novo em item de Ouvido precisa de lugar.** Ou ele entra num Caminho, ou ele é declarado
   * em `FORA_DO_CAMINHO` com o motivo. O que não pode é ficar sem lugar em silêncio.
   */
  it('todo atalho de Ouvido está num Caminho ou declarado fora, com motivo', () => {
    const colocados = new Set([...todosOsNos().map(chave), ...FORA_DO_CAMINHO.map(chave)]);
    const semLugar = daArea.filter(k => !colocados.has(k));
    expect(semLugar, 'atalho de Ouvido sem lugar: ponha num Caminho ou declare em FORA_DO_CAMINHO').toEqual([]);
  });

  it('o que está fora do Caminho está fora de propósito, e diz por quê', () => {
    for (const f of FORA_DO_CAMINHO) {
      expect(f.motivo.length, chave(f)).toBeGreaterThan(30);
      expect(noDoAtalho(f.itemId, f.presetId), `${chave(f)} está fora e dentro ao mesmo tempo`).toBeNull();
    }
  });

  it('nenhum Caminho aponta para atalho de outra área', () => {
    for (const n of todosOsNos()) expect(daArea, chave(n)).toContain(chave(n));
  });
});

describe('o texto de cada passo existe nos dois idiomas', () => {
  type Conteudo = { caminhos: Record<string, {
    nome: string; apoio: string;
    linhas: Record<string, { nome: string; apoio: string; secoes: Record<string, string> }>;
    passos: Record<string, Record<string, string>>;
  }> };
  const conteudo = { pt: ptContent as unknown as Conteudo, en: enContent as unknown as Conteudo };

  it.each(['pt', 'en'] as const)('%s: todo Caminho, linha e seção tem nome', locale => {
    const c = conteudo[locale].caminhos;
    for (const cam of CAMINHOS) {
      expect(c[cam.id]?.nome, `${cam.id}.nome`).toBeTruthy();
      for (const l of cam.linhas) {
        expect(c[cam.id].linhas[l.id]?.nome, `${cam.id}.${l.id}.nome`).toBeTruthy();
        for (const s of l.secoes) {
          expect(c[cam.id].linhas[l.id].secoes[s.id], `${cam.id}.${l.id}.${s.id}`).toBeTruthy();
        }
      }
    }
  });

  /**
   * A frase do passo não é enfeite: a `CA-0` exige **uma frase por passo** dizendo o que muda dali
   * para o próximo. Nó que não consegue justificar a posição é nó cuja posição é chute.
   */
  it.each(['pt', 'en'] as const)('%s: todo nó tem a frase do passo', locale => {
    for (const n of todosOsNos()) {
      const frase = conteudo[locale].caminhos[n.caminhoId]?.passos?.[n.itemId]?.[n.presetId];
      expect(frase, `falta a frase de ${chave(n)} em ${locale}`).toBeTruthy();
    }
  });

  it('não sobra frase de passo que não é nó de nenhum Caminho', () => {
    const nos = new Set(todosOsNos().map(n => `${n.caminhoId}|${chave(n)}`));
    const sobrando: string[] = [];
    for (const [camId, cam] of Object.entries(conteudo.pt.caminhos)) {
      for (const [itemId, presets] of Object.entries(cam.passos ?? {})) {
        for (const presetId of Object.keys(presets)) {
          if (!nos.has(`${camId}|${itemId}/${presetId}`)) sobrando.push(`${camId}/${itemId}/${presetId}`);
        }
      }
    }
    expect(sobrando, 'frase de passo sem nó: o nó saiu do Caminho e o texto ficou').toEqual([]);
  });
});
