import { createClient } from "@supabase/supabase-js";

/* Conexão com o Supabase. As chaves vêm do arquivo .env (nunca do código).
   Só a chave pública (anon/publishable) vai aqui: ela é segura porque o
   banco bloqueia tudo por RLS. A chave service_role NUNCA entra no app. */
const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigurado = Boolean(url && chave);

export const supabase = supabaseConfigurado
  ? createClient(url, chave, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "retro-painel-auth" },
    })
  : null;
