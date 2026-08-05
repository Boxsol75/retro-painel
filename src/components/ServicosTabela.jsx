import React from "react";
import { C, btnIcone, btnPrimario } from "../styles/theme.js";
import { brl, fmtData, fmtHoras } from "../lib/format.js";
import { Etiqueta, LinhaVazia, Tabela } from "./ui.jsx";

const COLUNAS = ["Cliente", "Data", "Horas", "Valor", "Pagamento", "Status", ""];

/* Sublinha com indicação, quem recebeu e observação. */
function Detalhes({ s }) {
  if (!s.indicadoPor && !s.recebidoPor && !s.obs) return null;
  const partes = [];
  if (s.indicadoPor) partes.push(`indicado por ${s.indicadoPor}`);
  if (s.recebidoPor) partes.push(`recebido por ${s.recebidoPor}`);
  if (s.obs) partes.push(s.obs);
  return <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>{partes.join(" · ")}</div>;
}

export default function ServicosTabela({ servicos, onBaixa, onEditar, onExcluir }) {
  return (
    <Tabela colunas={COLUNAS} minWidth={720}>
      {servicos.map((s) => (
        <tr key={s.id} className="rowh" style={{ borderBottom: `1px solid ${C.line}` }}>
          <td style={{ padding: "11px 14px" }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{s.cliente}</div>
            <Detalhes s={s} />
          </td>
          <td style={{ padding: "11px 14px", fontSize: 13.5, color: C.muted, whiteSpace: "nowrap" }}>{fmtData(s.data)}</td>
          <td style={{ padding: "11px 14px", fontSize: 13.5, whiteSpace: "nowrap" }}>{fmtHoras(s.horas)}</td>
          <td className="disp" style={{ padding: "11px 14px", fontSize: 17, fontWeight: 700, whiteSpace: "nowrap" }}>{brl(s.valor)}</td>
          <td style={{ padding: "11px 14px", fontSize: 13.5 }}>{s.forma || <span style={{ color: C.muted }}>—</span>}</td>
          <td style={{ padding: "11px 14px" }}>
            <Etiqueta tipo={s.forma ? "pago" : "pendente"} />
          </td>
          <td style={{ padding: "8px 14px", whiteSpace: "nowrap", textAlign: "right" }}>
            {!s.forma && (
              <button onClick={() => onBaixa(s)} className="btn" style={{ ...btnPrimario, fontSize: 12, padding: "6px 11px", borderRadius: 7, marginRight: 6 }}>
                Dar baixa
              </button>
            )}
            <button onClick={() => onEditar(s)} title="Editar" className="btn" style={{ ...btnIcone, marginRight: 6 }}>✎</button>
            <button onClick={() => onExcluir(s.id)} title="Excluir" className="btn" style={{ ...btnIcone, color: C.red }}>✕</button>
          </td>
        </tr>
      ))}
      {servicos.length === 0 && (
        <LinhaVazia colunas={COLUNAS.length} texto="Nenhum serviço neste filtro. Registre um novo acima." />
      )}
    </Tabela>
  );
}
