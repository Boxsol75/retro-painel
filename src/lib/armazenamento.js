import { useEffect, useState } from "react";

/* Persistência no navegador (localStorage), separada por conta. */
const PREFIXO = "retro-painel";

export const chave = (...partes) => [PREFIXO, ...partes].join(":");

export function ler(k, padrao) {
  try {
    const texto = localStorage.getItem(k);
    return texto === null ? padrao : JSON.parse(texto);
  } catch {
    return padrao;
  }
}

export function gravar(k, valor) {
  try {
    localStorage.setItem(k, JSON.stringify(valor));
  } catch {
    /* navegador sem armazenamento (aba anônima bloqueada etc.): segue só em memória */
  }
}

export function apagar(k) {
  try {
    localStorage.removeItem(k);
  } catch {
    /* idem */
  }
}

/* useState que lê o valor salvo ao abrir e grava a cada mudança.
   Se não houver nada salvo, usa `inicial` (os dados de partida da conta). */
export function useArmazenado(k, inicial) {
  const [valor, setValor] = useState(() => ler(k, inicial));
  useEffect(() => {
    gravar(k, valor);
  }, [k, valor]);
  return [valor, setValor];
}
