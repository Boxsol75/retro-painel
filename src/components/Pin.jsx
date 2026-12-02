import React, { useCallback, useEffect, useState } from "react";
import { Icone, Avatar } from "./ui.jsx";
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

function Moldura({ perfil, titulo, children, onSair }) {
  return (
    <div className="entrada">
      <div className="ent-esq">
        <div className="marca" style={{ padding: 0 }}><div className="logo"><Icone nome="maquina" tam={24} /></div><div><small>Painel</small><b>Retroescavadeira</b></div></div>
        <h2>Olá, <span>{primeiroNome(perfil.nome)}</span>.</h2>
        <div style={{ fontSize: 13.5, color: "#8B867D", marginBottom: 20 }}>O PIN protege o app neste aparelho.</div>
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
