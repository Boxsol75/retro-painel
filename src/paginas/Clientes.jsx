import React, { useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Icone, Vazio } from "../components/ui.jsx";
import { brl, fmtData, fmtHoras } from "../lib/format.js";
import { resumoClientes } from "../dados/calculos.js";

const norm = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Clientes() {
  const { dados, executar } = usePainel();
  const [busca, setBusca] = useState("");
  const todos = resumoClientes(dados.servicos, dados.cadastro || []);
  const lista = busca.trim() ? todos.filter((c) => norm(c.nome).includes(norm(busca.trim()))) : todos;
  const devendo = todos.filter((c) => c.aberto > 0).length;

  return (
    <>
      <div className="topo">
        <div><h1>Clientes</h1><p>{todos.length} clientes · {devendo} com pagamento em aberto</p></div>
      </div>
      <div className="ferramentas">
        <label className="busca"><Icone nome="busca" tam={18} /><span className="sr">Buscar</span><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente" /></label>
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <div className="lista-cab g-cli"><span>Cliente</span><span className="dir">Serviços</span><span className="dir">Horas</span><span className="dir">Pago</span><span className="dir">Em aberto</span><span className="dir">Último</span></div>
        {lista.length === 0 ? <Vazio>Nenhum cliente encontrado.</Vazio> : lista.map((c) => (
          <div key={c.nome} className="linha g-cli">
            <div className="c">
              <b>{c.nome}{c.semCobranca && <span className="st sem_cobranca" style={{ marginLeft: 8 }}>Não cobrar</span>}</b>
              {c.contato && <span>{c.contato}</span>}
              <button type="button" className="link" style={{ alignSelf: "flex-start", fontSize: 12.5 }}
                onClick={() => executar((r) => r.marcarCobranca({ id: c.id, nome: c.nome }, !c.semCobranca),
                  c.semCobranca ? `${c.nome} volta a ser cobrado.` : `${c.nome} marcado para não cobrar. Os próximos serviços já vêm sem cobrança.`)}>
                {c.semCobranca ? "Voltar a cobrar" : "Marcar para não cobrar"}
              </button>
            </div>
            <div className="m dir n esconde">{c.qtd}</div>
            <div className="m dir n esconde">{fmtHoras(c.horas)}</div>
            <div className="m dir n esconde">{brl(c.pago)}</div>
            <div className={`v n ${c.aberto > 0 ? "bad-t" : "mudo"}`}>{c.aberto > 0 ? brl(c.aberto) : "—"}</div>
            <div className="m dir n esconde">{c.ultimo ? fmtData(c.ultimo) : "—"}</div>
          </div>
        ))}
      </div>
    </>
  );
}
