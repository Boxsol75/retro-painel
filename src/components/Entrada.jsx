import React, { useEffect, useRef, useState } from "react";
import { Icone, Avatar, Logo } from "./ui.jsx";
import { supabase, supabaseConfigurado } from "../lib/supabase.js";
import { EQUIPE, emailDoUsuario } from "../config.js";
import marcaFundo from "../assets/marca-fundo.png";

function traduzirLogin(e) {
  const m = e?.message || "";
  if (/invalid login|invalid credentials/i.test(m)) return "Usuário ou senha incorretos.";
  if (/banned/i.test(m)) return "Acesso bloqueado. Fale com o administrador.";
  if (/rate|too many/i.test(m)) return "Muitas tentativas. Espere alguns minutos e tente de novo.";
  if (/fetch|network/i.test(m)) return "Sem conexão com a internet.";
  return "Não foi possível entrar. Tente de novo.";
}

const DESTAQUES = [
  ["horimetro", "Horímetro", "Horas e valor calculados sozinhos"],
  ["contas", "Dinheiro e Banco Pan", "Quanto entrou e com quem está"],
  ["historico", "Histórico", "Cada ação identificada e mostrada"],
  ["arquivo", "Relatório do mês", "PDF pronto para enviar"],
];

function LadoEsquerdo({ onLogo }) {
  return (
    <div className="ent-esq">
      <img className="ent-marca-fundo" src={marcaFundo} alt="" aria-hidden="true" />
      <button className="marca" style={{ padding: 0 }} onClick={onLogo} aria-label="RetroFlow">
        <Logo alto={96} />
      </button>
      <div className="ent-meio">
        <span className="ent-selo">Painel da retroescavadeira</span>
        <h2>Serviços, horas e <span>dinheiro</span> no mesmo lugar.</h2>
        <p className="ent-sub">Do horímetro ao recebimento, tudo sincronizado entre a equipe.</p>
        <div className="ent-destaques">
          {DESTAQUES.map(([icone, titulo, texto]) => (
            <div key={titulo} className="ent-dest">
              <span className="ent-ic"><Icone nome={icone} tam={19} /></span>
              <div><b>{titulo}</b><small>{texto}</small></div>
            </div>
          ))}
        </div>
      </div>
      <div className="ent-rodape"><Icone nome="cadeado" tam={15} />Acesso só para a equipe · dados protegidos</div>
    </div>
  );
}

/* Tela de entrada. Por padrão mostra a equipe; o acesso do administrador
   fica escondido (link com #admin ou 5 toques no logo). */
export default function Entrada({ onEntrou, onDemo }) {
  const [modo, setModo] = useState(() => (window.location.hash === "#admin" ? "admin" : "equipe"));
  const [pessoa, setPessoa] = useState(EQUIPE.length === 1 ? EQUIPE[0].usuario : "");
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [entrando, setEntrando] = useState(false);
  const toques = useRef([]);
  const senhaRef = useRef(null);

  useEffect(() => {
    const h = () => window.location.hash === "#admin" && setModo("admin");
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  useEffect(() => { if (pessoa) senhaRef.current?.focus(); }, [pessoa]);

  const tocarLogo = () => {
    const agora = Date.now();
    toques.current = [...toques.current.filter((t) => agora - t < 3000), agora];
    if (toques.current.length >= 5) { setModo("admin"); setErro(""); toques.current = []; }
  };

  async function entrar(e) {
    e.preventDefault();
    const u = modo === "admin" ? usuario.trim() : pessoa;
    if (!u) return setErro(modo === "admin" ? "Informe o usuário." : "Escolha quem está usando.");
    if (!senha) return setErro("Digite a senha.");
    setEntrando(true);
    setErro("");
    const { error } = await supabase.auth.signInWithPassword({ email: u.includes("@") ? u : emailDoUsuario(u), password: senha });
    setEntrando(false);
    if (error) { setErro(traduzirLogin(error)); setSenha(""); return; }
    if (window.location.hash === "#admin") history.replaceState(null, "", window.location.pathname);
    onEntrou();
  }

  return (
    <div className="entrada">
      <LadoEsquerdo onLogo={tocarLogo} />
      <div className="ent-dir">
        <form className="ent-box" onSubmit={entrar}>
          {!supabaseConfigurado ? (
            <>
              <h3>Banco ainda não ligado</h3>
              <div className="caixa-info">O banco de dados ainda não foi configurado neste site. Por enquanto, só a demonstração funciona.</div>
            </>
          ) : modo === "admin" ? (
            <>
              <h3>Acesso do administrador</h3>
              <input className="in" placeholder="Usuário" value={usuario} onChange={(e) => { setUsuario(e.target.value); setErro(""); }} autoComplete="username" autoCapitalize="none" autoFocus />
              <input ref={senhaRef} className="in" type="password" placeholder="Senha" value={senha} onChange={(e) => { setSenha(e.target.value); setErro(""); }} autoComplete="current-password" />
              {erro && <div className="caixa-erro" role="alert">{erro}</div>}
              <button className="bt k lg" disabled={entrando}>{entrando ? "Entrando…" : "Entrar"}</button>
              <button type="button" className="link" onClick={() => { setModo("equipe"); setErro(""); history.replaceState(null, "", window.location.pathname); }}>← Voltar</button>
            </>
          ) : (
            <>
              <h3>Quem está usando?</h3>
              <div className="pessoas">
                {EQUIPE.map((p) => (
                  <button type="button" key={p.usuario} className={`pessoa ${pessoa === p.usuario ? "on" : ""}`} onClick={() => { setPessoa(p.usuario); setErro(""); }} aria-pressed={pessoa === p.usuario}>
                    <Avatar nome={p.nome} tam="lg" />{p.nome}
                  </button>
                ))}
              </div>
              {pessoa && (
                <>
                  <label className="rotulo" htmlFor="senha" style={{ marginBottom: -8 }}>Senha de {EQUIPE.find((p) => p.usuario === pessoa)?.nome}</label>
                  <input id="senha" ref={senhaRef} className="in" type="password" value={senha} onChange={(e) => { setSenha(e.target.value); setErro(""); }} autoComplete="current-password" />
                  <div className="dica" style={{ marginTop: -8 }}>Só na primeira vez neste aparelho. Depois você usa o PIN.</div>
                </>
              )}
              {erro && <div className="caixa-erro" role="alert">{erro}</div>}
              <button className="bt k lg" disabled={entrando || !pessoa}>{entrando ? "Entrando…" : "Entrar"}</button>
            </>
          )}
          <div className="mudo" style={{ fontSize: 13, textAlign: "center" }}>
            Quer só conhecer? <button type="button" className="link" onClick={onDemo}>Ver demonstração</button>
          </div>
        </form>
      </div>
    </div>
  );
}
