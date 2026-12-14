import React, { useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Janela, Campo, CampoNumero, EscolhaNome, Icone } from "../components/ui.jsx";
import { brl, fmtHoras, hoje, lerNumero, paraCampo, fmtDataCurta, fmtData, fmtNum, arred2 } from "../lib/format.js";
import { ativos, calcularAtencao, calcularSaldos, nomesConhecidos, ultimoHorimetro, clienteNaoCobra } from "../dados/calculos.js";
import { CATEGORIAS } from "../config.js";
import ServicoModal from "./ServicoModal.jsx";
import CamposPagamento, { pagamentoInicial, aplicarPagamento } from "./Pagamento.jsx";

function Erro({ texto }) {
  return texto ? <div className="caixa-erro" role="alert">{texto}</div> : null;
}

/* Dar baixa num serviço que estava a receber. */
function ReceberModal({ servico }) {
  const { dados, executar, fechar } = usePainel();
  const [pg, setPg] = useState(() => ({ ...pagamentoInicial(servico), tipo: "dinheiro" }));
  const [naoCobrar, setNaoCobrar] = useState(() => clienteNaoCobra(dados, servico.cliente, servico.id));
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  async function salvar() {
    let campos, aviso;
    if (naoCobrar) {
      campos = { status: "sem_cobranca", valor: 0, valorDinheiro: null, valorPan: null, meio: null, pagoEm: null, recebidoPor: "" };
      aviso = `Serviço de ${servico.cliente} ficou sem cobrança.`;
    } else {
      const r = aplicarPagamento(servico.valor, pg);
      if (r.erro) return setErro(r.erro);
      campos = r.campos;
      aviso = `Recebido ${brl(servico.valor)} de ${servico.cliente}.`;
    }
    setSalvando(true);
    const ok = await executar((repo) => repo.atualizarServico(servico.id, { ...servico, ...campos }), aviso);
    setSalvando(false);
    if (ok) fechar();
  }
  return (
    <Janela titulo={`Receber · ${servico.cliente}`} sub={`${fmtHoras(servico.horas)} · ${brl(servico.valor)}`} onFechar={fechar}
      rodape={<><button className="bt ln" onClick={fechar}>Cancelar</button><button className="bt y lg" onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : naoCobrar ? "✓ Salvar sem cobrança" : `✓ Confirmar ${brl(servico.valor)}`}</button></>}>
      <div className="cobrar">
        <span>Cobrar este serviço?</span>
        <div className="troca" role="group" aria-label="Cobrar este serviço?">
          <button type="button" className={!naoCobrar ? "on" : ""} onClick={() => { setNaoCobrar(false); setErro(""); }}>Cobrar</button>
          <button type="button" className={naoCobrar ? "on" : ""} onClick={() => { setNaoCobrar(true); setErro(""); }}>Não cobrar</button>
        </div>
      </div>
      {naoCobrar ? (
        <div className="caixa-info">
          <b>O serviço fica sem cobrança.</b> As {fmtHoras(servico.horas)} continuam contando, mas o valor vira R$ 0,00 e sai de A receber. Use para o dono ou uso interno.
        </div>
      ) : (
        <CamposPagamento valor={servico.valor} pg={pg} setPg={(f) => { setPg(f); setErro(""); }} nomes={nomesConhecidos(dados)} permitirAberto={false} />
      )}
      <Erro texto={erro} />
    </Janela>
  );
}

function EscolherReceber() {
  const { dados, abrir, fechar } = usePainel();
  const { abertos } = calcularAtencao(dados.servicos);
  return (
    <Janela titulo="Receber de quem?" sub={`${abertos.length} serviços esperando pagamento`} onFechar={fechar}>
      <div className="opcoes">
        {abertos.map((s) => (
          <button key={s.id} className="op" onClick={() => abrir({ tipo: "receber", servico: s })}>
            <div><b>{s.cliente}</b><span>{fmtHoras(s.horas)} · {s.dataFim ? `terminou ${fmtDataCurta(s.dataFim)}` : "sem data"}</span></div>
            <b className="n" style={{ marginLeft: "auto" }}>{brl(s.valor)}</b>
          </button>
        ))}
      </div>
    </Janela>
  );
}

