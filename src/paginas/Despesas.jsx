import React, { useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Icone, Vazio } from "../components/ui.jsx";
import { brl, fmtData, nomeMes } from "../lib/format.js";
import { ativos, CONTAS } from "../dados/calculos.js";
import { SeletorPeriodo } from "./Inicio.jsx";

export default function Despesas() {
  const { dados, abrir, executar, ehAdmin, periodo, nomeDe } = usePainel();
  const [verExcluidas, setVerExcluidas] = useState(false);
  const base = verExcluidas ? dados.despesas.filter((d) => d.excluidoEm) : ativos(dados.despesas);
  const lista = base.filter((d) => periodo === "tudo" || d.data.startsWith(periodo)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const total = lista.reduce((a, d) => a + d.valor, 0);
  const porCat = Object.entries(lista.reduce((m, d) => ({ ...m, [d.categoria]: (m[d.categoria] || 0) + d.valor }), {})).sort((a, b) => b[1] - a[1]);
  const qtdExcluidas = dados.despesas.filter((d) => d.excluidoEm).length;

  const excluir = (d) => {
    if (!window.confirm(`Excluir a despesa ${d.categoria} de ${brl(d.valor)}?\n\nEla fica guardada e pode ser restaurada pelo administrador.`)) return;
    executar((r) => r.excluirDespesa(d.id), "Despesa excluída.");
  };

  return (
    <>
      <div className="topo">
        <div><h1>Despesas</h1><p>{brl(total)} {periodo === "tudo" ? "no total" : `em ${nomeMes(periodo)}`}</p></div>
        <div className="cresce" />
        <SeletorPeriodo />
        <button className="bt y lg" onClick={() => abrir({ tipo: "despesa" })}><Icone nome="menos" tam={18} />Lançar despesa</button>
      </div>

      {porCat.length > 0 && (
        <div className="chips" style={{ marginBottom: 14 }}>
          {porCat.map(([c, v]) => <span key={c} className="chip" style={{ background: "var(--panel)", border: "1px solid var(--line)" }}>{c} · <span className="n">{brl(v)}</span></span>)}
        </div>
      )}
      {ehAdmin && qtdExcluidas > 0 && (
        <div className="chips" style={{ marginBottom: 14 }}>
          <button className={`chip ${!verExcluidas ? "on" : ""}`} onClick={() => setVerExcluidas(false)}>Ativas</button>
          <button className={`chip ${verExcluidas ? "on" : ""}`} onClick={() => setVerExcluidas(true)}>Excluídas<small>{qtdExcluidas}</small></button>
        </div>
      )}

      <div className="card" style={{ overflow: "hidden" }}>
        <div className="lista-cab g-desp"><span>Data</span><span>Categoria</span><span>Descrição</span><span>Pago com</span><span className="dir">Valor</span><span /></div>
        {lista.length === 0 ? <Vazio>Nenhuma despesa neste período.</Vazio> : lista.map((d) => (
          <div key={d.id} className={`linha g-desp ${d.excluidoEm ? "riscado" : ""}`}>
            <div className="m n">{fmtData(d.data)}</div>
            <div className="c"><b style={{ fontSize: 14.5 }}>{d.categoria}</b><span>lançado por {nomeDe(d.criadoPor)}</span></div>
            <div className="m esconde">{d.descricao || "—"}</div>
            <div className="m esconde">{d.conta ? CONTAS[d.conta] : "Não informado"}{d.responsavel && <small>{d.responsavel}</small>}</div>
            <div className="v n">{brl(d.valor)}</div>
            <div className="acts">
              {d.excluidoEm ? (
                <button className="bt sm g" onClick={() => executar((r) => r.restaurarDespesa(d.id), "Despesa restaurada.")}>Restaurar</button>
              ) : (
                <>
                  <button className="ic-bt" aria-label="Editar" title="Editar" onClick={() => abrir({ tipo: "despesa", despesa: d })}><Icone nome="lapis" tam={16} /></button>
                  <button className="ic-bt perigo" aria-label="Excluir" title="Excluir" onClick={() => excluir(d)}><Icone nome="lixo" tam={16} /></button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
