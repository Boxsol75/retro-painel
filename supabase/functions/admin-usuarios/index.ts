// Função do servidor (Supabase Edge Function) para gerenciar usuários.
// Só roda no servidor do Supabase: a chave de administrador (service_role)
// fica lá e nunca vai para o navegador. Antes de qualquer ação, confere se
// quem chamou está logado e é administrador ativo.
import { createClient } from "npm:@supabase/supabase-js@2";

const DOMINIO = Deno.env.get("DOMINIO_LOGIN") ?? "retropainel.local";
const ORIGENS = (Deno.env.get("ORIGENS_PERMITIDAS") ?? "*").split(",").map((s) => s.trim());

function cabecalhos(req: Request) {
  const origem = req.headers.get("Origin") ?? "";
  const permitida = ORIGENS.includes("*") || ORIGENS.includes(origem) ? (origem || "*") : ORIGENS[0];
  return {
    "Access-Control-Allow-Origin": permitida,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

const USUARIO_OK = /^[a-z0-9._-]{2,30}$/;
const erro = (msg: string, status = 400) => ({ status, corpo: { erro: msg } });

Deno.serve(async (req) => {
  const h = cabecalhos(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return new Response(JSON.stringify({ erro: "Método não permitido" }), { status: 405, headers: h });

  const responder = ({ status = 200, corpo }: { status?: number; corpo: unknown }) =>
    new Response(JSON.stringify(corpo), { status, headers: h });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adm = createClient(url, servico, { auth: { persistSession: false, autoRefreshToken: false } });

    // 1) Quem está chamando?
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return responder(erro("Não autenticado.", 401));
    const { data: quem, error: errQuem } = await adm.auth.getUser(token);
    if (errQuem || !quem?.user) return responder(erro("Sessão inválida. Entre de novo.", 401));

    // 2) É administrador ativo?
    const { data: eu } = await adm.from("perfis").select("id,nome,papel,ativo").eq("id", quem.user.id).maybeSingle();
    if (!eu || !eu.ativo || eu.papel !== "admin") return responder(erro("Só o administrador pode fazer isso.", 403));

    const corpo = await req.json().catch(() => ({}));
    const registrar = (acao: string, alvo: Record<string, unknown>) =>
      adm.from("historico").insert({ usuario_id: eu.id, usuario_nome: eu.nome, tabela: "usuarios", acao, registro_id: String(alvo.id ?? ""), depois: alvo });

    switch (corpo.acao) {
      case "listar": {
        const { data: lista, error } = await adm.auth.admin.listUsers({ page: 1, perPage: 200 });
        if (error) throw error;
        const { data: perfis } = await adm.from("perfis").select("*");
        const usuarios = lista.users.map((u) => {
          const p = perfis?.find((x) => x.id === u.id);
          return {
            id: u.id,
            usuario: u.email?.endsWith("@" + DOMINIO) ? u.email.split("@")[0] : u.email,
            nome: p?.nome ?? null,
            papel: p?.papel ?? null,
            ativo: p?.ativo ?? false,
            trocarSenha: p?.trocar_senha ?? false,
            ultimoAcesso: u.last_sign_in_at,
            criadoEm: u.created_at,
          };
        });
        return responder({ corpo: { usuarios } });
      }

      case "criar": {
        const usuario = String(corpo.usuario ?? "").trim().toLowerCase();
        const nome = String(corpo.nome ?? "").trim();
        const senha = String(corpo.senha ?? "");
        const papel = corpo.papel === "admin" ? "admin" : "equipe";
        if (!USUARIO_OK.test(usuario)) return responder(erro("Usuário: só letras minúsculas, números, ponto, traço (2 a 30)."));
        if (nome.length < 1 || nome.length > 40) return responder(erro("Informe o nome (até 40 letras)."));
        if (senha.length < 8) return responder(erro("A senha precisa ter pelo menos 8 caracteres."));
        const { data: criado, error } = await adm.auth.admin.createUser({ email: `${usuario}@${DOMINIO}`, password: senha, email_confirm: true });
        if (error) return responder(erro(/already|registered|exists/i.test(error.message) ? "Esse usuário já existe." : error.message));
        const { error: ep } = await adm.from("perfis").insert({ id: criado.user.id, nome, papel, ativo: true, trocar_senha: true });
        if (ep) {
          await adm.auth.admin.deleteUser(criado.user.id);
          throw ep;
        }
        await registrar("criou", { id: criado.user.id, nome, usuario, papel });
        return responder({ corpo: { ok: true } });
      }

      case "senha": {
        const id = String(corpo.id ?? "");
        const senha = String(corpo.senha ?? "");
        if (senha.length < 8) return responder(erro("A senha precisa ter pelo menos 8 caracteres."));
        const { error } = await adm.auth.admin.updateUserById(id, { password: senha });
        if (error) throw error;
        // Senha definida pelo administrador é provisória: a pessoa cria a dela no próximo login.
        // (Se for a do próprio administrador, não precisa.)
        if (id !== eu.id) await adm.from("perfis").update({ trocar_senha: true }).eq("id", id);
        const { data: p } = await adm.from("perfis").select("nome").eq("id", id).maybeSingle();
        await registrar("definiu senha provisória de", { id, nome: p?.nome ?? id });
        return responder({ corpo: { ok: true } });
      }

      case "atualizar": {
        const id = String(corpo.id ?? "");
        if (id === eu.id && (corpo.ativo === false || corpo.papel === "equipe")) {
          return responder(erro("Você não pode tirar o seu próprio acesso de administrador."));
        }
        const { data: antes } = await adm.from("perfis").select("*").eq("id", id).maybeSingle();
        const mudar: Record<string, unknown> = {};
        if (typeof corpo.nome === "string" && corpo.nome.trim()) mudar.nome = corpo.nome.trim().slice(0, 40);
        if (corpo.papel === "admin" || corpo.papel === "equipe") mudar.papel = corpo.papel;
        if (typeof corpo.ativo === "boolean") mudar.ativo = corpo.ativo;
        if (!antes) {
          // usuário do Auth ainda sem perfil: cria
          const { error } = await adm.from("perfis").insert({ id, nome: (mudar.nome as string) ?? "Sem nome", papel: (mudar.papel as string) ?? "equipe", ativo: (mudar.ativo as boolean) ?? true });
          if (error) throw error;
        } else {
          const { error } = await adm.from("perfis").update(mudar).eq("id", id);
          if (error) throw error;
        }
        // Desativado: também bloqueia o login no Supabase e encerra as sessões.
        if (typeof corpo.ativo === "boolean") {
          await adm.auth.admin.updateUserById(id, { ban_duration: corpo.ativo ? "none" : "876000h" });
        }
        await registrar("alterou o acesso de", { id, nome: (mudar.nome as string) ?? antes?.nome, ...mudar });
        return responder({ corpo: { ok: true } });
      }

      default:
        return responder(erro("Ação desconhecida."));
    }
  } catch (e) {
    console.error(e);
    return responder(erro("Erro no servidor. Tente de novo.", 500));
  }
});
