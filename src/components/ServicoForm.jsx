import React from "react";
import { C, btnEscuro, btnNeutro, cardStyle, inputStyle } from "../styles/theme.js";
import { FORMAS } from "../data/constantes.js";
import { Field } from "./ui.jsx";

export default function ServicoForm({ form }) {
  const { editando, valores, setCampo, setHoras, salvar, fechar } = form;

  return (
    <div style={{ ...cardStyle, borderLeft: `4px solid ${C.amber}`, padding: 18, marginTop: 16 }}>
      <div className="disp" style={{ fontSize: 20, fontWeight: 700, marginBottom: 14 }}>
        {editando ? "Editar serviço" : "Novo serviço"}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
        <Field label="Cliente">
          <input style={inputStyle} value={valores.cliente} onChange={(e) => setCampo("cliente", e.target.value)} placeholder="Nome" />
        </Field>
        <Field label="Horas">
          <input style={inputStyle} type="number" step="0.1" value={valores.horas} onChange={(e) => setHoras(e.target.value)} placeholder="0.0" />
        </Field>
        <Field label="Valor (R$)">
          <input style={inputStyle} type="number" value={valores.valor} onChange={(e) => setCampo("valor", e.target.value)} placeholder="auto" />
        </Field>
        <Field label="Forma de pagamento">
          <select style={inputStyle} value={valores.forma} onChange={(e) => setCampo("forma", e.target.value)}>
            <option value="">— A receber —</option>
            {FORMAS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </Field>
        <Field label="Data do pagamento">
          <input style={inputStyle} type="date" value={valores.data} onChange={(e) => setCampo("data", e.target.value)} />
        </Field>
        <Field label="Recebido por">
          <input style={inputStyle} value={valores.recebidoPor} onChange={(e) => setCampo("recebidoPor", e.target.value)} placeholder="Ex.: Erica" />
        </Field>
        <Field label="Indicado por">
          <input style={inputStyle} value={valores.indicadoPor} onChange={(e) => setCampo("indicadoPor", e.target.value)} placeholder="opcional" />
        </Field>
        <Field label="Observação" largura="full">
          <input style={inputStyle} value={valores.obs} onChange={(e) => setCampo("obs", e.target.value)} placeholder="opcional" />
        </Field>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button onClick={salvar} className="btn" style={btnEscuro}>Salvar</button>
        <button onClick={fechar} className="btn" style={btnNeutro}>Cancelar</button>
      </div>
    </div>
  );
}
