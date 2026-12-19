#!/usr/bin/env node
/**
 * **Gera os arquivos de voz do mãos livres** — uma vez, aqui, e o resultado vai comitado.
 *
 * Em tempo de execução o app não sintetiza nada: ele toca mp3. Este script é o que produz esses
 * mp3, e roda **à mão**, não no CI — gerar voz exige um modelo de 63 MB que não tem por que viajar
 * em cada build.
 *
 * ## Como rodar
 *
 * Precisa do `piper` (sintetizador neural, roda local, sem rede nem serviço) e de um modelo de voz:
 *
 * ```
 * D=~/.cache/clave-voz && mkdir -p $D && cd $D
 * python3 -m venv voz && ./voz/bin/pip install piper-tts
 * B=https://huggingface.co/rhasspy/piper-voices/resolve/main
 * curl -sL -o cadu.onnx      $B/pt/pt_BR/cadu/medium/pt_BR-cadu-medium.onnx
 * curl -sL -o cadu.onnx.json $B/pt/pt_BR/cadu/medium/pt_BR-cadu-medium.onnx.json
 * curl -sL -o lessac.onnx      $B/en/en_US/lessac/high/en_US-lessac-high.onnx
 * curl -sL -o lessac.onnx.json $B/en/en_US/lessac/high/en_US-lessac-high.onnx.json
 * cd - && PIPER=$D/voz/bin/piper MODELO=$D/cadu.onnx   IDIOMA=pt npx vite-node scripts/gerar-fala.mjs
 *          PIPER=$D/voz/bin/piper MODELO=$D/lessac.onnx IDIOMA=en npx vite-node scripts/gerar-fala.mjs
 * ```
 *
 * ⚠️ **Não instale em `/tmp`.** Uma geração de 240 termos leva uns três minutos por idioma, e o
 * `/tmp` desta máquina é limpo por baixo: o piper sumiu no meio de duas execuções, com metade dos
 * arquivos escritos. `~/.cache` sobrevive.
 *
 * E rode com `vite-node`, não com `node`: o vocabulário mora num módulo que importa `../i18n`, que é
 * um diretório — o ESM do node não resolve isso, e o vite resolve como o app resolve.
 *
 * ## As vozes foram escolhidas ouvindo
 *
 * **cadu** em português e **lessac** em inglês, as duas por teste cego: quatro candidatas dizendo os
 * mesmos gabaritos, com os nomes escondidos e o volume nivelado, para a comparação não ser ganha por
 * quem estava mais alto. Trocar de voz é refazer este passo — gerar e ouvir, não ler ficha técnica.
 *
 * ## Por que normalizar e cortar o silêncio
 *
 * Parte dos termos ainda é tocada **emendada** — graus e melodias são combinatórios e não cabem em
 * frases gravadas (ver `fala.ts`). Dois cuidados fazem a emenda não soar como colagem:
 *
 * - **cortar o silêncio das pontas**, senão cada termo traz 150 ms de nada e a frase fica arrastada;
 * - **nivelar o volume** (-18 LUFS), senão uma palavra salta no meio da outra.
 *
 * O resto da emenda é do app: 60 ms entre termos, em `src/audio/fala.ts`.
 */
import { execFile, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VOCABULARIO, arquivoDoTermo } from '../src/audio/fala.ts';

const rodar = promisify(execFile);
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

const PIPER = process.env.PIPER;
const MODELO = process.env.MODELO;
const IDIOMA = process.env.IDIOMA ?? 'pt';

if (!PIPER || !MODELO) {
  console.error('Faltou PIPER e/ou MODELO. Veja o cabeçalho deste arquivo para o passo a passo.');
  process.exit(1);
}

const destino = join(RAIZ, 'public', 'fala', IDIOMA);
await mkdir(destino, { recursive: true });
const temp = join(RAIZ, 'node_modules', '.cache', 'fala');
await mkdir(temp, { recursive: true });

const termos = Object.entries(VOCABULARIO);
console.log(`${termos.length} termos → ${destino}`);