function DespesaModal({ despesa }) {
  const { dados, executar, fechar } = usePainel();
  const [f, setF] = useState({
    data: despesa?.data || hoje(), categoria: despesa?.categoria || "Diesel", descricao: despesa?.descricao || "",
    valor: despesa ? paraCampo(despesa.valor, 2) : "", conta: despesa?.conta || "dinheiro", responsavel: despesa?.responsavel || "",
  });
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const mudar = (c) => (v) => { setF((x) => ({ ...x, [c]: v })); setErro(""); };
  const cats = [...new Set([...CATEGORIAS, ...dados.despesas.map((d) => d.categoria)])];

  async function salvar() {
    const valor = lerNumero(f.valor);
    if (valor === null || isNaN(valor) || valor <= 0) return setErro("Informe o valor da despesa.");
    if (!f.data) return setErro("Informe a data.");
    if (!f.categoria.trim()) return setErro("Escolha a categoria.");
    const d = { ...f, valor: arred2(valor), conta: f.conta === "nenhuma" ? null : f.conta, responsavel: f.conta === "dinheiro" ? f.responsavel : "" };
    setSalvando(true);
    const ok = await executar((r) => (despesa ? r.atualizarDespesa(despesa.id, d) : r.criarDespesa(d)), despesa ? "Despesa salva." : `Despesa de ${brl(valor)} lançada.`);
    setSalvando(false);
    if (ok) fechar();
  }

  return (
    <Janela titulo={despesa ? "Editar despesa" : "Lançar despesa"} onFechar={fechar}
      rodape={<><button className="bt ln" onClick={fechar}>Cancelar</button><button className="bt y lg" onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : "✓ Salvar despesa"}</button></>}>
      <Campo rotulo="Valor"><CampoNumero valor={f.valor} onChange={mudar("valor")} placeholder="0,00" grande autoFocus /></Campo>
      <Campo rotulo="Categoria">
        <div className="chips">{cats.map((c) => <button type="button" key={c} className={`chip ${f.categoria === c ? "on" : ""}`} onClick={() => mudar("categoria")(c)}>{c}</button>)}</div>
      </Campo>
      <div className="g2">
        <Campo rotulo="Data"><input type="date" className="in" value={f.data} max={hoje()} onChange={(e) => mudar("data")(e.target.value)} /></Campo>
        <Campo rotulo="Descrição" opcional><input className="in" value={f.descricao} onChange={(e) => mudar("descricao")(e.target.value)} maxLength={200} /></Campo>
      </div>
      <Campo rotulo="Pago com">
        <div className="troca">
          <button type="button" className={f.conta === "dinheiro" ? "on" : ""} onClick={() => mudar("conta")("dinheiro")}>Dinheiro</button>
          <button type="button" className={f.conta === "pan" ? "on" : ""} onClick={() => mudar("conta")("pan")}>Banco Pan</button>
          <button type="button" className={!f.conta || f.conta === "nenhuma" ? "on" : ""} onClick={() => mudar("conta")("nenhuma")}>Não sei</button>
        </div>
      </Campo>
      {f.conta === "dinheiro" && (
        <Campo rotulo="Dinheiro de quem?" dica="Desconta do dinheiro que está com essa pessoa">
          <EscolhaNome valor={f.responsavel} onChange={mudar("responsavel")} sugestoes={nomesConhecidos(dados)} />
        </Campo>
      )}
      <Erro texto={erro} />
    </Janela>
  );
}

