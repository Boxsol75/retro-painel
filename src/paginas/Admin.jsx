import React, { useCallback, useEffect, useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Icone, Avatar, Janela, Campo, Vazio } from "../components/ui.jsx";
import { brl, fmtData, fmtQuando } from "../lib/format.js";
import { supabase } from "../lib/supabase.js";
import { exportarServicos, exportarDespesas, exportarHistorico } from "../lib/exportar.js";
import { descreverEvento } from "../dados/calculos.js";
import { BotaoRelatorio } from "./Inicio.jsx";

/* Chama a função segura do servidor. */
async function chamar(corpo) {
  const { data, error } = await supabase.functions.invoke("admin-usuarios", { body: corpo });
  if (error) {
    let msg = "Não foi possível falar com o servidor.";
    try { msg = (await error.context?.json())?.erro || msg; } catch { /* sem corpo */ }
    throw new Error(msg);
  }
  if (data?.erro) throw new Error(data.erro);
  return data;
}

function gerarSenha() {
  const letras = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const v = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(v, (n) => letras[n % letras.length]).join("");
}

function CampoSenha({ valor, onChange }) {
  const [ver, setVer] = useState(false);
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <input className="in" type={ver ? "text" : "password"} value={valor} onChange={(e) => onChange(e.target.value)} autoComplete="new-password" minLength={8} />
      <button type="button" className="bt g" onClick={() => setVer(!ver)}>{ver ? "Ocultar" : "Ver"}</button>
      <button type="button" className="bt g" onClick={() => { onChange(gerarSenha()); setVer(true); }}>Gerar</button>
    </div>
  );
}

function NovoUsuario({ onFechar, onPronto }) {
  const [f, setF] = useState({ nome: "", usuario: "", senha: "", papel: "equipe" });
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const mudar = (c) => (v) => { setF((x) => ({ ...x, [c]: v })); setErro(""); };
  async function salvar() {
    setSalvando(true);
    try {
      await chamar({ acao: "criar", ...f });
      onPronto(`Usuário ${f.usuario} criado.`);
    } catch (e) { setErro(e.message); }
    setSalvando(false);
  }
  return (
    <Janela titulo="Novo usuário" sub="A senha é provisória: no primeiro acesso a pessoa cria a dela." onFechar={onFechar}
      rodape={<><button className="bt ln" onClick={onFechar}>Cancelar</button><button className="bt y lg" onClick={salvar} disabled={salvando}>{salvando ? "Criando…" : "✓ Criar usuário"}</button></>}>
      <div className="g2">
        <Campo rotulo="Nome"><input className="in" value={f.nome} maxLength={40} onChange={(e) => { mudar("nome")(e.target.value); if (!f.usuario || f.usuario === slug(f.nome)) mudar("usuario")(slug(e.target.value)); }} /></Campo>
        <Campo rotulo="Usuário (para entrar)" dica="Letras minúsculas, sem espaço"><input className="in" value={f.usuario} maxLength={30} onChange={(e) => mudar("usuario")(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))} /></Campo>
      </div>
      <Campo rotulo="Senha" dica="Mínimo 8 caracteres. Passe para a pessoa; ela troca ao entrar."><CampoSenha valor={f.senha} onChange={mudar("senha")} /></Campo>
      <Campo rotulo="Acesso">
        <div className="troca">
          <button type="button" className={f.papel === "equipe" ? "on" : ""} onClick={() => mudar("papel")("equipe")}>Equipe</button>
          <button type="button" className={f.papel === "admin" ? "on" : ""} onClick={() => mudar("papel")("admin")}>Administrador</button>
        </div>
      </Campo>
      {f.papel === "equipe" && <div className="caixa-info" style={{ fontSize: 13.5 }}>Para a pessoa aparecer com foto na tela de entrada, inclua <b>{f.usuario || "usuario"}:{f.nome || "Nome"}</b> em VITE_EQUIPE no arquivo .env.</div>}
      {erro && <div className="caixa-erro">{erro}</div>}
    </Janela>
  );
}
const slug = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().split(/\s+/)[0]?.replace(/[^a-z0-9._-]/g, "") || "";

