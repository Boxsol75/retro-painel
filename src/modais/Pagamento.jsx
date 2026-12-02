import React from "react";
import { Icone, Campo, CampoNumero, EscolhaNome } from "../components/ui.jsx";
import { arred2, brl, hoje, lerNumero, lerData, paraCampo } from "../lib/format.js";

/* Estado do pagamento usado no formulário. */
export function pagamentoInicial(s) {
  if (s && s.status === "pago") {
    const din = s.valorDinheiro || 0, pan = s.valorPan || 0;
    const tipo = din > 0 && pan > 0 ? "dividido" : din > 0 ? "dinheiro" : "pan";
    return { tipo, meio: s.meio === "cartao" ? "cartao" : "pix", dinheiro: paraCampo(din || null), pan: paraCampo(pan || null), pagoEm: s.pagoEm || hoje(), recebidoPor: s.recebidoPor || "" };
  }
  return { tipo: "aberto", meio: "pix", dinheiro: "", pan: "", pagoEm: hoje(), recebidoPor: s?.recebidoPor || "" };
}

/* Converte o formulário em campos do serviço. Retorna { campos } ou { erro }. */
export function aplicarPagamento(valor, pg) {
  if (pg.tipo === "aberto") {
    return { campos: { status: "a_receber", valorDinheiro: null, valorPan: null, meio: null, pagoEm: null, recebidoPor: pg.recebidoPor } };
  }
  const pagoEm = lerData(pg.pagoEm);
  if (!pagoEm || Number.isNaN(pagoEm)) return { erro: "Informe a data do pagamento." };
  if (pagoEm > hoje()) return { erro: "A data do pagamento não pode ser no futuro." };
  if (pg.tipo === "dinheiro") return { campos: { status: "pago", valorDinheiro: valor, valorPan: null, meio: "dinheiro", pagoEm, recebidoPor: pg.recebidoPor } };
  if (pg.tipo === "pan") return { campos: { status: "pago", valorDinheiro: null, valorPan: valor, meio: pg.meio, pagoEm, recebidoPor: pg.recebidoPor } };
  const din = lerNumero(pg.dinheiro) ?? 0;
  const pan = lerNumero(pg.pan) ?? 0;
  if (Number.isNaN(din) || Number.isNaN(pan) || din < 0 || pan < 0) return { erro: "Valores do pagamento dividido inválidos." };
  if (din === 0 || pan === 0) return { erro: "No pagamento dividido, informe quanto foi em dinheiro e quanto no Pan." };
  if (Math.abs(arred2(din + pan) - valor) > 0.001) return { erro: `Dinheiro + Pan tem que dar ${brl(valor)} (está dando ${brl(din + pan)}).` };
  return { campos: { status: "pago", valorDinheiro: arred2(din), valorPan: arred2(pan), meio: "misto", pagoEm, recebidoPor: pg.recebidoPor } };
}

export default function CamposPagamento({ valor, pg, setPg, nomes, permitirAberto = true }) {
  const mudar = (campo) => (v) => setPg((p) => ({ ...p, [campo]: v }));
  const opcao = (tipo, icone, titulo, sub, cor) => (
    <button type="button" className={`op ${pg.tipo === tipo ? "on" : ""}`} onClick={() => setPg((p) => ({ ...p, tipo }))} aria-pressed={pg.tipo === tipo}>
      <span className="ic" style={{ color: cor }}><Icone nome={icone} /></span>
      <div><b>{titulo}</b><span>{sub}</span></div>
      <span className="ck" />
    </button>
  );
  /* Preenche o outro lado do dividido automaticamente. */
  const mudarDividido = (lado) => (v) => {
    const n = lerNumero(v);
    const outro = lado === "dinheiro" ? "pan" : "dinheiro";
    setPg((p) => ({ ...p, [lado]: v, [outro]: n !== null && !Number.isNaN(n) && n <= valor ? paraCampo(arred2(valor - n)) : p[outro] }));
  };

  return (
    <>
      <div className="opcoes">
        {permitirAberto && opcao("aberto", "relogio", "Ainda não pagou", "fica em “a receber”", "var(--bad)")}
        {opcao("dinheiro", "dinheiro", "Dinheiro", "em espécie", "var(--ok)")}
        {opcao("pan", "banco", "Banco Pan", "Pix ou cartão")}
        {opcao("dividido", "contas", "Dividido", "parte em dinheiro, parte no Pan")}
      </div>

      {pg.tipo === "pan" && (
        <div className="troca" role="group" aria-label="Como entrou no Pan">
          <button type="button" className={pg.meio === "pix" ? "on" : ""} onClick={() => mudar("meio")("pix")}>Pix</button>
          <button type="button" className={pg.meio === "cartao" ? "on" : ""} onClick={() => mudar("meio")("cartao")}>Cartão</button>
        </div>
      )}
      {pg.tipo === "dividido" && (
        <div className="g2">
          <Campo rotulo="Em dinheiro"><CampoNumero valor={pg.dinheiro} onChange={mudarDividido("dinheiro")} placeholder="0,00" /></Campo>
          <Campo rotulo="No Banco Pan"><CampoNumero valor={pg.pan} onChange={mudarDividido("pan")} placeholder="0,00" /></Campo>
        </div>
      )}
      {pg.tipo !== "aberto" && (
        <>
          <Campo rotulo="Data do pagamento"><input type="date" className="in" value={pg.pagoEm} max={hoje()} onChange={(e) => mudar("pagoEm")(e.target.value)} /></Campo>
          <Campo rotulo={pg.tipo === "pan" ? "Quem recebeu" : "Com quem ficou o dinheiro?"} opcional={pg.tipo === "pan"}>
            <EscolhaNome valor={pg.recebidoPor} onChange={mudar("recebidoPor")} sugestoes={nomes} />
          </Campo>
        </>
      )}
    </>
  );
}