function DepositoModal() {
  const { dados, executar, fechar } = usePainel();
  const saldos = calcularSaldos(dados);
  const comQuem = saldos.comQuem.filter((p) => p.valor > 0);
  const [f, setF] = useState({ valor: "", data: hoje(), responsavel: comQuem[0]?.nome || "", obs: "" });
  const [erro, setErro] = useState("");
  const mudar = (c) => (v) => { setF((x) => ({ ...x, [c]: v })); setErro(""); };
  const disponivel = comQuem.find((p) => p.nome === f.responsavel)?.valor;

  async function salvar() {
    const valor = lerNumero(f.valor);
    if (valor === null || isNaN(valor) || valor <= 0) return setErro("Informe o valor depositado.");
    if (valor > saldos.dinheiro + 0.001) return setErro(`Só tem ${brl(saldos.dinheiro)} em dinheiro.`);
    const ok = await executar((r) => r.criarDeposito({ ...f, valor: arred2(valor), responsavel: f.responsavel === "Não informado" ? "" : f.responsavel }), `Depósito de ${brl(valor)} registrado.`);
    if (ok) fechar();
  }

  return (
    <Janela titulo="Depositar no Banco Pan" sub={`Dinheiro em espécie: ${brl(saldos.dinheiro)}`} onFechar={fechar}
      rodape={<><button className="bt ln" onClick={fechar}>Cancelar</button><button className="bt y lg" onClick={salvar}>✓ Registrar depósito</button></>}>
      <Campo rotulo="De quem é o dinheiro depositado?">
        <EscolhaNome valor={f.responsavel} onChange={mudar("responsavel")} sugestoes={comQuem.map((p) => p.nome)} />
      </Campo>
      <Campo rotulo="Valor" dica={disponivel ? <button type="button" className="link" onClick={() => mudar("valor")(paraCampo(disponivel, 2))}>Depositar tudo ({brl(disponivel)})</button> : undefined}>
        <CampoNumero valor={f.valor} onChange={mudar("valor")} placeholder="0,00" grande />
      </Campo>
      <div className="g2">
        <Campo rotulo="Data"><input type="date" className="in" value={f.data} max={hoje()} onChange={(e) => mudar("data")(e.target.value)} /></Campo>
        <Campo rotulo="Observação" opcional><input className="in" value={f.obs} onChange={(e) => mudar("obs")(e.target.value)} maxLength={300} /></Campo>
      </div>
      <Erro texto={erro} />
    </Janela>
  );
}

function ValorHoraModal() {
  const { dados, executar, fechar } = usePainel();
  const [v, setV] = useState(paraCampo(dados.valorHora, 2));
  const [erro, setErro] = useState("");
  async function salvar() {
    const n = lerNumero(v);
    if (n === null || isNaN(n) || n <= 0 || n > 100000) return setErro("Informe um valor válido.");
    const ok = await executar((r) => r.salvarValorHora(arred2(n)), `Valor da hora agora é ${brl(n)}.`);
    if (ok) fechar();
  }
  return (
    <Janela titulo="Valor da hora" sub="Vale para os próximos serviços. Os já lançados não mudam." onFechar={fechar}
      rodape={<><button className="bt ln" onClick={fechar}>Cancelar</button><button className="bt y lg" onClick={salvar}>✓ Salvar</button></>}>
      <Campo rotulo="R$ por hora de máquina"><CampoNumero valor={v} onChange={(x) => { setV(x); setErro(""); }} grande autoFocus /></Campo>
      <Erro texto={erro} />
    </Janela>
  );
}

/* Texto curto de onde veio o último número do horímetro. */
export function origemHorimetro(u, nomeDe) {
  if (!u) return "";
  if (u.fonte === "partida") return "horímetro de partida (sistema antigo)";
  const quem = u.criadoPor ? nomeDe(u.criadoPor) : "";
  const de = u.fonte === "leitura" ? "anotado" : "num serviço";
  return `em ${fmtData(u.data)} · ${de}${quem && quem !== "—" && quem !== "importado" ? ` por ${quem}` : ""}`;
}

