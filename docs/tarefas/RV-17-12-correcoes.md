# RV · As correções de 17/12/2026

Lista que o Paulo anotou **revisando o app**, e as seis decisões que ele tomou sobre ela na mesma
conversa. A reforma de "Notas sobre o acorde" saiu desta lista e tem documento próprio:
[`NA-notas-sobre-o-acorde.md`](NA-notas-sobre-o-acorde.md).

## 👤 As seis decisões

| # | decisão dele |
|---|---|
| 1 | **Intervalos compostos entram** — 9ª, 10ª, 11ª — no melódico e no harmônico. No "Que nota tocou?" isso quer dizer **a janela**: a nota pode estar até uma 11ª da referência, não que haja intervalo a nomear. |
| 2 | Escolher **só maiores e menores** na "Nota em várias funções" se faz **reaproveitando a seleção por qualidade** que o `ouvido-acorde` já tem — não uma chave nova (decisão 15). |
| 3 | Em ritmo, o gabarito se **vê**: o botão vira "ver a resposta", e ouvir fica como extra. **Isto muda o contrato da autoavaliação**, que hoje exige ouvir o pedaço marcado como gabarito. |
| 4 | O piano em foco ganha **três estados visuais distintos** — a tecla que você tocou, a certa, e a referência — e **a referência recusa o toque**. Sem maquete prévia: ele autorizou direto. |
| 5 | A grade de **família × grau** fica a meu critério, com duas restrições dele: *"não gosto de rolar na horizontal no mobile"* e *"use bons princípios de UX"*. |
| 6 | **A ordem**: defeitos pequenos → ritmo → a tarefa NA → intervalos compostos. |

## Defeitos, com a causa onde eu já a tenho

### ✅ A oitava "sorteada" não sorteia — ela persegue a nota

`ouvido-tecla`, e os dois ramos fazem coisas de natureza diferente:

```ts
s.oitavaDaReferencia === 'sorteada'
  ? tonicaDeContexto(ctx, alvo)                               // segue a nota-alvo
  : naFaixa((Number(...) + 1) * 12 + pc, faixa, preferida)    // respeita a faixa
```

Por isso ela sobe ao agudo: não varia, **acompanha o alvo**. A tela ainda recorta as oitavas viáveis
por `opcoesDe` e o gerador ignora o recorte.

**Pronto quando:** em 2000 sorteios, com a região padrão de baixo, **toda referência cai nas oitavas
que a superfície alcança** — e o ramo sorteado passa pela mesma `naFaixa` do ramo fixo.

### ⏳ O áudio do ritmo se sobrepõe a si mesmo (bloqueado)

Relato dele: *"às vezes o áudio se sobrepõe, tocando a resposta por cima dela mesma, em um tempo
deslocado"*. **Pronto quando:** tocar a resposta duas vezes seguidas não produz dois agendamentos
vivos — medido no agendamento, não no ouvido.

### ✅ O piano em foco não cabe no celular deitado

O `min-height: 170px` do teclado em foco foi calibrado para o **braço** (casa de 27 px no pior caso)
e o teclado herdou. **Pronto quando:** a 812×375 o palco inteiro cabe sem rolagem, com a tecla branca
em pelo menos 32 px de largura — medido no navegador.

### ✅ O enunciado repetido na "Nota em várias funções"

Reproduzido medindo, e a causa era maior que o item: **o anti-eco é inerte em toda autoavaliação**,
porque ali o gabarito é sempre `facil` e a assinatura fica constante. Dez itens. Ver o commit
`fix(sorteio)` — 27,2% de repetição em seguida no atalho `so-fundamental`, hoje 0%.

Parte do relato, porém, é **aritmética e não defeito**: com os atalhos dele o espaço tem de 4 a 12
perguntas. Com quatro, repetir é inevitável; o que se consertou foi repetir *em seguida*.

## Não faça

- **Não encoste em `src/theory/rhythm-gen.ts` enquanto a outra frente estiver nele** (em 17/12 ela
  estava). O item de ritmo espera essa frente soltar.
- **Não invente nome de intervalo composto** nos dois idiomas sem passar pelo Paulo: `fala.ts` tem
  vocabulário fechado, e termo novo lá é arquivo de áudio a gerar.
- **Não mexa no contrato da autoavaliação** para além do ritmo sem dizer: ele vale para o catálogo
  inteiro.


---

## Onde isto parou, em 17/12

Feito, no ramo `RV-17-12-correcoes`:

| | |
|---|---|
| a oitava sorteada | no baixo, a oitava 2 nunca saía; agora sai em metade das rodadas |
| o piano em foco | 229 → 173 px; a fileira de respostas voltou para dentro da tela |
| os três estados do teclado | tocada com contorno, certa preenchida, referência tracejada e inerte |
| a grade de família × grau | 3 colunas × 7 linhas, botão de 107 × 44 px, sem rolagem horizontal |
| o eco na autoavaliação | 27,2% → 0% de repetição em seguida, em dez itens |
| a escolha fina de qualidade | "só maiores e menores" agora existe, pelo controle do `ouvido-acorde` |

**Falta, e está bloqueado:** o "que ritmo é esse?" — a outra frente estava dentro do
`src/theory/rhythm-gen.ts` em 17/12. É o bloco (b) da ordem que ele aprovou.

**Falta, e é tarefa própria:** os intervalos compostos (9ª, 10ª, 11ª), que mexem no teto de doze
semitons do app inteiro — bloco (d).
