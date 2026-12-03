import React, { useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Icone, Avatar } from "../components/ui.jsx";
import { brl, fmtHoras, fmtNum, fmtQuando, diasDesde, textoDias, primeiroNome, mesAtual, nomeMes, fmtDataCurta, fmtData } from "../lib/format.js";
import { calcularResumo, calcularSaldos, calcularAtencao, mesesComDados, descreverEvento, ultimoHorimetro } from "../dados/calculos.js";

export function SeletorPeriodo() {
  const { dados, periodo, setPeriodo } = usePainel();
  const meses = mesesComDados(dados, mesAtual());
  return (
    <label className="pill">
      <Icone nome="relogio" tam={18} />
      <div>
        <small>Período</small>
        <select value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
          {meses.map((m) => <option key={m} value={m}>{nomeMes(m)}</option>)}
          <option value="tudo">Todo o período</option>
        </select>
      </div>
    </label>
  );
}

/* Baixa o relatório do período escolhido em PDF. */
export function BotaoRelatorio({ classe = "pill", texto }) {
  const { dados, periodo, usuario, avisar } = usePainel();
  const [gerando, setGerando] = useState(false);
  async function baixar() {
    setGerando(true);
    try {
      const { gerarRelatorio } = await import("../lib/relatorio.js");
      const nome = await gerarRelatorio({ dados, periodo, usuario });
      avisar(`Relatório baixado: ${nome}`);
    } catch (e) {
      console.error(e);
      avisar("Não foi possível gerar o relatório. Tente de novo.", "erro");
    } finally {
      setGerando(false);
    }
  }
  if (texto) return <button className={classe} onClick={baixar} disabled={gerando}><Icone nome="arquivo" tam={17} />{gerando ? "Gerando…" : texto}</button>;
  return (
    <button className={classe} onClick={baixar} disabled={gerando} style={{ textAlign: "left" }}>
      <Icone nome="arquivo" tam={18} />
      <div><small>Relatório</small><b style={{ fontSize: 15 }}>{gerando ? "Gerando…" : "Baixar PDF"}</b></div>
    </button>
  );
}

export function ValorHora() {
  const { dados, abrir } = usePainel();
  return (
    <button className="pill" onClick={() => abrir({ tipo: "valorHora" })} style={{ textAlign: "left" }}>
      <div><small>Valor da hora</small><b className="n">{brl(dados.valorHora)}</b></div>
      <span className="link">Alterar</span>
    </button>
  );
}

export function EventoLinha({ e }) {
  const [acao, alvo, extra] = descreverEvento(e);
  return (
    <div className="fi">
      <Avatar nome={e.usuarioNome} tam="sm" />
      <div>
        <b>{e.usuarioNome === "Sistema" ? "Importação" : e.usuarioNome}</b> {acao} <b>{alvo}</b>{extra ? ` · ${extra}` : ""}
        <div className="tm">{fmtQuando(e.quando)}</div>
      </div>
    </div>
  );
}

export function CartoesContas({ compacto }) {
  const { dados, abrir } = usePainel();
  const s = calcularSaldos(dados);
  return (
    <>
      <div className="conta din">
        <div className="t"><Icone nome="dinheiro" tam={18} />Dinheiro em espécie</div>
        <div className="v n">{brl(s.dinheiro)}</div>
        {s.comQuem.length > 0 ? (
          <>
            <div className="s">Está com:</div>
            <div className="quem">{s.comQuem.map((p) => <span key={p.nome}>{p.nome} · {brl(p.valor)}</span>)}</div>
          </>
        ) : <div className="s">Nenhum dinheiro em mãos</div>}
        {!compacto && s.dinheiro > 0 && (
          <button className="link" style={{ marginTop: 10 }} onClick={() => abrir({ tipo: "deposito" })}>Depositar no Pan →</button>
        )}
      </div>
      <div className="conta pan">
        <div className="t"><Icone nome="banco" tam={18} />Banco Pan</div>
        <div className="v n">{brl(s.pan)}</div>
        <div className="s">Pix e cartão · só controle, sem ligação com o banco</div>
      </div>
    </>
  );
}

