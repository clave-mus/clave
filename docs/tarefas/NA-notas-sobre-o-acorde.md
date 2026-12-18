# NA · Notas sobre o acorde

Reforma do `ouvido-celulas`, desenhada com o Paulo em **17/12/2026**, a partir da revisão dele:
*"acho que o exercício está longe do que eu estava imaginando"*.

As maquetes das três telas propostas, e a comparação entre elas, estão no artefato
**Notas sobre o acorde** (17/12). Ele escolheu a **C**.

> ⚠️ **Ordem acordada: esta tarefa não começa antes de a frente do `caminho` comitar.** O
> `src/catalog/caminho.ts` monta quatro nós nos atalhos que esta tarefa remove, e os textos deles já
> estão escritos em `content.pt.ts` / `content.en.ts`. Fazer antes é garantir conflito.

---

## 1. 👤 O que ele decidiu, e que não se rediscute aqui

| decisão | o que significa no código |
|---|---|
| a nota melódica sobre o acorde **sai do `ouvido-campo`** | `melodia`, `notaDaMelodia`, `posicaoDaMelodia`, os três atalhos de melodia e as dez chaves de i18n só dele |
| neste item a nota é **só por cima** | o setting `registro` sai; `acomodarMelodiaEAcorde` passa a ser sempre `'acima'` |
| **a nota 8 sai**; fica só o 1 | o grau 8 é a mesma classe do 1 uma oitava acima — a paleta com os dois testa registro, não grau |
| **"responder o acorde" entra aqui** | a direção que faltava: a nota é dita no enunciado e o acorde é cobrado |
| o acorde é **sempre do campo da tonalidade** | escolher lócrio muda a melodia, não o acorde |
| o modo `relacao` **sai** | nomear a nota contra o acorde contradiz o exercício: em dó maior, sobre o IV, o Si é **7**, não ♭5 |
| a tela é a **proposta C** | a direção no alto, com desenho; abaixo só o que aquela direção precisa |
| o baixo é do **`baixo-de-ouvido`** | e a melodia por baixo some daqui |

**Por que o `relacao` sai, para quem ler isto depois:** o `ouvido-campo` **já nomeia a nota contra a
tonalidade** (`GRAUS_CROMATICOS[semiDaMelodia]`, medido da tônica). Era este item que destoava do
resto do app, não o contrário.

---

## 2. As três armadilhas, achadas antes de escrever código

### `top` faz três trabalhos no mesmo número

Em `make`, `top = semis.length - 1` é ao mesmo tempo:

1. o teto da célula (`celulaDeGraus(top, size)`);
2. o tamanho da paleta de resposta (`degs.slice(0, top + 1)`);
3. **o tamanho do campo harmônico** — `temCampo = top === 7`, e `semis[i % top]` é quem empilha as
   terças do acorde.

Tirar o 8 mexendo em `top` faz ele virar 6: **o campo desliga e o acorde passa a ser empilhado com o
módulo errado.** O som do acorde mudaria em silêncio — o defeito que esta semana inteira foi gasta
caçando. Separe os três antes de remover.

### Quatro nós do caminho perdem o alvo

```
no('ouvido-campo',   'melodia-por-cima')     no('ouvido-campo', 'melodia-sorteada')
no('ouvido-campo',   'melodia-por-baixo')    no('ouvido-celulas', 'melodia-por-baixo')
```

Reaponte os quatro **no mesmo PR**, e remova os textos deles nos dois idiomas.

### O laço do Relações manda `resposta: 'par'` para cá

`lacos.ts` carrega nomes de configuração deste item, e há guarda que falha se a chave sumir.
Acrescentar a direção `acorde` é seguro; **renomear ou remover `par` não é.**

E a fonte `graus` do mãos livres é `{ itemId: 'ouvido-celulas', tamanho: '3' }` — se o tamanho deixar
de aceitar 3, aquela fonte cala.

---

## 3. O que construir

1. **Remover a melodia do `ouvido-campo`** — settings, atalhos, i18n, e o `hint` `holdingNote`.
2. **Tirar o grau 8** da paleta e das células, sem tocar no tamanho do campo.
3. **Separar campo de escala**: o acorde vem do campo da tonalidade em vigor; a escala escolhida
   governa só de que notas a melodia sai.
4. **A direção**, substituindo "como responder": `a nota` · `o acorde` · `os dois`. A do meio é nova
   — enunciado diz a nota, alternativas são os graus do campo. Recuse com texto quando houver um
   acorde só, como o `par` já faz (decisão 13).
5. **Som junto**: a nota e o acorde no mesmo instante, com `comAnterior` (nasceu em 16/12 para o
   `baixo-de-ouvido`) e timbres distintos por `vozPorGrupo`. A folga de registro já é de
   `acomodarMelodiaEAcorde`.