function TrocarSenha({ u, onFechar, onPronto }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  async function salvar() {
    try {
      await chamar({ acao: "senha", id: u.id, senha });
      onPronto(`Senha de ${u.nome || u.usuario} definida.`);
    } catch (e) { setErro(e.message); }
  }
  return (
    <Janela titulo={`Trocar senha · ${u.nome || u.usuario}`} sub="Vira senha provisória: a pessoa entra com ela e cria uma nova. (A sua própria fica valendo direto.)" onFechar={onFechar}
      rodape={<><button className="bt ln" onClick={onFechar}>Cancelar</button><button className="bt y lg" onClick={salvar}>✓ Trocar senha</button></>}>
      <Campo rotulo="Nova senha" dica="Mínimo 8 caracteres"><CampoSenha valor={senha} onChange={(v) => { setSenha(v); setErro(""); }} /></Campo>
      {erro && <div className="caixa-erro">{erro}</div>}
    </Janela>
  );
}

function Usuarios() {
  const { usuario, avisar, demo } = usePainel();
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState("");
  const [janela, setJanela] = useState(null);

  const carregar = useCallback(async () => {
    if (demo) return setLista([{ id: "demo", usuario: "visitante", nome: "Visitante", papel: "admin", ativo: true, ultimoAcesso: new Date().toISOString() }]);
    try {
      setErro("");
      setLista((await chamar({ acao: "listar" })).usuarios);
    } catch (e) { setErro(e.message); setLista([]); }
  }, [demo]);
  useEffect(() => { carregar(); }, [carregar]);

  const pronto = (msg) => { setJanela(null); avisar(msg); carregar(); };
  async function alterar(u, mudanca, msg) {
    if (demo) return avisar("Na demonstração não dá para mexer em usuários.", "erro");
    try { await chamar({ acao: "atualizar", id: u.id, ...mudanca }); avisar(msg); carregar(); } catch (e) { avisar(e.message, "erro"); }
  }

  return (
    <div className="card" style={{ overflow: "hidden" }}>
      <div className="cab">
        <h3>Usuários</h3>
        <button className="bt y" onClick={() => (demo ? avisar("Na demonstração não dá para criar usuários.", "erro") : setJanela({ tipo: "novo" }))}><Icone nome="clientes" tam={17} />Novo usuário</button>
      </div>
      {erro && <div className="caixa-erro" style={{ margin: "0 18px 12px" }}>{erro} {/função|Function|servidor/i.test(erro) && "Confira se a função admin-usuarios foi publicada no Supabase."}</div>}
      <div className="lista-cab g-usr"><span>Pessoa</span><span>Usuário</span><span>Acesso</span><span>Situação</span><span>Último acesso</span><span /></div>
      {lista === null ? <Vazio>Carregando…</Vazio> : lista.length === 0 ? <Vazio>Nenhum usuário.</Vazio> : lista.map((u) => (
        <div key={u.id} className={`linha g-usr ${u.ativo ? "" : "riscado"}`}>
          <div className="c" style={{ display: "flex", gap: 10, alignItems: "center" }}><Avatar nome={u.nome || u.usuario} tam="sm" /><b>{u.nome || <i className="mudo">sem perfil</i>}{u.id === usuario.id && <span className="mudo" style={{ display: "inline", fontWeight: 500 }}> · você</span>}</b></div>
          <div className="m esconde">{u.usuario}</div>
          <div className="m">{u.papel === "admin" ? "Administrador" : u.papel === "equipe" ? "Equipe" : "—"}</div>
          <div className="m esconde">{!u.ativo ? <span className="st excluido">Bloqueado</span> : u.trocarSenha ? <span className="st andamento" title="Ainda não trocou a senha provisória">Senha provisória</span> : <span className="st pago">Ativo</span>}</div>
          <div className="m esconde">{u.ultimoAcesso ? fmtQuando(u.ultimoAcesso) : "nunca entrou"}</div>
          <div className="acts">
            <button className="bt sm g" onClick={() => (demo ? avisar("Indisponível na demonstração.", "erro") : setJanela({ tipo: "senha", u }))}><Icone nome="chave" tam={15} />Senha</button>
            {u.id !== usuario.id && (
              <>
                <button className="bt sm g" onClick={() => alterar(u, { papel: u.papel === "admin" ? "equipe" : "admin", nome: u.nome || u.usuario }, "Acesso alterado.")}>{u.papel === "admin" ? "Tirar admin" : "Tornar admin"}</button>
                <button className={`bt sm ${u.ativo ? "red" : "g"}`} onClick={() => {
                  if (u.ativo && !window.confirm(`Bloquear ${u.nome || u.usuario}? A pessoa perde o acesso na hora, em todos os aparelhos. Os dados que ela lançou continuam.`)) return;
                  alterar(u, { ativo: !u.ativo, nome: u.nome || u.usuario }, u.ativo ? "Acesso bloqueado." : "Acesso liberado.");
                }}>{u.ativo ? "Bloquear" : "Liberar"}</button>
              </>
            )}
          </div>
        </div>
      ))}
      {janela?.tipo === "novo" && <NovoUsuario onFechar={() => setJanela(null)} onPronto={pronto} />}
      {janela?.tipo === "senha" && <TrocarSenha u={janela.u} onFechar={() => setJanela(null)} onPronto={pronto} />}
    </div>
  );
}

