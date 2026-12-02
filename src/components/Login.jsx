import React, { useState } from "react";
import { C, cardStyle, inputStyle, btnEscuro, btnNeutro } from "../styles/theme.js";
import { autenticar, contaDemo } from "../data/contas.js";
import { Field, Hazard } from "./ui.jsx";

/* Tela de entrada: usuário e senha, ou acesso direto à conta demo. */
export default function Login({ onEntrar }) {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  const enviar = (e) => {
    e.preventDefault();
    const conta = autenticar(usuario, senha);
    if (!conta) {
      setErro("Usuário ou senha incorretos.");
      return;
    }
    onEntrar(conta);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ background: C.ink, padding: "18px 22px" }}>
        <div className="disp" style={{ fontSize: 13, letterSpacing: 3, color: C.amber, fontWeight: 600 }}>PAINEL DE OPERAÇÃO</div>
        <div className="disp" style={{ fontSize: 30, fontWeight: 700, color: C.paper, lineHeight: 1 }}>Controle de Serviços — Retroescavadeira</div>
      </div>
      <Hazard />

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 16px" }}>
        <form onSubmit={enviar} style={{ ...cardStyle, padding: 24, width: "100%", maxWidth: 360, display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="disp" style={{ fontSize: 22, fontWeight: 700 }}>Entrar</div>

          <Field label="Usuário">
            <input
              style={inputStyle}
              value={usuario}
              onChange={(e) => { setUsuario(e.target.value); setErro(""); }}
              autoComplete="username"
              autoFocus
            />
          </Field>
          <Field label="Senha">
            <input
              style={inputStyle}
              type="password"
              value={senha}
              onChange={(e) => { setSenha(e.target.value); setErro(""); }}
              autoComplete="current-password"
            />
          </Field>

          {erro && <div style={{ color: C.red, fontSize: 13, fontWeight: 600 }}>{erro}</div>}

          <button type="submit" className="btn" style={btnEscuro}>Entrar</button>

          <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.muted, fontSize: 12 }}>
            <div style={{ flex: 1, height: 1, background: C.line }} />
            ou
            <div style={{ flex: 1, height: 1, background: C.line }} />
          </div>

          <button type="button" onClick={() => onEntrar(contaDemo)} className="btn" style={btnNeutro}>
            Acessar conta demo
          </button>
        </form>
      </div>
    </div>
  );
}