/**
 * **Só o que falta, a menos que `REFAZER=1`.**
 *
 * O script gerava os 240 termos a cada execução, e **reescrever arquivo de áudio idêntico suja o
 * repositório**: acrescentar nove termos em 19/12 produziria um commit com 249 binários mexidos,
 * dos quais 240 só mudariam de bytes por ruído do codificador.
 *
 * Trocar de voz, aí sim, pede refazer tudo: `REFAZER=1` existe para isso.
 */
const refazer = process.env.REFAZER === '1';

let feitos = 0, pulados = 0;
for (const [id, texto] of termos) {
  const nome = arquivoDoTermo(id);
  const wav = join(temp, `${nome}.wav`);
  const mp3 = join(destino, `${nome}.mp3`);
  if (!refazer && existsSync(mp3)) { pulados++; continue; }

  /**
   * O piper lê o texto da **entrada padrão**, e é por isso que esta chamada é síncrona: o `execFile`
   * assíncrono **ignora a opção `input`** — ela só existe na forma `Sync`. Na primeira tentativa o
   * piper ficou esperando uma entrada que nunca chegava, e o script travou sem escrever nada.
   *
   * Um termo por chamada paga o carregamento do modelo a cada vez. São 240 termos e isto roda à
   * mão, uma vez por voz — uns três minutos: não vale otimizar.
   */
  /**
   * **Duas tentativas, e isso é observado, não defensivo.** Gerando o inglês, o piper morreu uma vez
   * no termo 101 de 124 com a voz `lessac-high` — um modelo de 113 MB, o dobro da brasileira — numa
   * máquina com 800 MB livres. O mesmo termo gerou sozinho na hora seguinte, sem mudar nada.
   *
   * Então é pressão de memória, não texto ruim. Abortar na primeira falha jogava fora cem termos já
   * sintetizados.
   */
  let erro = null;
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    try {
      execFileSync(PIPER, ['-m', MODELO, '-f', wav], {
        input: `${texto[IDIOMA]}.\n`, stdio: ['pipe', 'ignore', 'pipe'],
      });
      erro = null;
      break;
    } catch (e) {
      erro = e;
      if (tentativa === 1) console.warn(`  ${id}: falhou, tentando de novo`);
    }
  }
  if (erro) {
    console.error(`piper falhou duas vezes em ${id}: ${erro.message}`);
    process.exit(1);
  }

  await rodar('ffmpeg', ['-y', '-i', wav, '-af',
    // corta o silêncio das duas pontas (a segunda via reversão), e nivela
    'silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,'
    + 'areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse,'
    + 'loudnorm=I=-18:TP=-2',
    '-ar', '22050', '-ac', '1', '-b:a', '48k', mp3]);

  feitos++;
  if (feitos % 20 === 0) console.log(`  ${feitos}/${termos.length}`);
}

/**
 * **O manifesto** existe para o app saber o que foi gerado sem pedir arquivo por arquivo. Guarda
 * também a voz usada: quando alguém perguntar "quem é essa voz?", a resposta está no repositório.
 */
/**
 * **Apagar o que não é mais termo.** O gerador só escrevia, e por isso dois arquivos de qualidades
 * que eu havia inventado e depois removi — `7(b5)` e `7(#5)` — sobreviveram nas duas pastas: peso
 * morto comitado, que ninguém tocaria nunca.
 */
const esperados = new Set(termos.map(([id]) => `${arquivoDoTermo(id)}.mp3`));
for (const f of (await readdir(destino)).filter(x => x.endsWith('.mp3'))) {
  if (!esperados.has(f)) { await rm(join(destino, f)); console.log(`  órfão apagado: ${f}`); }
}

const arquivos = (await readdir(destino)).filter(f => f.endsWith('.mp3'));
let bytes = 0;
for (const f of arquivos) bytes += (await stat(join(destino, f))).size;
await writeFile(join(destino, 'manifesto.json'), `${JSON.stringify({
  voz: MODELO.split('/').pop(),
  gerado: new Date().toISOString().slice(0, 10),
  termos: arquivos.length,
}, null, 2)}\n`);

console.log(`pronto: ${arquivos.length} arquivos (${feitos} gerados, ${pulados} já existiam), ${(bytes / 1024).toFixed(0)} KB`);
