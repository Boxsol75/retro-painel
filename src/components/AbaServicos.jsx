import React from "react";
import { btnPrimario } from "../styles/theme.js";
import { brl } from "../lib/format.js";
import { Linha, Painel, Segmentos, Vazio } from "./ui.jsx";
import ServicoForm from "./ServicoForm.jsx";
import ServicosTabela from "./ServicosTabela.jsx";

export default function AbaServicos({ ctrl, stats }) {
  const filtros = [
    { id: "todos", label: "Todos" },
    { id: "pendentes", label: `Pendentes${stats.pendCount ? ` (${stats.pendCount})` : ""}` },
    { id: "pagos", label: "Pagos" },
  ];

  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <Segmentos opcoes={filtros} valor={ctrl.filtro} onChange={ctrl.setFiltro} compacto />
        <button onClick={ctrl.novo} className="btn" style={btnPrimario}>+ Novo serviço</button>
      </div>

      {ctrl.form.aberto && <ServicoForm form={ctrl.form} />}

      <ServicosTabela
        servicos={ctrl.visiveis}
        onBaixa={ctrl.darBaixa}
        onEditar={ctrl.editar}
        onExcluir={ctrl.excluir}
      />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 14, marginTop: 20 }}>
        <Painel titulo="Entradas por forma de pagamento">
          {stats.porForma.length === 0 ? <Vazio /> : stats.porForma.map((x) => <Linha key={x.nome} nome={x.nome} valor={brl(x.total)} />)}
        </Painel>
        <Painel titulo="Prestação de contas (dinheiro em mãos)">
          {Object.keys(stats.repasses).length === 0 ? (
            <Vazio texto="Nenhum valor sob responsabilidade de terceiros." />
          ) : (
            Object.entries(stats.repasses).map(([nome, valor]) => <Linha key={nome} nome={nome} valor={brl(valor)} />)
          )}
        </Painel>
      </div>
    </div>
  );
}
