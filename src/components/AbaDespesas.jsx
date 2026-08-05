import React from "react";
import { C, btnPrimario } from "../styles/theme.js";
import { brl } from "../lib/format.js";
import { Linha, Painel, Vazio } from "./ui.jsx";
import DespesaForm from "./DespesaForm.jsx";
import DespesasTabela from "./DespesasTabela.jsx";

/* Cartão escuro com o fechamento do período. */
function CardResultado({ stats }) {
  return (
    <div style={{ background: C.ink, borderRadius: 12, padding: 18, color: C.paper, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div className="disp" style={{ fontSize: 15, letterSpacing: 1, color: C.amber, fontWeight: 600 }}>RESULTADO</div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 14 }}>
        <span style={{ color: "#C9C3B8" }}>Recebido</span>
        <span className="disp" style={{ fontWeight: 700 }}>{brl(stats.recebido)}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 14 }}>
        <span style={{ color: "#C9C3B8" }}>Despesas</span>
        <span className="disp" style={{ fontWeight: 700 }}>− {brl(stats.despTotal)}</span>
      </div>
      <div style={{ height: 1, background: "rgba(255,255,255,.15)", margin: "10px 0" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontWeight: 600 }}>Lucro</span>
        <span className="disp" style={{ fontSize: 26, fontWeight: 700, color: stats.lucro >= 0 ? "#7FD1A0" : "#E88" }}>{brl(stats.lucro)}</span>
      </div>
    </div>
  );
}

export default function AbaDespesas({ ctrl, stats }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button onClick={ctrl.nova} className="btn" style={btnPrimario}>+ Nova despesa</button>
      </div>

      {ctrl.form.aberto && <DespesaForm form={ctrl.form} />}

      <DespesasTabela despesas={ctrl.visiveis} onEditar={ctrl.editar} onExcluir={ctrl.excluir} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 14, marginTop: 20 }}>
        <Painel titulo="Despesas por categoria">
          {stats.porCategoria.length === 0 ? <Vazio /> : stats.porCategoria.map((x) => <Linha key={x.nome} nome={x.nome} valor={brl(x.total)} />)}
        </Painel>
        <CardResultado stats={stats} />
      </div>
    </div>
  );
}
