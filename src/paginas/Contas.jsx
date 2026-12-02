import React from "react";
import { usePainel } from "../components/Painel.jsx";
import { Icone, Vazio } from "../components/ui.jsx";
import { brl, fmtData } from "../lib/format.js";
import { calcularMovimentos, calcularSaldos } from "../dados/calculos.js";
import { CartoesContas } from "./Inicio.jsx";

const valorMov = (v) => (v ? <span className={`n ${v > 0 ? "ok-t" : "bad-t"}`} style={{ fontWeight: 700 }}>{v > 0 ? "+" : "−"} {brl(Math.abs(v))}</span> : <span className="mudo">—</span>);

export default function Contas() {
  const { dados, abrir, executar } = usePainel();
  const s = calcularSaldos(dados);
  const movs = calcularMovimentos(dados);

  const cancelarDeposito = (m) => {
    if (!window.confirm(`Cancelar o depósito de ${brl(m.pan)} de ${fmtData(m.data)}? O valor volta para o dinheiro em espécie.`)) return;
    executar((r) => r.excluirDeposito(m.id), "Depósito cancelado.");
  };

  return (
    <>
      <div className="topo">
        <div><h1>Contas</h1><p>Total nas duas contas: <b className="n" style={{ color: "var(--ink)" }}>{brl(s.total)}</b></p></div>
        <div className="cresce" />
        <button className="bt y lg" onClick={() => abrir({ tipo: "deposito" })} disabled={s.dinheiro <= 0}><Icone nome="banco" tam={18} />Depositar no Pan</button>
      </div>

      <div className="g2" style={{ marginBottom: 16 }}><CartoesContas compacto /></div>

      <div className="card" style={{ overflow: "hidden" }}>
        <div className="cab"><h3>Entradas e saídas</h3><span className="mudo" style={{ fontSize: 13 }}>{movs.length} movimentos</span></div>
        <div className="lista-cab g-mov"><span>Data</span><span>Descrição</span><span className="dir">Dinheiro</span><span className="dir">Banco Pan</span></div>
        {movs.length === 0 ? <Vazio>Nenhum movimento ainda.</Vazio> : movs.map((m) => (
          <div key={m.chave} className="linha g-mov">
            <div className="m n">{fmtData(m.data)}</div>
            <div className="c">
              <b style={{ fontSize: 14.5 }}>{m.texto}</b>
              {m.sub && <span>{m.sub}</span>}
              {m.deposito && <button className="link" style={{ fontSize: 12.5 }} onClick={() => cancelarDeposito(m)}>Cancelar depósito</button>}
            </div>
            <div className="dir">{valorMov(m.dinheiro)}</div>
            <div className="dir">{valorMov(m.pan)}</div>
          </div>
        ))}
      </div>
    </>
  );
}
