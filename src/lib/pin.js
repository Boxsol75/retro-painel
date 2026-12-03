/* PIN de desbloqueio rápido, guardado só neste aparelho.
   O PIN nunca é guardado: só um resumo (PBKDF2 com sal aleatório).
   O login de verdade é o e-mail e a senha do Supabase; o PIN só trava a tela. */
const chave = (id) => `retro-painel:pin:${id}`;
export const MAX_TENTATIVAS = 5;

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

async function resumo(pin, sal) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: sal, iterations: 150000, hash: "SHA-256" }, base, 256);
  return b64(bits);
}

function ler(id) {
  try {
    return JSON.parse(localStorage.getItem(chave(id)) || "null");
  } catch {
    return null;
  }
}

export const temPin = (id) => Boolean(ler(id)?.hash);

export async function criarPin(id, pin) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  localStorage.setItem(chave(id), JSON.stringify({ sal: b64(sal), hash: await resumo(pin, sal), erros: 0 }));
}

/* Retorna { ok, restantes }. Depois de MAX_TENTATIVAS erros, apaga o PIN. */
export async function conferirPin(id, pin) {
  const reg = ler(id);
  if (!reg) return { ok: false, restantes: 0 };
  const ok = (await resumo(pin, deB64(reg.sal))) === reg.hash;
  if (ok) {
    localStorage.setItem(chave(id), JSON.stringify({ ...reg, erros: 0 }));
    return { ok: true, restantes: MAX_TENTATIVAS };
  }
  const erros = (reg.erros || 0) + 1;
  if (erros >= MAX_TENTATIVAS) {
    apagarPin(id);
    return { ok: false, restantes: 0 };
  }
  localStorage.setItem(chave(id), JSON.stringify({ ...reg, erros }));
  return { ok: false, restantes: MAX_TENTATIVAS - erros };
}

export function apagarPin(id) {
  try {
    localStorage.removeItem(chave(id));
  } catch {
    /* nada */
  }
}

/* Recusa PINs óbvios. */
export function pinFraco(pin) {
  if (/^(\d)\1{3}$/.test(pin)) return true;
  return ["1234", "4321", "0123", "1212", "2580", "0000", "1122", "6969", "1004", "2000"].includes(pin);
}
