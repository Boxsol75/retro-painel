import React, { useMemo, useRef, useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Icone, Vazio } from "../components/ui.jsx";
import { brl, fmtData, fmtHoras, fmtQuando } from "../lib/format.js";
import { lerArquivo, detectarColunas, converter, chavesExistentes, CAMPOS } from "../lib/importar.js";
import { baixarModelo } from "../lib/exportar.js";
import { textoPagamento } from "../dados/calculos.js";
import { NOME_STATUS } from "../components/ui.jsx";

/* Importar planilhas em 3 etapas: escolher arquivo, conferir colunas, revisar linhas. Nada é salvo antes de confirmar. */
export default function Importar() {
  const { dados, executar, nomeDe, ehAdmin, usuario } = usePainel();
  const [tipo, setTipo] = useState("servicos");
  const [arq, setArq] = useState(null); // { nome, tipo, linhas }
  const [mapa, setMapa] = useState({});
  const [cab, setCab] = useState(-1);
  const [marcados, setMarcados] = useState({});
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const inputRef = useRef(null);

  async function escolher(file) {
    if (!file) return;
    setErro(""); setLendo(true);
    try {
      const r = await lerArquivo(file);
      if (r.linhas.length === 0) throw new Error("O arquivo está vazio.");
      const det = detectarColunas(r.linhas, tipo);
      setArq({ nome: file.name, tipo: r.tipo, linhas: r.linhas });
      setCab(det.linhaCabecalho);
      setMapa(det.mapa);
      setMarcados({});
    } catch (e) {
      setErro(e.message || "Não consegui ler o arquivo.");
      setArq(null);
    } finally {
      setLendo(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const resultado = useMemo(() => {
    if (!arq) return [];
    return converter(arq.linhas, mapa, cab, tipo, { valorHora: dados.valorHora, existentes: chavesExistentes(dados.servicos) });
  }, [arq, mapa, cab, tipo, dados.valorHora, dados.servicos]);
  const incluir = (r) => (marcados[r.linha] ?? r.incluir) && r.erros.length === 0;
  const escolhidos = resultado.filter(incluir);
  const comErro = resultado.filter((r) => r.erros.length).length;
  const total = escolhidos.reduce((a, r) => a + (r.dados.valor || 0), 0);
  const colunas = Math.max(0, ...(arq?.linhas || []).slice(0, 30).map((l) => l.length));
  const faltaObrig = CAMPOS[tipo].filter((c) => c.obrig && !Object.values(mapa).includes(c.id));

  async function confirmar() {
    if (!escolhidos.length) return;
    if (!window.confirm(`Importar ${escolhidos.length} ${tipo === "servicos" ? "serviços" : "despesas"} (${brl(total)}) de “${arq.nome}”?\n\nSe algo sair errado, dá para desfazer a importação inteira depois.`)) return;
    setSalvando(true);
    const lote = await executar((r) => r.importar(tipo, arq.nome, escolhidos.map((x) => x.dados)), `${escolhidos.length} itens importados.`);
    setSalvando(false);
    if (lote) setArq(null);
  }

  function desfazer(l) {
    if (!window.confirm(`Desfazer a importação de “${l.arquivo}”?\n\nOs ${l.quantidade} itens dela serão excluídos (ficam guardados para o administrador).`)) return;
    executar((r) => r.desfazerImportacao(l.id), "Importação desfeita.");
  }

  return (
    <>
      <div className="topo">
        <div><h1>Importar</h1><p>Traga serviços ou despesas de uma planilha (CSV, Excel) ou PDF. Nada é salvo antes de você conferir.</p></div>
      </div>

      {!arq ? (
        <div className="grade" style={{ marginTop: 0 }}>
          <div className="card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <div className="rotulo">1. O que tem no arquivo?</div>
              <div className="troca">
                <button className={tipo === "servicos" ? "on" : ""} onClick={() => setTipo("servicos")}>Serviços</button>
                <button className={tipo === "despesas" ? "on" : ""} onClick={() => setTipo("despesas")}>Despesas</button>
              </div>
            </div>
            <div>
              <div className="rotulo">2. Escolha o arquivo</div>
              <label
                className="card"
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "34px 16px", borderStyle: "dashed", borderWidth: 2, cursor: "pointer", textAlign: "center" }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); escolher(e.dataTransfer.files[0]); }}
              >
                <Icone nome="arquivo" tam={34} />
                <b>{lendo ? "Lendo arquivo…" : "Toque para escolher ou arraste o arquivo aqui"}</b>
                <span className="mudo" style={{ fontSize: 13 }}>CSV, Excel (.xlsx) ou PDF com tabela · até 10 MB</span>
                <input ref={inputRef} type="file" accept=".csv,.txt,.xlsx,.pdf,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr" onChange={(e) => escolher(e.target.files[0])} disabled={lendo} />
              </label>
              {erro && <div className="caixa-erro" style={{ marginTop: 10 }}>{erro}</div>}
            </div>
            <div className="caixa-info" style={{ fontSize: 13.5 }}>
              <b>Dica:</b> baixe o modelo, preencha no Excel e importe. As colunas são reconhecidas pelo nome
              (Cliente, Data, Horímetro, Horas, Valor, Situação, Forma de pagamento…). PDF só funciona se tiver texto (não foto).
              <div style={{ marginTop: 8 }}><button className="bt sm k" onClick={() => baixarModelo(tipo)}><Icone nome="baixar" tam={15} />Baixar modelo de {tipo === "servicos" ? "serviços" : "despesas"}</button></div>
            </div>
          </div>

          <div className="card">
            <div className="cab"><h3>Importações feitas</h3></div>
            {dados.importacoes.length === 0 ? <Vazio>Nenhuma ainda.</Vazio> : (
              <div className="feed">
                {dados.importacoes.map((l) => (
                  <div key={l.id} className="fi" style={{ alignItems: "center" }}>
                    <Icone nome="arquivo" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ wordBreak: "break-all" }}>{l.arquivo}</b>
                      <div className="tm">{l.quantidade} {l.tipo === "servicos" ? "serviços" : "despesas"} · {nomeDe(l.criadoPor)} · {fmtQuando(l.criadoEm)}</div>
                      {l.desfeitoEm && <div className="tm bad-t">Desfeita {fmtQuando(l.desfeitoEm)}</div>}
                    </div>
                    {!l.desfeitoEm && (ehAdmin || l.criadoPor === usuario.id) && <button className="bt sm g" onClick={() => desfazer(l)}>Desfazer</button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="card" style={{ padding: 18, marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <div><b>{arq.nome}</b> <span className="mudo">· {arq.tipo} · {arq.linhas.length} linhas lidas</span></div>
              <button className="bt sm g" onClick={() => setArq(null)}>Trocar arquivo</button>
            </div>
            <div className="rotulo" style={{ marginTop: 16 }}>Conferir colunas {cab < 0 && <span className="bad-t">· não achei o cabeçalho, ligue as colunas abaixo</span>}</div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 10, fontSize: 13.5 }}>
              Cabeçalho na linha
              <select className="in" style={{ width: 120, minHeight: 38, padding: "6px 10px", fontSize: 14 }} value={cab} onChange={(e) => setCab(Number(e.target.value))}>
                <option value={-1}>Sem cabeçalho</option>
                {arq.linhas.slice(0, 15).map((_, i) => <option key={i} value={i}>Linha {i + 1}</option>)}
              </select>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10 }}>
              {Array.from({ length: colunas }, (_, col) => (
                <label key={col} style={{ fontSize: 12.5, display: "flex", flexDirection: "column", gap: 4 }}>
                  <span className="mudo" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    Coluna {col + 1}{cab >= 0 && arq.linhas[cab][col] ? ` · “${String(arq.linhas[cab][col])}”` : ""}
                  </span>
                  <select className="in" style={{ minHeight: 38, padding: "6px 10px", fontSize: 14 }} value={mapa[col] || ""} onChange={(e) => setMapa((m) => {
                    const novo = { ...m };
                    Object.keys(novo).forEach((k) => novo[k] === e.target.value && delete novo[k]);
                    if (e.target.value) novo[col] = e.target.value; else delete novo[col];
                    return novo;
                  })}>
                    <option value="">— ignorar —</option>
                    {CAMPOS[tipo].map((c) => <option key={c.id} value={c.id}>{c.nome}{c.obrig ? " *" : ""}</option>)}
                  </select>
                </label>
              ))}
            </div>
            {faltaObrig.length > 0 && <div className="caixa-erro" style={{ marginTop: 12 }}>Falta ligar: {faltaObrig.map((c) => c.nome).join(", ")}.</div>}
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div className="cab">
              <h3>Revisar {resultado.length} linhas</h3>
              <span style={{ fontSize: 13 }}>
                <b className="ok-t">{escolhidos.length} para importar</b>
                {comErro > 0 && <> · <b className="bad-t">{comErro} com problema</b> (não entram)</>}
              </span>
            </div>
            {resultado.length === 0 ? <Vazio>Nenhuma linha com dados abaixo do cabeçalho.</Vazio> : resultado.map((r) => {
              const d = r.dados;
              const ok = r.erros.length === 0;
              return (
                <label key={r.linha} className="linha" style={{ gridTemplateColumns: "30px 1fr auto", cursor: ok ? "pointer" : "default", background: ok ? undefined : "#FFF8F8" }}>
                  <input type="checkbox" disabled={!ok} checked={incluir(r)} onChange={(e) => setMarcados((m) => ({ ...m, [r.linha]: e.target.checked }))} style={{ width: 20, height: 20 }} />
                  <div className="c">
                    {tipo === "servicos" ? (
                      <>
                        <b>{d.cliente || "—"} <span className="mudo" style={{ fontWeight: 500, fontSize: 12.5, display: "inline" }}>· linha {r.linha}</span></b>
                        <span>
                          {[fmtData(d.dataInicio), d.horas !== null && d.horas !== undefined && !isNaN(d.horas) ? fmtHoras(d.horas) : null, NOME_STATUS[d.status], d.status === "pago" ? textoPagamento(d) : null, d.recebidoPor && `com ${d.recebidoPor}`].filter(Boolean).join(" · ")}
                        </span>
                      </>
                    ) : (
                      <>
                        <b>{d.categoria} <span className="mudo" style={{ fontWeight: 500, fontSize: 12.5, display: "inline" }}>· linha {r.linha}</span></b>
                        <span>{[fmtData(d.data), d.descricao, d.conta === "pan" ? "Banco Pan" : d.conta === "dinheiro" ? "Dinheiro" : null].filter(Boolean).join(" · ")}</span>
                      </>
                    )}
                    {r.erros.map((e) => <span key={e} className="bad-t" style={{ fontWeight: 600 }}>✕ {e}</span>)}
                    {r.avisos.map((a) => <span key={a} style={{ color: "var(--y-ink)" }}>! {a}</span>)}
                  </div>
                  <div className="v n">{d.valor !== null && d.valor !== undefined && !isNaN(d.valor) ? brl(d.valor) : "—"}</div>
                </label>
              );
            })}
          </div>

          <div className="card" style={{ position: "sticky", bottom: 12, marginTop: 14, padding: "12px 16px", display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", boxShadow: "0 10px 30px rgba(0,0,0,.12)" }}>
            <span><b>{escolhidos.length}</b> {tipo === "servicos" ? "serviços" : "despesas"} · <b className="n">{brl(total)}</b></span>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="bt ln" onClick={() => setArq(null)}>Cancelar</button>
              <button className="bt y lg" disabled={!escolhidos.length || salvando || faltaObrig.length > 0} onClick={confirmar}>{salvando ? "Importando…" : `✓ Importar ${escolhidos.length}`}</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