export default function Inicio() {
  const { dados, usuario, periodo, abrir, irPara } = usePainel();
  const r = calcularResumo(dados, periodo);
  const hor = ultimoHorimetro(dados);
  const { rodando, abertos } = calcularAtencao(dados.servicos);
  const textoPeriodo = periodo === "tudo" ? "desde o começo" : `em ${nomeMes(periodo)}`;
  const hora = new Date().getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";

  const receber = () => {
    if (abertos.length === 0) abrir({ tipo: "aviso", texto: "Não há nenhum serviço esperando pagamento." });
    else if (abertos.length === 1) abrir({ tipo: "receber", servico: abertos[0] });
    else abrir({ tipo: "escolherReceber" });
  };

  return (
    <>
      <div className="topo">
        <div><h1>{saudacao}, {primeiroNome(usuario.nome)}</h1><p>Resumo {textoPeriodo}</p></div>
        <div className="cresce" />
        <SeletorPeriodo />
        <BotaoRelatorio />
        <ValorHora />
      </div>

      <div className="acoes">
        <button className="ac pri" onClick={() => abrir({ tipo: "servico" })}>
          <div className="ic"><Icone nome="play" tam={22} /></div>
          <div><b>Iniciar serviço</b><span>Cliente e horímetro inicial</span></div>
        </button>
        <button className="ac sec" onClick={receber}>
          <div className="ic ok-t"><Icone nome="check" tam={22} /></div>
          <div><b>Receber</b><span>{abertos.length ? `${abertos.length} esperando pagamento` : "Dar baixa num serviço"}</span></div>
        </button>
        <button className="ac sec" onClick={() => abrir({ tipo: "despesa" })}>
          <div className="ic bad-t"><Icone nome="menos" tam={22} /></div>
          <div><b>Lançar despesa</b><span>Diesel, peças, operador…</span></div>
        </button>
        <button className="ac sec" onClick={() => abrir({ tipo: "horimetro" })}>
          <div className="ic"><Icone nome="horimetro" tam={22} /></div>
          <div>
            <b>Horímetro</b>
            <span>{hor ? <><b className="n" style={{ display: "inline", fontSize: 13.5, color: "var(--ink)" }}>{fmtNum(hor.valor)}</b>{hor.data ? ` em ${fmtData(hor.data)}` : ""} · anotar novo</> : "Anotar o número da máquina"}</span>
          </div>
        </button>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="l"><i style={{ background: "var(--ok)" }} />Recebido</div><div className="v n">{brl(r.recebido)}</div><div className="s">{r.qtdPagos} {r.qtdPagos === 1 ? "serviço pago" : "serviços pagos"}</div></div>
        <div className="card kpi"><div className="l"><i style={{ background: "var(--bad)" }} />A receber</div><div className="v n">{brl(r.aReceber)}</div><div className="s">{r.qtdAbertos} em aberto (total)</div></div>
        <div className="card kpi"><div className="l"><i style={{ background: "var(--muted)" }} />Despesas</div><div className="v n">{brl(r.despTotal)}</div><div className="s">{r.qtdDesp} {r.qtdDesp === 1 ? "lançamento" : "lançamentos"}</div></div>
        <div className="card kpi escuro"><div className="l"><i style={{ background: "var(--y)" }} />Lucro</div><div className="v n">{brl(r.lucro)}</div><div className="s">{fmtHoras(r.horas)} de máquina</div></div>
      </div>

      <div className="grade">
        <div className="coluna">
          <div className="card">
            <div className="cab"><h3>Precisa de atenção</h3><span className="mudo" style={{ fontSize: 13 }}>{rodando.length + abertos.length} {rodando.length + abertos.length === 1 ? "item" : "itens"}</span></div>
            {rodando.length + abertos.length === 0 ? (
              <div className="vazio">Tudo em dia. Nenhum serviço rodando ou esperando pagamento.</div>
            ) : (
              <div className="att">
                {rodando.map((s) => (
                  <div key={s.id} className="ai rodando">
                    <div className="dot" style={{ background: "#fff", color: "var(--blue)" }}><Icone nome="horimetro" /></div>
                    <div className="tx"><b>{s.cliente}</b><span>Em andamento desde {fmtDataCurta(s.dataInicio)} · horímetro {fmtNum(s.horimetroInicial)}</span></div>
                    <button className="bt k" onClick={() => abrir({ tipo: "servico", servico: s, passo: 2 })}>Finalizar</button>
                  </div>
                ))}
                {abertos.slice(0, 8).map((s) => {
                  const d = diasDesde(s.dataFim);
                  return (
                    <div key={s.id} className="ai">
                      <div className="dot" style={{ background: "var(--bad-soft)", color: "var(--bad)" }}><Icone nome="relogio" /></div>
                      <div className="tx">
                        <b>{s.cliente}</b>
                        <span>{fmtHoras(s.horas)} · {s.dataFim ? `terminou ${fmtDataCurta(s.dataFim)}` : "sem data"}{d !== null && d >= 3 && <b style={{ display: "inline", fontSize: 12.5, color: "var(--bad)" }}> · {textoDias(d)}</b>}</span>
                      </div>
                      <span className="val n">{brl(s.valor)}</span>
                      <button className="bt y" onClick={() => abrir({ tipo: "receber", servico: s })}>Receber</button>
                    </div>
                  );
                })}
                {abertos.length > 8 && <button className="link" style={{ padding: "10px" }} onClick={() => irPara("servicos")}>Ver os {abertos.length} em aberto →</button>}
              </div>
            )}
          </div>
        </div>

        <div className="coluna">
          <CartoesContas />
          <div className="card">
            <div className="cab"><h3>Quem fez o quê</h3><button className="link" onClick={() => irPara("historico")}>Ver tudo</button></div>
            {dados.historico.length === 0 ? <div className="vazio">Nada registrado ainda.</div> : (
              <div className="feed">{dados.historico.slice(0, 6).map((e) => <EventoLinha key={e.id} e={e} />)}</div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
