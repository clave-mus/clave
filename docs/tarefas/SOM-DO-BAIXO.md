# O timbre do baixo — decidido em 17/12/2026

**Escolha dele, de ouvido, na comparação cega:** *"Baixo elétrico, dedo — Yamaha RBX (CC0) é minha
escolha"*. Está na [decisão 115](../decisoes.md).

O aparato da comparação (a tela `/som-do-baixo`, o módulo `teste-de-baixo.ts`, os 304 KB de amostras
de teste e os textos `bassTest.*`) **saiu do repositório** junto com a decisão, como estava previsto
— e há teste que falha se algum pedaço dele voltar.

## O que está no ar

| | |
|---|---|
| **Material** | Finger Bass YR — Yamaha RBX gravado por Andrea Biasior, variação de dedo. **CC0 1.0** |
| **Amostras** | 5 arquivos: MIDI 28, 31, 34, 37, 39 (Mi1 a Ré♯2), uma a cada três semitons |
| **Peso** | **139 KB**, mono MP3 64 kbps, 3,5 s cada |
| **Faixa gravada** | 28 a **40**, com no máximo **1 semitom** de esticamento |
| **Acima de 40** | corda pulsada, como sempre |
| **Carregamento** | preguiçoso; a síntese cobre até decodificar; o service worker guarda `/amostras/` |

## As duas pontas que ficaram, e as duas são suas

### 1. O topo do `baixo-de-ouvido`

A faixa do baixo daquele exercício vai a **Sol2 (43)**, e o gravado para em **Sol♯2 (40)**. As três
notas do topo — Fá2, Fá♯2 e Sol2 — saem **sintetizadas** enquanto o resto sai gravado, e isso acontece
**dentro do mesmo exercício**, de uma pergunta para a outra.

Baixar `BAIXO.hi` de 43 para 40 é uma linha. Não fiz porque o registro do exercício é escolha sua: 43
é o Sol da corda solta mais aguda de um baixo de quatro cordas, e esse foi o motivo de estar ali.

As saídas, na ordem em que eu as recomendaria:

1. **baixar o teto para 40** — perde-se três semitons do agudo, e o exercício fica todo gravado;
2. **aceitar a emenda** — o volume está casado (medido, 0,00 dB na emenda), o que muda é o timbre;
3. **procurar um pacote que suba mais** — outra rodada de busca e de teste cego.

### 2. Um erro meu de medição, que reabre uma parte pequena da sua escolha

Eu disse que a comparação cega estava livre do viés do "mais alto ganha" porque normalizei as
amostras pelo RMS. Normalizei — **mas no arquivo, não no motor.**

Medindo de verdade (renderizando a mesma altura pelos dois caminhos num `OfflineAudioContext`, nas
treze alturas de 28 a 40), as amostras saíam **1,17 dB mais altas** que a corda pulsada — de 0,16 a
1,81 dB. A conta em PCM ignorava o envelope que `cordaPulsada` aplica depois dela.

**O que isso não afeta:** a escolha entre os três candidatos **gravados**. Os três estavam exatamente
no mesmo nível (0,0874 de RMS, os doze arquivos), então dedo × palheta × contrabaixo foi comparação
limpa.

**O que isso afeta:** o eixo **gravado × sintetizado** foi decidido com o gravado ~1,2 dB mais alto,
e 1 dB é mais ou menos o limiar em que a pessoa ouve "mais alto" e sente "melhor".

Já está corrigido no app — `GANHO_DO_BAIXO` agora sai de medição pelo motor, e a emenda mede 0,00 dB.
Se você quiser conferir aquele eixo de novo, **diga e eu devolvo a tela de comparação** com dois
candidatos só (o de hoje e o sintetizado), agora casados de verdade. São dez minutos de trabalho e
nenhum risco: o histórico do git tem tudo.

## Guardas

`audio/baixo-amostras.test.ts` (8): cada amostra declarada existe e nada sobra na pasta; há crédito de
licença ao lado; **nenhuma altura estica mais de um semitom**; a emenda é o teto declarado; empate de
transposição desce; o ganho é o medido **pelo motor** e não o do arquivo; e o aparato da comparação
cega não voltou.
