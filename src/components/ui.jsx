import React from "react";
import { C, cardStyle, labelStyle } from "../styles/theme.js";

/* Faixa listrada de sinalização (preto/âmbar). */
export const Hazard = ({ h = 6 }) => (
  <div style={{ height: h, background: `repeating-linear-gradient(45deg, ${C.ink} 0 10px, ${C.amber} 10px 20px)` }} />
);

export function Kpi({ label, valor, cor, sub }) {
  return (
    <div style={{ ...cardStyle, padding: "18px 16px 15px" }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: 0.3, textTransform: "uppercase" }}>{label}</div>
      <div className="disp" style={{ fontSize: 32, fontWeight: 700, color: cor, lineHeight: 1.05, marginTop: 4 }}>{valor}</div>
      {sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

export function Mini({ label, valor }) {
  return (
    <div>
      <span style={{ fontSize: 12, color: C.muted, fontWeight: 500 }}>{label}: </span>
      <span className="disp" style={{ fontSize: 16, fontWeight: 700 }}>{valor}</span>
    </div>
  );
}

export function Field({ label, children, largura }) {
  return (
    <div style={largura === "full" ? { gridColumn: "1 / -1" } : undefined}>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}

export function Painel({ titulo, children }) {
  return (
    <div style={{ ...cardStyle, padding: 16 }}>
      <div className="disp" style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>{titulo}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>{children}</div>
    </div>
  );
}

export function Linha({ nome, valor }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${C.line}` }}>
      <span style={{ fontSize: 14, color: C.ink }}>{nome}</span>
      <span className="disp" style={{ fontSize: 16, fontWeight: 700 }}>{valor}</span>
    </div>
  );
}

export const Vazio = ({ texto = "Sem dados ainda." }) => (
  <div style={{ fontSize: 13, color: C.muted, padding: "6px 0" }}>{texto}</div>
);

/* Grupo de botões-segmento (abas e filtros). */
export function Segmentos({ opcoes, valor, onChange, compacto }) {
  return (
    <div style={{ display: "inline-flex", background: C.panel, border: `1px solid ${C.line}`, borderRadius: 10, padding: 3 }}>
      {opcoes.map(({ id, label }) => {
        const ativo = valor === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className="btn"
            style={{
              border: "none",
              cursor: "pointer",
              padding: compacto ? "7px 15px" : "8px 20px",
              borderRadius: 8,
              fontSize: compacto ? 13 : 14,
              fontWeight: compacto ? 600 : 700,
              background: ativo ? C.ink : "transparent",
              color: ativo ? C.paper : C.muted,
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function CabecalhoTabela({ colunas }) {
  return (
    <thead>
      <tr style={{ background: C.soft, textAlign: "left" }}>
        {colunas.map((h, i) => (
          <th key={i} style={{ padding: "11px 14px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: 0.5, textTransform: "uppercase", borderBottom: `1px solid ${C.line}` }}>
            {h}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function Tabela({ colunas, minWidth = 720, children }) {
  return (
    <div style={{ ...cardStyle, marginTop: 16, overflow: "hidden" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth }}>
          <CabecalhoTabela colunas={colunas} />
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}

export function LinhaVazia({ colunas, texto }) {
  return (
    <tr>
      <td colSpan={colunas} style={{ padding: 40, textAlign: "center", color: C.muted, fontSize: 14 }}>
        {texto}
      </td>
    </tr>
  );
}

export function Etiqueta({ tipo = "pago" }) {
  const pago = tipo === "pago";
  return (
    <span style={{ fontSize: 12, fontWeight: 700, color: pago ? C.green : C.red, background: pago ? "rgba(46,125,82,.1)" : "rgba(187,64,42,.1)", padding: "3px 9px", borderRadius: 20 }}>
      {pago ? "Pago" : "Pendente"}
    </span>
  );
}
