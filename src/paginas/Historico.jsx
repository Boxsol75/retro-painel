import React, { useState } from "react";
import { usePainel } from "../components/Painel.jsx";
import { Icone, Vazio } from "../components/ui.jsx";
import { EventoLinha } from "./Inicio.jsx";
import { exportarHistorico } from "../lib/exportar.js";
import { descreverEvento } from "../dados/calculos.js";

export default function Historico() {
  const { dados, avisar } = usePainel();
  const [quem, setQuem] = useState("todas");
  const [limite, setLimite] = useState(60);
  const pessoas = [...new Set(dados.historico.map((e) => e.usuarioNome))];
  const lista = quem === "todas" ? dados.historico : dados.historico.filter((e) => e.usuarioNome === quem);

  return (
    <>
      <div className="topo">
        <div><h1>Histórico</h1><p>Tudo que foi feito, por quem e quando. Ninguém consegue apagar ou mudar este registro.</p></div>
        <div className="cresce" />
        <button className="bt ln" onClick={() => avisar(`${exportarHistorico(lista, descreverEvento)} registros exportados.`)}><Icone nome="baixar" tam={18} />Exportar</button>
      </div>
      <div className="chips" style={{ marginBottom: 14 }}>
        <button className={`chip ${quem === "todas" ? "on" : ""}`} onClick={() => setQuem("todas")}>Todas</button>
        {pessoas.map((p) => (
          <button key={p} className={`chip ${quem === p ? "on" : ""}`} onClick={() => setQuem(p)}>{p === "Sistema" ? "Importação" : p}</button>
        ))}
      </div>
      <div className="card">
        {lista.length === 0 ? <Vazio>Nada registrado ainda.</Vazio> : (
          <div className="feed" style={{ paddingTop: 6 }}>
            {lista.slice(0, limite).map((e) => <EventoLinha key={e.id} e={e} />)}
          </div>
        )}
        {lista.length > limite && <div style={{ padding: "0 18px 16px" }}><button className="bt g full" onClick={() => setLimite((l) => l + 100)}>Mostrar mais</button></div>}
      </div>
      <p className="mudo" style={{ fontSize: 12.5, marginTop: 10 }}>Mostrando os {Math.min(400, dados.historico.length)} registros mais recentes.</p>
    </>
  );
}
