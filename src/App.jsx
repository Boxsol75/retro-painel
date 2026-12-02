import React, { useState } from "react";
import { C, globalCss } from "./styles/theme.js";
import { CONTAS } from "./data/contas.js";
import { apagar, chave, gravar, ler } from "./lib/armazenamento.js";
import Login from "./components/Login.jsx";
import PainelConta from "./components/PainelConta.jsx";

const CHAVE_SESSAO = chave("sessao");

export default function App() {
  const [contaId, setContaId] = useState(() => ler(CHAVE_SESSAO, null));
  const [versao, setVersao] = useState(0); // muda para recarregar o painel após restaurar a demo
  const conta = CONTAS.find((c) => c.id === contaId) || null;

  const entrar = (c) => {
    gravar(CHAVE_SESSAO, c.id);
    setContaId(c.id);
  };

  const sair = () => {
    apagar(CHAVE_SESSAO);
    setContaId(null);
  };

  /* Só a conta demo pode ser restaurada. A conta principal nunca é apagada por aqui. */
  const resetarDemo = () => {
    if (!conta?.demo) return;
    ["servicos", "despesas", "taxa"].forEach((p) => apagar(chave(conta.id, p)));
    setVersao((v) => v + 1);
  };

  return (
    <div style={{ background: C.paper, minHeight: "100%", color: C.ink, fontFamily: "Inter, system-ui, sans-serif" }}>
      <style>{globalCss}</style>
      {conta ? (
        <PainelConta key={`${conta.id}-${versao}`} conta={conta} onSair={sair} onResetarDemo={resetarDemo} />
      ) : (
        <Login onEntrar={entrar} />
      )}
    </div>
  );
}
