import React, { useState } from "react";
import { C, globalCss } from "./styles/theme.js";
import { TAXA_PADRAO } from "./data/constantes.js";
import { useServicos } from "./hooks/useServicos.js";
import { useDespesas } from "./hooks/useDespesas.js";
import { useEstatisticas } from "./hooks/useEstatisticas.js";
import Cabecalho from "./components/Cabecalho.jsx";
import ResumoTopo from "./components/ResumoTopo.jsx";
import AbaServicos from "./components/AbaServicos.jsx";
import AbaDespesas from "./components/AbaDespesas.jsx";
import { Segmentos } from "./components/ui.jsx";

const ABAS = [
  { id: "servicos", label: "Serviços" },
  { id: "despesas", label: "Despesas" },
];

export default function App() {
  const [taxa, setTaxa] = useState(TAXA_PADRAO);
  const [aba, setAba] = useState("servicos");

  const servicos = useServicos(taxa);
  const despesas = useDespesas();
  const stats = useEstatisticas(servicos.servicos, despesas.despesas);

  return (
    <div style={{ background: C.paper, minHeight: "100%", color: C.ink, fontFamily: "Inter, system-ui, sans-serif" }}>
      <style>{globalCss}</style>

      <Cabecalho taxa={taxa} onTaxa={setTaxa} />

      <div style={{ maxWidth: 1140, margin: "0 auto", padding: "22px 20px 60px" }}>
        <ResumoTopo stats={stats} />

        <div style={{ marginTop: 24 }}>
          <Segmentos opcoes={ABAS} valor={aba} onChange={setAba} />
        </div>

        {aba === "servicos" && <AbaServicos ctrl={servicos} stats={stats} />}
        {aba === "despesas" && <AbaDespesas ctrl={despesas} stats={stats} />}

        <div style={{ fontSize: 11.5, color: C.muted, marginTop: 22, textAlign: "center" }}>
          Protótipo · serviços vêm da sua planilha; despesas são exemplos ilustrativos · nada é salvo ao recarregar
          (isso viria do banco na versão real).
        </div>
      </div>
    </div>
  );
}