6. **Voicing e teclas**: `voicing: fechado | piano` chamando `voicingsDe` — **sem segunda cópia** —,
   e revelação de teclado como no `nota-comum`.
7. **A tela C** e **os atalhos de doze para cinco** (ficam: tônica, sobre o V, acorde sorteado, campo
   menor, quatro alternativas).

---

## Pronto quando

- O `ouvido-campo` **não oferece melodia nenhuma**: nenhum dos três settings, nenhum dos três
  atalhos, nenhuma das dez chaves, nos dois idiomas.
- Em 2000 sorteios, **em toda escala e todo tamanho, o grau 8 não aparece** — nem na paleta, nem no
  gabarito. (Hoje: 11,3% com uma nota na escala maior; 31,9% no padrão do item.)
- **O acorde de cada grau soa idêntico ao de antes** da remoção do 8 — guarda com as alturas MIDI
  exatas, nos sete graus, tríade e tétrade.
- Escolher **lócrio** muda as notas da melodia e **não muda uma altura do acorde**.
- Na direção `o acorde`: o enunciado diz a nota, as alternativas são os graus do campo, e a
  configuração de um acorde só **recusa com texto** em vez de sortear.
- A nota e o acorde **começam no mesmo instante**, com vozes diferentes — verificado no agendamento,
  não no olho.
- Com voicing de piano, a revelação **desenha as teclas que soaram** — conferido no navegador, com
  as teclas contadas.
- Cinco atalhos, e os quatro nós do caminho apontando para atalhos que existem.
- `npm ci && npm test && npx tsc --noEmit -p tsconfig.app.json && npm run lint` limpos, e **a tela
  medida no navegador a 375 px**: nada abaixo da dobra antes de "Começar".

## Não faça

- **Não funda o item com o `ouvido-campo`.** Foi proposto em 17/12 e ele decidiu o contrário: cada
  item com um papel nítido (acorde / nota sobre acorde / baixo).
- **Não escreva um segundo motor de voicing.** `theory/voicings.ts` é o único (decisão 17/18).
- **Não mexa em `par` nem no nome da chave `resposta`** sem reler `lacos.ts`.
- **Não marque o item como `publicado`** — a revisão musical é passo humano dele (decisão 51).
- **Não comece antes de o `caminho` comitar.**

---

## Onde isto chegou, em 18/12

Feito, no ramo `NA-notas-sobre-o-acorde` (empilhado sobre `RV-17-12-correcoes`):

| | medido |
|---|---|
| a melodia saiu do `ouvido-campo` | 3 controles, 3 atalhos, 3 nós do Caminho, 14 chaves de i18n órfãs |
| o acorde vem do campo da tonalidade | o mesmo acorde em **qualquer** escala, para o mesmo grau |
| o grau 8 saiu | **0 em 5200** gabaritos, nem na paleta |
| a melodia é só por cima | o controle de registro deixou de existir |
| a direção virou o eixo | `nota` · `acorde` · `ambos`, com migração do `resposta` antigo |
| o modo "relação com o acorde" saiu | e com ele a conta que nomeava a nota contra o acorde |
| nota e acorde soam juntos | `comAnterior: [1]`, melodia em `limpo`, acorde na voz da pergunta |
| voicing de piano | fechado dá **1** forma; piano dá **6** |
| ver as teclas | revelação de teclado com o acorde **e** a nota |
| atalhos | **12 → 5** |
| a tela (proposta C) | 3 cartões de 147 × 88,6 px no celular, 9 controles recolhidos em "Mais ajustes", sem rolagem horizontal |

### Duas coisas que a medição derrubou

- **O limite do distrator** caiu de 0,70 para 0,65, porque sem o grau 8 o conjunto de células perdeu
  vizinhos de distância 1: **75,3% → 69,7%**. Estava reprovando pela borda.
- **O guarda "fora de qualquer atalho" parou de medir o que dizia**: ele saía do atalho mexendo em
  `tamanho`, e os cinco atalhos restantes usam `tamanho: '1'` — a chave deixou de distinguir, e o
  comparador passou a ignorá-la. Agora mexe em `graus`.

### Ficou sabido, e não entrou

**O painel abre a 2174 px numa página de 2796**, no celular: tocar em "Personalizar" não muda nada na
tela. Tentei trazer o painel para a vista ao abrir e **não consegui provar que funciona** — o
`scrollIntoView` com `behavior: 'smooth'` é inerte no navegador em que conferi (a mesma chamada sem o
`behavior` rolou para 1589), e com `block: 'nearest'` o contêiner alto não traz os cartões para a
tela. Revertido em vez de embarcado. É provavelmente **a maior parte restante** do *"a interface está
terrível"* — e é tarefa própria, de layout da página do item, não do painel.

👤 **Esperando o ouvido dele:** o timbre `limpo` da melodia (se não separar do piano, trocar por
`orgao` ou `pad` é uma palavra) e se o voicing de piano deve ser o padrão em vez de `fechado`.
