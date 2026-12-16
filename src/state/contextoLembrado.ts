// O contexto de prática lembrado neste navegador — **conveniência de tela, não perfil**.
//
// Mora num módulo só porque passou a ter dois leitores: a Praticar, que tem o seletor, e a vista do
// Caminho, que **lê sem oferecer um segundo seletor** (decisão 111: duas telas com o mesmo controle é
// como a pessoa se perde). Duplicar o nome da chave nos dois lugares é o tipo de defeito que não
// quebra teste nenhum e some em silêncio — foi o que quase aconteceu aqui.
import { CONTEXTOS, type Contexto } from '../catalog/context';

const CTX_KEY = 'clave:contexto';
const SING_KEY = 'clave:posso-cantar';

export function lerContexto(): Contexto {
  try {
    const v = localStorage.getItem(CTX_KEY);
    return CONTEXTOS.includes(v as Contexto) ? (v as Contexto) : 'onibus';
  } catch { return 'onibus'; }
}

export function lerCantar(): boolean {
  try { return localStorage.getItem(SING_KEY) === 'true'; } catch { return false; }
}

export function guardarContexto(c: Contexto) {
  try { localStorage.setItem(CTX_KEY, c); } catch { /* sem armazenamento: só não lembra */ }
}

export function guardarCantar(v: boolean) {
  try { localStorage.setItem(SING_KEY, String(v)); } catch { /* sem armazenamento: só não lembra */ }
}
