import React, { useCallback, useEffect, useState } from "react";
import { Icone, Avatar, Logo } from "./ui.jsx";
import { criarPin, conferirPin, pinFraco, MAX_TENTATIVAS } from "../lib/pin.js";
import { primeiroNome } from "../lib/format.js";

function Teclado({ valor, onChange, desativado }) {
  const tecla = useCallback((k) => {
    if (desativado) return;
    if (k === "⌫") onChange(valor.slice(0, -1));
    else if (valor.length < 4) onChange(valor + k);
  }, [valor, onChange, desativado]);
  useEffect(() => {
    const f = (e) => {
      if (/^\d$/.test(e.key)) tecla(e.key);
      else if (e.key === "Backspace") tecla("⌫");
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [tecla]);
  return (
    <>
      <div className="pin" aria-label={`${valor.length} de 4 números`}>
        {[0, 1, 2, 3].map((i) => <span key={i} className={valor.length > i ? "f" : ""}>{valor.length > i ? "•" : ""}</span>)}
      </div>
      <div className="teclado">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
          k ? <button type="button" key={i} onClick={() => tecla(k)} disabled={desativado} aria-label={k === "⌫" ? "Apagar" : k}>{k}</button> : <span key={i} />
        )}
      </div>
    </>
  );
}

function Moldura({ perfil, titulo, children, onSair, sub = "O PIN protege o app neste aparelho." }) {
  return (
    <div className="entrada">
      <div className="ent-esq">
        <div className="marca" style={{ padding: 0 }}><Logo alto={80} /></div>
        <h2>Olá, <span>{primeiroNome(perfil.nome)}</span>.</h2>
        <div style={{ fontSize: 13.5, color: "#8B867D", marginBottom: 20 }}>{sub}</div>
      </div>
      <div className="ent-dir">
        <div className="ent-box" style={{ alignItems: "stretch" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Avatar nome={perfil.nome} tam="lg" /><h3>{titulo}</h3></div>
          {children}
          <button type="button" className="link" style={{ alignSelf: "center" }} onClick={onSair}>Não é {primeiroNome(perfil.nome)}? Sair</button>
        </div>
      </div>
    </div>
  );
}

/* Senha provisória (definida pelo administrador): a pessoa cria a dela antes de entrar. */
export function CriarSenha({ perfil, supabase, onPronto, onSair }) {
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  async function salvar(e) {
    e.preventDefault();
    if (senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
    if (senha !== repetir) return setErro("As duas senhas não batem.");
    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      setSalvando(false);
      return setErro(/different|same/i.test(error.message) ? "Escolha uma senha diferente da provisória."
        : /weak|short|characters/i.test(error.message) ? "Senha fraca demais. Use letras e números."
        : /fetch|network/i.test(error.message) ? "Sem conexão com a internet." : error.message);
    }
    const { error: e2 } = await supabase.rpc("senha_trocada");
    setSalvando(false);
    if (e2) return setErro("Senha salva, mas não deu para confirmar. Tente de novo.");
    onPronto();
  }
  const limpar = (f) => (e) => { f(e.target.value); setErro(""); };
  return (
    <Moldura perfil={perfil} titulo="Crie sua senha" onSair={onSair} sub="Primeiro acesso: troque a senha provisória por uma só sua.">
      <form onSubmit={salvar} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="dica" style={{ marginTop: -6 }}>Você entrou com uma senha provisória. Crie a sua agora — só você vai saber.</div>
        <label className="rotulo" htmlFor="nova-senha" style={{ marginBottom: -8 }}>Nova senha</label>
        <input id="nova-senha" className="in" type="password" autoFocus autoComplete="new-password" value={senha} onChange={limpar(setSenha)} />
        <label className="rotulo" htmlFor="repetir-senha" style={{ marginBottom: -8 }}>Repita a senha</label>
        <input id="repetir-senha" className="in" type="password" autoComplete="new-password" value={repetir} onChange={limpar(setRepetir)} />
        <div className="dica">Mínimo 8 caracteres.</div>
        {erro && <div className="caixa-erro" role="alert">{erro}</div>}
        <button className="bt y lg" disabled={salvando}>{salvando ? "Salvando…" : "✓ Salvar senha"}</button>
      </form>
    </Moldura>
  );
}

/* Primeira vez no aparelho: cria o PIN (digita duas vezes). */
export function CriarPin({ perfil, onPronto, onSair }) {
  const [pin, setPin] = useState("");
  const [primeiro, setPrimeiro] = useState(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    if (pin.length !== 4) return;
    if (!primeiro) {
      if (pinFraco(pin)) { setErro("PIN fácil demais. Escolha outro."); setPin(""); return; }
      setPrimeiro(pin); setPin(""); setErro("");
    } else if (pin === primeiro) {
      criarPin(perfil.id, pin).then(onPronto);
    } else {
      setErro("Os PINs não batem. Comece de novo."); setPrimeiro(null); setPin("");
    }
  }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Moldura perfil={perfil} titulo={primeiro ? "Repita o PIN" : "Crie um PIN de 4 números"} onSair={onSair}>
      <div className="dica" style={{ marginTop: -6 }}>Você vai usar esse PIN para abrir o app neste aparelho. Ninguém mais fica sabendo dele.</div>
      <Teclado valor={pin} onChange={(v) => { setPin(v); setErro(""); }} />
      {erro && <div className="caixa-erro" role="alert">{erro}</div>}
    </Moldura>
  );
}

/* Tela travada: pede o PIN. Depois de 5 erros, sai da conta. */
export function Desbloquear({ perfil, onOk, onEsgotou, onSair }) {
  const [pin, setPin] = useState("");
  const [erro, setErro] = useState("");
  const [conferindo, setConferindo] = useState(false);
  useEffect(() => {
    if (pin.length !== 4) return;
    setConferindo(true);
    conferirPin(perfil.id, pin).then((r) => {
      setConferindo(false);
      if (r.ok) return onOk();
      if (r.restantes <= 0) return onEsgotou();
      setErro(`PIN errado. ${r.restantes} ${r.restantes === 1 ? "tentativa" : "tentativas"} até pedir a senha de novo.`);
      setPin("");
    });
  }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Moldura perfil={perfil} titulo="Digite seu PIN" onSair={onSair}>
      <Teclado valor={pin} onChange={(v) => { setPin(v); setErro(""); }} desativado={conferindo} />
      {erro && <div className="caixa-erro" role="alert">{erro}</div>}
      <div className="dica" style={{ textAlign: "center" }}>Esqueceu? Toque em “Sair” e entre com a senha. ({MAX_TENTATIVAS} tentativas)</div>
    </Moldura>
  );
}
