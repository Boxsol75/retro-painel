/* Configurações lidas do .env (com padrões seguros). */

/* Login por nome de usuário: por baixo, o Supabase usa e-mail. O app monta
   "usuario@DOMINIO" sozinho; ninguém precisa digitar e-mail. */
export const DOMINIO = (import.meta.env.VITE_DOMINIO_LOGIN || "retropainel.local").trim();

/* Pessoas que aparecem na tela de entrada. Formato: "usuario:Nome,usuario:Nome". */
export const EQUIPE = (import.meta.env.VITE_EQUIPE || "erica:Erica,amanda:Amanda")
  .split(",")
  .map((p) => {
    const [usuario, nome] = p.split(":").map((t) => (t || "").trim());
    return { usuario: usuario.toLowerCase(), nome: nome || usuario };
  })
  .filter((p) => p.usuario);

export const emailDoUsuario = (u) => `${u.trim().toLowerCase()}@${DOMINIO}`;
export const usuarioDoEmail = (e = "") => (e.toLowerCase().endsWith("@" + DOMINIO) ? e.split("@")[0] : e);

export const CATEGORIAS = ["Diesel", "Manutenção", "Peças", "Operador", "Transporte", "Outros"];

/* Minutos sem uso até travar a tela e pedir o PIN. */
export const MINUTOS_BLOQUEIO = 10;
