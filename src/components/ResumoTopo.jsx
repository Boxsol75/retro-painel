import React from "react";
import { C, cardStyle } from "../styles/theme.js";
import { brl, fmtHoras } from "../lib/format.js";
import { Hazard, Kpi, Mini } from "./ui.jsx";

/* KPIs principais + faixa de indicadores secundários. */
export default function ResumoTopo({ stats }) {
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
        <Kpi label="Recebido" valor={brl(stats.recebido)} cor={C.green} />
        <Kpi label="A receber" valor={brl(stats.aReceber)} cor={C.red} sub={`${stats.pendCount} em aberto`} />
        <Kpi label="Despesas" valor={brl(stats.despTotal)} cor={C.ink} />

        <div style={{ ...cardStyle, overflow: "hidden" }}>
          <Hazard h={5} />
          <div style={{ padding: "13px 16px 15px" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: 0.3, textTransform: "uppercase" }}>Lucro</div>
            <div className="disp" style={{ fontSize: 34, fontWeight: 700, color: stats.lucro >= 0 ? C.green : C.red, lineHeight: 1.05, marginTop: 4 }}>
              {brl(stats.lucro)}
            </div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>recebido − despesas</div>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", marginTop: 12, padding: "10px 16px", ...cardStyle, borderRadius: 10 }}>
        <Mini label="Horas operadas" valor={fmtHoras(stats.horas)} />
        <Mini label="Serviços" valor={String(stats.total)} />
        <Mini label="Ticket médio" valor={brl(stats.ticket)} />
      </div>
    </>
  );
}