function Lixeira() {
  const { dados, executar } = usePainel();
  const itens = [
    ...dados.servicos.filter((s) => s.excluidoEm).map((s) => ({ chave: `s${s.id}`, tipo: "Serviço", nome: s.cliente, valor: s.valor, quando: s.excluidoEm, restaurar: (r) => r.restaurarServico(s.id) })),
    ...dados.despesas.filter((d) => d.excluidoEm).map((d) => ({ chave: `d${d.id}`, tipo: "Despesa", nome: d.categoria, valor: d.valor, quando: d.excluidoEm, restaurar: (r) => r.restaurarDespesa(d.id) })),
  ].sort((a, b) => b.quando.localeCompare(a.quando));
  return (
    <div className="card">
      <div className="cab"><h3>Itens excluídos</h3><span className="mudo" style={{ fontSize: 13 }}>Nada é apagado de verdade</span></div>
      {itens.length === 0 ? <Vazio>Nenhum item excluído.</Vazio> : (
        <div className="feed">
          {itens.slice(0, 50).map((i) => (
            <div key={i.chave} className="fi" style={{ alignItems: "center" }}>
              <div style={{ flex: 1 }}><b>{i.tipo} · {i.nome}</b> {i.valor ? `· ${brl(i.valor)}` : ""}<div className="tm">excluído {fmtQuando(i.quando)}</div></div>
              <button className="bt sm g" onClick={() => executar(i.restaurar, `${i.tipo} restaurado.`)}><Icone nome="voltar" tam={15} />Restaurar</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Admin() {
  const { dados, avisar, repo } = usePainel();
  return (
    <>
      <div className="topo">
        <div><h1>Administração</h1><p>Usuários, senhas, itens excluídos e cópias de segurança.</p></div>
      </div>
      <div className="coluna">
        <Usuarios />
        <div className="grade" style={{ marginTop: 0 }}>
          <Lixeira />
          <div className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 17 }}>Cópia de segurança</h3>
            <p className="mudo" style={{ margin: 0, fontSize: 13.5 }}>Baixe tudo em planilha (abre no Excel). Faça isso toda semana e guarde num lugar seguro.</p>
            <BotaoRelatorio classe="bt y" texto="Relatório do período (PDF)" />
            <button className="bt k" onClick={() => avisar(`${exportarServicos(dados.servicos)} serviços exportados.`)}><Icone nome="baixar" tam={17} />Serviços</button>
            <button className="bt k" onClick={() => avisar(`${exportarDespesas(dados.despesas)} despesas exportadas.`)}><Icone nome="baixar" tam={17} />Despesas</button>
            <button className="bt k" onClick={() => avisar(`${exportarHistorico(dados.historico, descreverEvento)} registros exportados.`)}><Icone nome="baixar" tam={17} />Histórico</button>
            <p className="mudo" style={{ margin: "6px 0 0", fontSize: 12.5 }}>
              Banco: {repo.tipo === "supabase" ? "Supabase (online)" : "demonstração local"} · {dados.servicos.length} serviços · {dados.despesas.length} despesas · primeiro registro {fmtData(dados.servicos.map((s) => s.dataInicio || s.pagoEm).filter(Boolean).sort()[0])}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
