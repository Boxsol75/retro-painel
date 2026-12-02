import React, { useState } from "react";
import { C } from "../styles/theme.js";
import { TAXA_PADRAO } from "../data/constantes.js";
import { chave, useArmazenado } from "../lib/armazenamento.js";
import { useServicos } from "../hooks/useServicos.js";
import { useDespesas } from "../hooks/useDespesas.js";
import { useEstatisticas } from "../hooks/useEstatisticas.js";
import Cabecalho from "./Cabecalho.jsx";
import ResumoTopo from "./ResumoTopo.jsx";
import AbaServicos from "./AbaServicos.jsx";
import AbaDespesas from "./AbaDespesas.jsx";
import { Segmentos } from "./ui.jsx";

const ABAS = [
  { id: "servicos", label: "Serviços" },
  { id: "despesas", label: "Despesas" },
];

/* Faixa que avisa que a conta é demo, com opção de voltar aos dados iniciais. */
function AvisoDemo({ onResetar }) {
  const confirmar = () => {
    if (window.confirm("Voltar a conta demo aos dados de exemplo? O que foi lançado nela será apagado.")) onResetar();
  };
  return (
    <div style={{ background: "#FFF4DC", borderBottom: `1px solid ${C.amber}`, color: C.ink, fontSize: 13, padding: "9px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
      <span>
        <b>Conta demo</b> · dados fictícios, separados da conta principal. Pode testar à vontade.
      </span>
      <button onClick={confirmar} className="btn" style={{ border: `1px solid ${C.amberDeep}`, background: "transparent", color: C.amberDeep, fontWeight: 700, fontSize: 12, padding: "5px 12px", borderRadius: 7, cursor: "pointer" }}>
        Restaurar dados de exemplo
      </button>
    </div>
  );
}

/* Painel completo de uma conta logada. Os dados ficam salvos no navegador, por conta. */
export default function PainelConta({ conta, onSair, onResetarDemo }) {
  const [taxa, setTaxa] = useArmazenado(chave(conta.id, "taxa"), TAXA_PADRAO);
  const [aba, setAba] = useState("servicos");

  const servicos = useServicos(taxa, conta);
  const despesas = useDespesas(conta);
  const stats = useEstatisticas(servicos.servicos, despesas.despesas);

  return (
    <>
      <Cabecalho taxa={taxa} onTaxa={setTaxa} conta={conta} onSair={onSair} />
      {conta.demo && <AvisoDemo onResetar={onResetarDemo} />}

      <div style={{ maxWidth: 1140, margin: "0 auto", padding: "22px 20px 60px" }}>
        <ResumoTopo stats={stats} />

        <div style={{ marginTop: 24 }}>
          <Segmentos opcoes={ABAS} valor={aba} onChange={setAba} />
        </div>

        {aba === "servicos" && <AbaServicos ctrl={servicos} stats={stats} />}
        {aba === "despesas" && <AbaDespesas ctrl={despesas} stats={stats} />}

        <div style={{ fontSize: 11.5, color: C.muted, marginTop: 22, textAlign: "center" }}>
          Os dados ficam salvos neste navegador, neste aparelho. Limpar os dados do navegador apaga os lançamentos.
        </div>
      </div>
    </>
  );
}
