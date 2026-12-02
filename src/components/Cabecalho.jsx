import React from "react";
import { C } from "../styles/theme.js";
import { Hazard } from "./ui.jsx";

/* Topo escuro com o ajuste do valor da hora, a conta logada e o botão de sair. */
export default function Cabecalho({ taxa, onTaxa, conta, onSair }) {
  return (
    <>
      <div style={{ background: C.ink, color: C.paper, padding: "18px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div className="disp" style={{ fontSize: 13, letterSpacing: 3, color: C.amber, fontWeight: 600 }}>PAINEL DE OPERAÇÃO</div>
          <div className="disp" style={{ fontSize: 30, fontWeight: 700, letterSpacing: 0.5, lineHeight: 1 }}>
            Controle de Serviços — Retroescavadeira
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,.06)", padding: "8px 12px", borderRadius: 10 }}>
          <span style={{ fontSize: 12, color: "#C9C3B8", fontWeight: 500 }}>Valor da hora</span>
          <span style={{ color: C.amber, fontWeight: 700 }}>R$</span>
          <input
            type="number"
            value={taxa}
            onChange={(e) => onTaxa(Number(e.target.value) || 0)}
            style={{ width: 64, background: "transparent", border: "none", borderBottom: `1px solid ${C.amber}`, color: C.paper, fontSize: 16, fontWeight: 700, outline: "none", textAlign: "right" }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,.06)", padding: "6px 6px 6px 12px", borderRadius: 10 }}>
          <span style={{ fontSize: 12, color: "#C9C3B8", fontWeight: 600 }}>{conta.nome}</span>
          <button
            onClick={onSair}
            className="btn"
            style={{ border: `1px solid rgba(255,255,255,.2)`, background: "transparent", color: C.paper, fontWeight: 600, fontSize: 12, padding: "5px 12px", borderRadius: 7, cursor: "pointer" }}
          >
            Sair
          </button>
        </div>
        </div>
      </div>
      <Hazard />
    </>
  );
}