/* Anotar o número do horímetro (relógio de horas da máquina). */
function HorimetroModal() {
  const { dados, executar, fechar, nomeDe } = usePainel();
  const ultimo = ultimoHorimetro(dados);
  const [f, setF] = useState({ valor: "", data: hoje(), obs: "" });
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const mudar = (k) => (v) => { setF((x) => ({ ...x, [k]: v })); setErro(""); setAviso(""); };
  const recentes = ativos(dados.leituras || []).slice(0, 5);

  async function salvar() {
    const valor = lerNumero(f.valor);
    if (valor === null || isNaN(valor) || valor < 0 || valor > 999999) return setErro("Digite o número que aparece no horímetro.");
    if (!f.data) return setErro("Informe a data da leitura.");
    if (f.data > hoje()) return setErro("A data não pode ser no futuro.");
    const v = Math.round(valor * 10) / 10;
    // Confirma números estranhos (o segundo toque em Salvar grava).
    if (!aviso && ultimo && (!ultimo.data || f.data >= ultimo.data)) {
      if (v < ultimo.valor) return setAviso(`É menor que o último (${fmtNum(ultimo.valor)}). O horímetro foi trocado ou zerado? Se estiver certo, toque em Salvar de novo.`);
      if (ultimo.data && v - ultimo.valor > 1000) return setAviso(`São ${fmtNum(v - ultimo.valor)} horas a mais que o último (${fmtNum(ultimo.valor)}). Confira o número. Se estiver certo, toque em Salvar de novo.`);
    }
    setSalvando(true);
    const ok = await executar((r) => r.criarLeitura({ valor: v, data: f.data, obs: f.obs.trim() }), `Horímetro ${fmtNum(v)} anotado em ${fmtData(f.data)}.`);
    setSalvando(false);
    if (ok) fechar();
  }

  async function excluir(l) {
    if (!window.confirm(`Excluir a leitura ${fmtNum(l.valor)} de ${fmtData(l.data)}?`)) return;
    await executar((r) => r.excluirLeitura(l.id), "Leitura excluída.");
  }

  return (
    <Janela titulo="Anotar horímetro" sub="Olhe o relógio de horas da máquina e digite o número que aparece." onFechar={fechar}
      rodape={<><button className="bt ln" onClick={fechar}>Cancelar</button><button className="bt y lg" onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : "✓ Salvar"}</button></>}>
      {ultimo && (
        <div className="dica" style={{ marginTop: -4 }}>
          Último: <b className="n">{fmtNum(ultimo.valor)}</b> · {origemHorimetro(ultimo, nomeDe)}
        </div>
      )}
      <div className="g2">
        <Campo rotulo="Número do horímetro" dica="Com a casa depois da vírgula, ex.: 395,4">
          <CampoNumero valor={f.valor} onChange={mudar("valor")} placeholder="0,0" grande autoFocus />
        </Campo>
        <Campo rotulo="Data da leitura"><input type="date" className="in" value={f.data} max={hoje()} onChange={(e) => mudar("data")(e.target.value)} /></Campo>
      </div>
      <Campo rotulo="Observação" opcional><input className="in" value={f.obs} onChange={(e) => mudar("obs")(e.target.value)} maxLength={200} placeholder="Ex.: Marcio devolveu a máquina" /></Campo>
      {aviso && <div className="caixa-aviso" role="alert">{aviso}</div>}
      <Erro texto={erro} />
      {recentes.length > 0 && (
        <div className="leituras">
          <div className="rotulo">Últimas leituras</div>
          {recentes.map((l) => (
            <div key={l.id} className="leitura">
              <b className="n">{fmtNum(l.valor)}</b>
              <span>{fmtData(l.data)} · {nomeDe(l.criadoPor)}{l.obs ? ` · ${l.obs}` : ""}</span>
              <button type="button" className="link" onClick={() => excluir(l)}>Excluir</button>
            </div>
          ))}
        </div>
      )}
    </Janela>
  );
}

export default function Modais({ modal }) {
  const { fechar } = usePainel();
  switch (modal.tipo) {
    case "servico": return <ServicoModal servico={modal.servico} passo={modal.passo} />;
    case "receber": return <ReceberModal servico={modal.servico} />;
    case "escolherReceber": return <EscolherReceber />;
    case "despesa": return <DespesaModal despesa={modal.despesa} />;
    case "deposito": return <DepositoModal />;
    case "valorHora": return <ValorHoraModal />;
    case "horimetro": return <HorimetroModal />;
    case "aviso":
      return (
        <Janela titulo="Tudo certo" onFechar={fechar} rodape={<button className="bt k" onClick={fechar}>Ok</button>}>
          <p style={{ margin: 0, display: "flex", gap: 10, alignItems: "center" }}><Icone nome="check" /> {modal.texto}</p>
        </Janela>
      );
    default: return null;
  }
}
