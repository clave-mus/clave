# Comparação cega do timbre do baixo

**Decisão aberta, esperando o ouvido do Paulo.** Pergunta dele em 17/12/2026: *"seria possível o
baixo ter um som melhor que o sintetizado? tipo o do piano?"*

Pode. O piano já toca **amostras de verdade** desde o §7 do `OR-ouvido-relativo.md`, e a máquina é a
mesma — carregamento preguiçoso, sintetizado cobrindo até chegar, service worker guardando. O que
falta não é código: é **escolher**.

## Como ouvir

Abra, no celular ou no navegador:

```
/som-do-baixo?revisao=1
```

Quatro opções, **A a D, sem nome**. Cada uma toca a mesma frase: o mesmo acorde de piano com quatro
notas de baixo embaixo — que é literalmente o `baixo-de-ouvido`. Dá para ouvir *com o acorde* ou *só
o baixo*. Clique em **"É esta"** na que você quiser; só então os nomes aparecem. A ordem é sorteada a
cada visita, então recarregar embaralha de novo.

## Os candidatos

| | O quê | Licença |
|---|---|---|
| **sintetizado** | o de hoje — corda pulsada (Karplus-Strong), calculada em JS | — |
| **dedo** | baixo elétrico Yamaha RBX, tocado com o dedo | **CC0** |
| **palheta** | o mesmo baixo, tocado com palheta | **CC0** |
| **contrabaixo** | contrabaixo acústico solo, pizzicato (VSCO 2 CE) | **CC0** |

As três gravadas são **domínio público**, que é a porta mais limpa das três que o `guardados.md`
admite. O crédito de cada uma está em `public/amostras/baixo-teste/CREDITOS.txt`.

## O que foi feito para o teste ser honesto

Teste de áudio tem vieses conhecidos, e cada um deles foi fechado **medindo**:

- **O mais alto ganha.** Os quatro saem no mesmo volume: as amostras foram normalizadas pelo RMS ao
  do sintetizado (0,092, medido rodando `amostrasDeCorda` com `CORDAS.baixo` em 2,5 s). Decodificadas
  no navegador elas medem 0,0874 — o filtro do MP3 come 0,45 dB —, e `GANHO_DA_AMOSTRA` repõe isso
  exatamente.
- **O desafinado perde.** Cada arquivo foi corrigido para a altura exata pela fundamental **medida**
  (correção máxima aplicada: 0,20 semitom). O pacote do contrabaixo, em particular, tem nome de
  arquivo que não corresponde à altura — medir era a única saída.
- **Cadeia diferente não compara timbre.** Tudo passa por `tocarAmostra`/`tone`, logo pelo `master` e
  seu compressor. Foi para isso que `pianoAmostrado` virou `tocarAmostra`, com o ganho como
  parâmetro: o piano passa `0,3 / pico`, a comparação passa o seu.
- **Nenhuma nota esticada.** As quatro alturas (MIDI 28, 31, 33, 36) são **nativas** em todos os
  pacotes. A diferença que se ouve é só o timbre.
- **O nome contamina.** Ele só aparece depois da escolha.

## Depois que você escolher

**Se for o sintetizado**, some tudo: a pasta `public/amostras/baixo-teste/`, `audio/teste-de-baixo.ts`,
`pages/SomDoBaixo.tsx`, a rota, os textos `bassTest.*` e este arquivo.

**Se for uma das gravadas**, ela entra no molde do piano — `audio/baixo-amostras.ts` espelhando
`piano-amostras.ts` —, e aí há uma coisa a resolver que o teste de propósito não tocou: a faixa do
baixo vai até **Sol2 (43)**, e os pacotes gravados param em **Ré♯2/Mi2 (39/40)**. As três notas de
cima sairiam esticadas de 3 ou 4 semitons, que é bem mais que o máximo de 1 do piano. Saídas
possíveis — e a escolha é sua: baixar o teto da faixa, aceitar o esticamento, ou procurar um pacote
que suba mais.

**A troca que isso tem**, e ela está registrada na decisão de 03/11 (`A14`/`A15`): a síntese de corda
pulsada foi escolhida para violão e baixo justamente porque *"dispensa amostras e dá bends e strums
naturais"*. Amostra não dobra. Mas não é preciso escolher um dos dois: **amostra onde a nota é
pinçada e fixa** (as perguntas dos exercícios) e **síntese onde ela dobra** (o instrumento virtual,
onde bend está fora do beta de qualquer forma). O `tone()` já ramifica por voz; ramificar por
contexto é a mesma linha.

## Guardas

`audio/teste-de-baixo.test.ts` (5): todo candidato gravado tem as quatro notas, nada sobra na pasta,
o sintetizado não tem arquivo nenhum, o acerto de volume é o medido, e há crédito de licença ao lado
das amostras.
