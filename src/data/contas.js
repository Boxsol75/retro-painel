import { SEED_SERVICOS } from "./servicos.js";
import { SEED_DESPESAS } from "./despesas.js";
import { DEMO_SERVICOS, DEMO_DESPESAS } from "./demo.js";

/* Contas do painel. Cada conta guarda seus dados separados no navegador.
   `servicos`/`despesas` são só os dados de partida: depois do primeiro acesso,
   vale o que estiver salvo no navegador.

   ATENÇÃO: este login roda só no navegador. Quem abrir o código-fonte do site
   vê estas senhas. Serve para separar a conta real da demo, não como segurança. */
export const CONTAS = [
  {
    id: "principal",
    usuario: "admin",
    senha: "retro2026", // troque aqui
    nome: "Conta principal",
    demo: false,
    servicos: SEED_SERVICOS,
    despesas: SEED_DESPESAS,
  },
  {
    id: "demo",
    usuario: "demo",
    senha: "demo",
    nome: "Conta demo",
    demo: true,
    servicos: DEMO_SERVICOS,
    despesas: DEMO_DESPESAS,
  },
];

export const contaDemo = CONTAS.find((c) => c.demo);

export function autenticar(usuario, senha) {
  const u = usuario.trim().toLowerCase();
  return CONTAS.find((c) => c.usuario === u && c.senha === senha) || null;
}
