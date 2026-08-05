import React from "react";
import { C, btnEscuro, btnNeutro, cardStyle, inputStyle } from "../styles/theme.js";
import { CATEGORIAS } from "../data/constantes.js";
import { Field } from "./ui.jsx";

export default function DespesaForm({ form }) {
  const { editando, valores, setCampo, salvar, fechar } = form;

  return (
    <div style={{ ...cardStyle, borderLeft: `4px solid ${C.amber}`, padding: 18, marginTop: 16 }}>
      <div className="disp" style={{ fontSize: 20, fontWeight: 700, marginBottom: 14 }}>
        {editando ? "Editar despesa" : "Nova despesa"}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
        <Field label="Data">
          <input style={inputStyle} type="date" value={valores.data} onChange={(e) => setCampo("data", e.target.value)} />
        </Field>
        <Field label="Categoria">
          <select style={inputStyle} value={valores.categoria} onChange={(e) => setCampo("categoria", e.target.value)}>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Valor (R$)">
          <input style={inputStyle} type="number" value={valores.valor} onChange={(e) => setCampo("valor", e.target.value)} placeholder="0,00" />
        </Field>
        <Field label="Descrição" largura="full">
          <input style={inputStyle} value={valores.descricao} onChange={(e) => setCampo("descricao", e.target.value)} placeholder="Ex.: Abastecimento, troca de óleo..." />
        </Field>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button onClick={salvar} className="btn" style={btnEscuro}>Salvar</button>
        <button onClick={fechar} className="btn" style={btnNeutro}>Cancelar</button>
      </div>
    </div>
  );
}
