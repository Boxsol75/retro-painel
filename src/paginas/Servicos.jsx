import React, { useMemo, useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Icone, Status, Vazio } from "../components/ui.jsx";
import { brl, fmtHoras, fmtNum } from "../lib/format.js";
import { ativos, textoPagamento, periodoTexto } from "../dados/calculos.js";

const norm = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Servicos() {
  const { dados, abrir, executar, ehAdmin, nomeDe } = usePainel();
  const [filtro, setFiltro] = useState("todos");
  const [busca, setBusca] = useState("");

  const sv = ativos(dados.servicos);
  const excluidos = dados.servicos.filter((s) => s.excluidoEm);
  const contagem = {
    todos: sv.length,
    andamento: sv.filter((s) => s.status === "andamento").length,
    a_receber: sv.filter((s) => s.status === "a_receber").length,
    pago: sv.filter((s) => s.status === "pago").length,
    sem_cobranca: sv.filter((s) => s.status === "sem_cobranca").length,
    excluidos: excluidos.length,
  };

  const lista = useMemo(() => {
    let l = filtro === "excluidos" ? excluidos : filtro === "todos" ? sv : sv.filter((s) => s.status === filtro);
    if (busca.trim()) {
      const b = norm(busca.trim());
      l = l.filter((s) => norm(`${s.cliente} ${s.indicadoPor} ${s.recebidoPor} ${s.obs}`).includes(b));
    }
    const ordem = { andamento: 0, a_receber: 1, pago: 2, sem_cobranca: 2 };
    return [...l].sort((a, b) =>
      filtro === "todos" && ordem[a.status] !== ordem[b.status]
        ? ordem[a.status] - ordem[b.status]
        : (b.pagoEm || b.dataFim || b.dataInicio || "").localeCompare(a.pagoEm || a.dataFim || a.dataInicio || "") || b.id - a.id
    );
  }, [dados, filtro, busca]); // eslint-disable-line react-hooks/exhaustive-deps

  const excluir = (s) => {
    if (!window.confirm(`Excluir o serviço de ${s.cliente}${s.valor ? ` (${brl(s.valor)})` : ""}?\n\nEle sai das contas, mas fica guardado. ${ehAdmin ? "Você" : "O administrador"} pode restaurar depois.`)) return;
    executar((r) => r.excluirServico(s.id), "Serviço excluído.");
  };

  const filtros = [
    ["todos", "Todos"], ["andamento", "Em andamento"], ["a_receber", "A receber"], ["pago", "Pagos"],
    ...(contagem.sem_cobranca ? [["sem_cobranca", "Sem cobrança"]] : []),
    ...(ehAdmin && contagem.excluidos ? [["excluidos", "Excluídos"]] : []),
  ];

  return (
    <>
      <div className="topo">
        <div><h1>Serviços</h1><p>{contagem.todos} serviços · {contagem.a_receber} a receber</p></div>
        <div className="cresce" />
        <button className="bt y lg" onClick={() => abrir({ tipo: "servico" })}><Icone nome="play" tam={16} />Iniciar serviço</button>
      </div>

      <div className="ferramentas">
        <div className="chips">
          {filtros.map(([id, nome]) => (
            <button key={id} className={`chip ${filtro === id ? "on" : ""}`} onClick={() => setFiltro(id)}>{nome}<small>{contagem[id]}</small></button>
          ))}
        </div>
        <label className="busca"><Icone nome="busca" tam={18} /><span className="sr">Buscar</span><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente, indicação…" /></label>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <div className="lista-cab g-serv"><span>Cliente</span><span>Período</span><span>Horímetro</span><span className="dir">Valor</span><span>Situação</span><span /></div>
        {lista.length === 0 ? (
          <Vazio>{busca ? "Nenhum serviço encontrado." : contagem.todos === 0 ? "Nenhum serviço ainda. Toque em “Iniciar serviço” ou importe uma planilha." : "Nada neste filtro."}</Vazio>
        ) : lista.map((s) => (
          <div key={s.id} className={`linha g-serv ${s.excluidoEm ? "riscado" : ""}`}>
            <div className="c">
              <b>{s.cliente}</b>
              <span>
                {[s.indicadoPor && `indicado por ${s.indicadoPor}`, s.recebidoPor && `recebido por ${s.recebidoPor}`, `lançado por ${nomeDe(s.criadoPor)}`].filter(Boolean).join(" · ")}
              </span>
              {s.obs && <span>“{s.obs}”</span>}
            </div>
            <div className="m n esconde">{periodoTexto(s)}<small>{s.status === "andamento" ? "rodando" : fmtHoras(s.horas)}</small></div>
            <div className="m n esconde">
              {s.horimetroInicial !== null ? `${fmtNum(s.horimetroInicial)} → ${s.horimetroFinal !== null ? fmtNum(s.horimetroFinal) : "?"}` : "—"}
              <small>{s.valorHora ? `${brl(s.valorHora)}/h` : ""}</small>
            </div>
            <div className="v n">{s.status === "sem_cobranca" ? <span className="mudo">—</span> : s.valor !== null ? brl(s.valor) : "—"}</div>
            <div className="m">
              <Status s={s.status} excluido={!!s.excluidoEm} />
              {s.status === "pago" && <small>{textoPagamento(s)}</small>}
            </div>
            <div className="acts">
              {s.excluidoEm ? (
                ehAdmin && <button className="bt sm g" onClick={() => executar((r) => r.restaurarServico(s.id), "Serviço restaurado.")}><Icone nome="voltar" tam={15} />Restaurar</button>
              ) : (
                <>
                  {s.status === "andamento" && <button className="bt sm k" onClick={() => abrir({ tipo: "servico", servico: s, passo: 2 })}>Finalizar</button>}
                  {s.status === "a_receber" && <button className="bt sm y" onClick={() => abrir({ tipo: "receber", servico: s })}>Receber</button>}
                  <button className="ic-bt" title="Editar" aria-label={`Editar ${s.cliente}`} onClick={() => abrir({ tipo: "servico", servico: s })}><Icone nome="lapis" tam={16} /></button>
                  <button className="ic-bt perigo" title="Excluir" aria-label={`Excluir ${s.cliente}`} onClick={() => excluir(s)}><Icone nome="lixo" tam={16} /></button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
