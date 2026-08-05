import React from "react";
import { C, btnIcone } from "../styles/theme.js";
import { brl, fmtData } from "../lib/format.js";
import { LinhaVazia, Tabela } from "./ui.jsx";

const COLUNAS = ["Data", "Categoria", "Descrição", "Valor", ""];

export default function DespesasTabela({ despesas, onEditar, onExcluir }) {
  return (
    <Tabela colunas={COLUNAS} minWidth={600}>
      {despesas.map((d) => (
        <tr key={d.id} className="rowh" style={{ borderBottom: `1px solid ${C.line}` }}>
          <td style={{ padding: "11px 14px", fontSize: 13.5, color: C.muted, whiteSpace: "nowrap" }}>{fmtData(d.data)}</td>
          <td style={{ padding: "11px 14px" }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, background: C.soft, border: `1px solid ${C.line}`, padding: "3px 10px", borderRadius: 20 }}>
              {d.categoria}
            </span>
          </td>
          <td style={{ padding: "11px 14px", fontSize: 14 }}>{d.descricao || <span style={{ color: C.muted }}>—</span>}</td>
          <td className="disp" style={{ padding: "11px 14px", fontSize: 17, fontWeight: 700, color: C.red, whiteSpace: "nowrap" }}>{brl(d.valor)}</td>
          <td style={{ padding: "8px 14px", whiteSpace: "nowrap", textAlign: "right" }}>
            <button onClick={() => onEditar(d)} title="Editar" className="btn" style={{ ...btnIcone, marginRight: 6 }}>✎</button>
            <button onClick={() => onExcluir(d.id)} title="Excluir" className="btn" style={{ ...btnIcone, color: C.red }}>✕</button>
          </td>
        </tr>
      ))}
      {despesas.length === 0 && (
        <LinhaVazia colunas={COLUNAS.length} texto="Nenhuma despesa lançada. Comece registrando diesel e manutenção." />
      )}
    </Tabela>
  );
}
