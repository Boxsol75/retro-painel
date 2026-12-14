import React, { useMemo, useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Janela, Campo, CampoNumero, Icone } from "../components/ui.jsx";
import { arred2, brl, fmtData, fmtHoras, fmtNum, hoje, lerNumero, paraCampo } from "../lib/format.js";
import { ativos, ultimoHorimetro, nomesConhecidos } from "../dados/calculos.js";
import CamposPagamento, { pagamentoInicial, aplicarPagamento } from "./Pagamento.jsx";

/* Cadastro, edição e finalização de serviço, em 3 passos. */
export default function ServicoModal({ servico, passo: passoInicial }) {
  const { dados, executar, fechar } = usePainel();
  const editando = Boolean(servico);
  const finalizando = servico?.status === "andamento";
  const ultimoHor = useMemo(() => ultimoHorimetro(dados), [dados]);
  const sugestaoHor = ultimoHor?.valor ?? null;
  /* O último serviço terminado deste cliente foi sem cobrança? (ex.: o dono) */
  const clienteSemCobranca = (nome) => {
    const n = (nome || "").trim().toLowerCase();
    if (!n) return false;
    const u = ativos(dados.servicos)
      .filter((s) => s.cliente.trim().toLowerCase() === n && s.status !== "andamento" && s.id !== servico?.id)
      .sort((a, b) => (b.dataFim || b.dataInicio || "").localeCompare(a.dataFim || a.dataInicio || "") || b.id - a.id)[0];
    return u?.status === "sem_cobranca";
  };

  const [f, setF] = useState(() => ({
    cliente: servico?.cliente || "",
    dataInicio: servico?.dataInicio || hoje(),
    dataFim: servico?.dataFim || (finalizando ? hoje() : ""),
    indicadoPor: servico?.indicadoPor || "",
    modo: servico && servico.horimetroInicial === null && servico.horas !== null ? "horas" : "horimetro",
    hi: servico ? paraCampo(servico.horimetroInicial) : sugestaoHor !== null ? paraCampo(sugestaoHor) : "",
    hf: servico ? paraCampo(servico.horimetroFinal) : "",
    horas: servico?.horas !== null && servico?.horas !== undefined ? paraCampo(servico.horas) : "",
    valorHora: paraCampo(servico?.valorHora ?? dados.valorHora),
    valorManual: null,
    obs: servico?.obs || "",
    cobrar: servico && servico.status !== "andamento" ? servico.status !== "sem_cobranca" : !clienteSemCobranca(servico?.cliente),
  }));
  const [pg, setPg] = useState(() => pagamentoInicial(servico));
  const [passo, setPasso] = useState(passoInicial || 1);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const mudar = (campo) => (v) => { setF((x) => ({ ...x, [campo]: v })); setErro(""); };
  const mudarCliente = (v) => {
    setF((x) => ({ ...x, cliente: v, ...(!editando || finalizando ? { cobrar: !clienteSemCobranca(v) } : {}) }));
    setErro("");
  };

  /* ---- cálculos ---- */
  const hi = lerNumero(f.hi), hf = lerNumero(f.hf), vh = lerNumero(f.valorHora);
  const emAndamento = f.modo === "horimetro" && hf === null;
  const horas = f.modo === "horimetro" ? (hi !== null && hf !== null && !isNaN(hi) && !isNaN(hf) ? arred2(hf - hi) : null) : lerNumero(f.horas);
  const valorCalc = horas !== null && !isNaN(horas) && horas >= 0 && vh && !isNaN(vh) ? arred2(horas * vh) : null;
  const valorManual = f.valorManual !== null ? lerNumero(f.valorManual) : null;
  const semCobranca = !emAndamento && !f.cobrar;
  const valor = semCobranca ? 0 : valorManual !== null && !isNaN(valorManual) ? arred2(valorManual) : valorCalc;

  const clientes = useMemo(() => {
    const m = new Map();
    ativos(dados.servicos).forEach((s) => m.set(s.cliente.trim().toLowerCase(), { nome: s.cliente.trim(), qtd: (m.get(s.cliente.trim().toLowerCase())?.qtd || 0) + 1, ultimo: s.id }));
    return [...m.values()].sort((a, b) => b.ultimo - a.ultimo);
  }, [dados.servicos]);
  const jaAtendido = clientes.find((c) => c.nome.toLowerCase() === f.cliente.trim().toLowerCase());
  const todosClientes = useMemo(() => {
    const vistos = new Set(clientes.map((c) => c.nome.toLowerCase()));
    return [...clientes.map((c) => c.nome), ...(dados.cadastro || []).map((k) => (k.nome || "").trim()).filter((n) => n && !vistos.has(n.toLowerCase()) && vistos.add(n.toLowerCase()))];
  }, [clientes, dados.cadastro]);
  const cadastrado = (dados.cadastro || []).find((k) => (k.nome || "").trim().toLowerCase() === f.cliente.trim().toLowerCase());
  const nomes = nomesConhecidos(dados);

  /* ---- validação por passo ---- */
  function validar(p) {
    if (p >= 1) {
      if (!f.cliente.trim()) return [1, "Informe o nome do cliente."];
      if (!f.dataInicio) return [1, "Informe a data de início."];
      if (f.dataFim && f.dataFim < f.dataInicio) return [1, "A data de fim não pode ser antes da de início."];
    }
    if (p >= 2) {
      if (!vh || isNaN(vh) || vh <= 0) return [2, "Valor da hora inválido."];
      if (f.modo === "horimetro") {
        if (hi === null || isNaN(hi) || hi < 0) return [2, "Digite o número do horímetro ao começar."];
        if (hf !== null && (isNaN(hf) || hf < hi)) return [2, `O número ao terminar não pode ser menor que o do começo (${fmtNum(hi)}).`];
        if (hf !== null && hf - hi > 300) return [2, "Mais de 300 horas num serviço. Confira os números do horímetro."];
      } else {
        if (horas === null || isNaN(horas) || horas <= 0) return [2, "Informe quantas horas a máquina trabalhou."];
      }
      if (!emAndamento && !semCobranca && (valor === null || isNaN(valor) || valor < 0)) return [2, "Valor do serviço inválido."];
    }
    return null;
  }

  function avancar() {
    const e = validar(passo);
    if (e) { setPasso(e[0]); setErro(e[1]); return; }
    setErro("");
    if (passo === 2 && (emAndamento || semCobranca)) return salvar();
    setPasso(passo + 1);
  }

  async function salvar() {
    const e = validar(3);
    if (e) { setPasso(e[0]); setErro(e[1]); return; }
    let pagamento = { status: "andamento", valorDinheiro: null, valorPan: null, meio: null, pagoEm: null, recebidoPor: pg.recebidoPor };
    if (semCobranca) {
      pagamento = { status: "sem_cobranca", valorDinheiro: null, valorPan: null, meio: null, pagoEm: null, recebidoPor: "" };
    } else if (!emAndamento) {
      const r = aplicarPagamento(valor, pg);
      if (r.erro) { setErro(r.erro); return; }
      pagamento = r.campos;
    }
    const dados_ = {
      cliente: f.cliente.trim(),
      dataInicio: f.dataInicio,
      dataFim: emAndamento ? null : f.dataFim || (hoje() >= f.dataInicio ? hoje() : f.dataInicio),
      horimetroInicial: f.modo === "horimetro" ? hi : null,
      horimetroFinal: f.modo === "horimetro" ? hf : null,
      horas: emAndamento ? null : horas,
      valorHora: vh,
      valor: emAndamento ? null : valor,
      indicadoPor: f.indicadoPor,
      obs: f.obs,
      ...pagamento,
    };
    if (dados_.dataFim && dados_.dataFim < dados_.dataInicio) dados_.dataFim = dados_.dataInicio;
    setSalvando(true);
    const ok = await executar(
      (r) => (editando ? r.atualizarServico(servico.id, dados_) : r.criarServico(dados_)),
      emAndamento ? (editando ? "Serviço atualizado." : "Serviço iniciado. Finalize quando terminar.") : semCobranca ? "Serviço salvo sem cobrança." : editando ? "Serviço salvo." : "Serviço cadastrado."
    );
    setSalvando(false);
    if (ok) fechar();
  }

  const titulo = finalizando ? `Finalizar · ${servico.cliente}` : editando ? `Editar · ${servico.cliente}` : "Novo serviço";
  const nomesPassos = ["Quem e quando", "Horas", "Pagamento"];
  const ultimo = passo === 3 || (passo === 2 && (emAndamento || semCobranca));

  return (
    <Janela
      titulo={titulo}
      sub={finalizando ? `Começou em ${new Date(servico.dataInicio + "T00:00:00").toLocaleDateString("pt-BR")} · horímetro ${fmtNum(servico.horimetroInicial)}` : undefined}
      onFechar={fechar}
      cabExtra={
        <div className="passos">
          {nomesPassos.map((n, i) => (
            <button key={n} type="button" className={`passo ${passo === i + 1 ? "on" : passo > i + 1 ? "feito" : ""}`}
              onClick={() => { const e = validar(i); if (!e || i + 1 <= passo) { setPasso(i + 1); setErro(""); } }}
              disabled={i === 2 && (emAndamento || semCobranca)}>
              <i>{passo > i + 1 ? "✓" : i + 1}</i><span>{n}</span>
            </button>
          ))}
        </div>
      }
      rodape={
        <>
          {passo > 1 && <button className="bt g" onClick={() => { setPasso(passo - 1); setErro(""); }} style={{ marginRight: "auto" }}>Voltar</button>}
          <button className="bt ln" onClick={fechar}>Cancelar</button>
          {ultimo ? (
            <button className="bt y lg" onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : emAndamento ? (editando ? "Salvar" : "Iniciar serviço") : semCobranca ? "✓ Salvar sem cobrança" : "✓ Salvar serviço"}</button>
          ) : (
            <button className="bt k lg" onClick={avancar}>Continuar →</button>
          )}
        </>
      }
    >
      {passo === 1 && (
        <>
          <Campo rotulo="Cliente" dica={jaAtendido ? `Já atendido ${jaAtendido.qtd}×${cadastrado?.telefone ? " · " + cadastrado.telefone : ""}` : cadastrado ? `Cliente cadastrado${cadastrado.telefone ? " · " + cadastrado.telefone : ""}` : todosClientes.length ? "Toque num recente ou comece a digitar" : undefined}>
            <input className="in" value={f.cliente} onChange={(e) => mudarCliente(e.target.value)} list="lista-clientes" maxLength={120} placeholder="Nome do cliente" autoComplete="off" />
            <datalist id="lista-clientes">{todosClientes.map((n) => <option key={n} value={n} />)}</datalist>
          </Campo>
          {!f.cliente && clientes.length > 0 && (
            <div className="chips">{clientes.slice(0, 6).map((c) => <button key={c.nome} type="button" className="chip" onClick={() => mudarCliente(c.nome)}>{c.nome}</button>)}</div>
          )}
          <div className="g2">
            <Campo rotulo="Início"><input type="date" className="in" value={f.dataInicio} onChange={(e) => mudar("dataInicio")(e.target.value)} /></Campo>
            <Campo rotulo="Fim" dica={!f.dataFim ? "Deixe em branco se ainda não terminou" : undefined}><input type="date" className="in" value={f.dataFim} min={f.dataInicio} onChange={(e) => mudar("dataFim")(e.target.value)} /></Campo>
          </div>
          <Campo rotulo="Indicado por" opcional><input className="in" value={f.indicadoPor} onChange={(e) => mudar("indicadoPor")(e.target.value)} maxLength={60} /></Campo>
        </>
      )}

      {passo === 2 && (
        <>
          <div className="troca" role="group" aria-label="Como contar as horas">
            <button type="button" className={f.modo === "horimetro" ? "on" : ""} onClick={() => mudar("modo")("horimetro")}>Pelo horímetro</button>
            <button type="button" className={f.modo === "horas" ? "on" : ""} onClick={() => mudar("modo")("horas")}>Digitar as horas</button>
          </div>
          <div className="dica" style={{ marginTop: -4 }}>
            {f.modo === "horimetro"
              ? "O horímetro é o relógio de horas da máquina. O app faz a conta: número ao terminar − número ao começar."
              : "Use quando não tiver o número do relógio da máquina."}
          </div>
          {f.modo === "horimetro" ? (
            <>
              <div className="g2">
                <Campo rotulo="Ao começar" dica={!editando && sugestaoHor !== null ? `Último número da máquina${ultimoHor.data ? `, em ${fmtData(ultimoHor.data)}` : ""}. Confira no relógio.` : "Número no relógio da máquina antes de começar"}>
                  <CampoNumero valor={f.hi} onChange={mudar("hi")} placeholder="Ex.: 1234,5" autoFocus={!finalizando} />
                </Campo>
                <Campo rotulo="Ao terminar" dica={hf === null ? "Ainda trabalhando? Deixe em branco." : undefined}>
                  <CampoNumero valor={f.hf} onChange={mudar("hf")} placeholder="Ex.: 1236,8" autoFocus={finalizando} />
                </Campo>
              </div>
            </>
          ) : (
            <Campo rotulo="Horas trabalhadas"><CampoNumero valor={f.horas} onChange={mudar("horas")} placeholder="Ex.: 2,5" autoFocus /></Campo>
          )}

          {emAndamento ? (
            <div className="caixa-info">
              <b>Sem o número ao terminar, o serviço fica aberto.</b> Quando a máquina parar, toque em <b>Finalizar</b> no Início e digite o número. O valor é calculado na hora.
            </div>
          ) : (
            <>
            <div className="cobrar">
              <span>Cobrar este serviço?</span>
              <div className="troca" role="group" aria-label="Cobrar este serviço?">
                <button type="button" className={f.cobrar ? "on" : ""} onClick={() => mudar("cobrar")(true)}>Cobrar</button>
                <button type="button" className={!f.cobrar ? "on" : ""} onClick={() => mudar("cobrar")(false)}>Sem cobrança</button>
              </div>
            </div>
            {semCobranca ? (
            <div className="calc">
              <small>Sem cobrança</small>
              <div className="v n">R$ 0,00</div>
              <div className="r">
                <span><b className="n">{horas !== null && !isNaN(horas) && horas >= 0 ? fmtHoras(horas) : "—"}</b> de máquina{valorCalc !== null ? <> · cobrando, seria <b className="n">{brl(valorCalc)}</b></> : null}</span>
              </div>
            </div>
            ) : (
            <div className="calc">
              <small>Valor do serviço</small>
              <div className="v n">{valor !== null && !isNaN(valor) ? brl(valor) : "—"}</div>
              <div className="r">
                <span><b className="n">{horas !== null && !isNaN(horas) && horas >= 0 ? fmtHoras(horas) : "—"}</b> × <b className="n">{vh && !isNaN(vh) ? brl(vh) : "—"}</b>{valorManual !== null && " · valor ajustado à mão"}</span>
              </div>
            </div>
            )}
            </>
          )}
          <div className="g2">
            <Campo rotulo="Valor da hora neste serviço"><CampoNumero valor={f.valorHora} onChange={mudar("valorHora")} /></Campo>
            {!emAndamento && !semCobranca && (
              <Campo rotulo="Ajustar valor total" opcional dica={f.valorManual !== null ? <button type="button" className="link" onClick={() => mudar("valorManual")(null)}>Voltar ao cálculo</button> : "Use só se cobrou diferente"}>
                <CampoNumero valor={f.valorManual ?? ""} onChange={(v) => mudar("valorManual")(v === "" ? null : v)} placeholder={valorCalc !== null ? paraCampo(valorCalc, 2) : ""} />
              </Campo>
            )}
          </div>
        </>
      )}

      {passo === 3 && (
        <>
          <div className="calc" style={{ padding: "11px 14px" }}>
            <div className="r" style={{ margin: 0 }}><span>{f.cliente} · <b>{fmtHoras(horas)}</b></span><span className="n" style={{ fontSize: 22, fontWeight: 900, color: "var(--y)" }}>{brl(valor)}</span></div>
          </div>
          <CamposPagamento valor={valor} pg={pg} setPg={setPg} nomes={nomes} />
          <Campo rotulo="Observação" opcional><textarea className="in" value={f.obs} onChange={(e) => mudar("obs")(e.target.value)} maxLength={500} /></Campo>
        </>
      )}

      {erro && <div className="caixa-erro" role="alert"><Icone nome="x" tam={14} /> {erro}</div>}
    </Janela>
  );
}
