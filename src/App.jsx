import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase.js";
import { temPin, apagarPin } from "./lib/pin.js";
import { criarRepoSupabase } from "./dados/repoSupabase.js";
import { criarRepoDemo } from "./dados/demo.js";
import Entrada from "./components/Entrada.jsx";
import Painel from "./components/Painel.jsx";
import { CriarPin, CriarSenha, Desbloquear } from "./components/Pin.jsx";

function Tela({ children }) {
  return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>{children}</div>;
}

export default function App() {
  const [demo, setDemo] = useState(false);
  const [versaoDemo, setVersaoDemo] = useState(0);
  const [sessao, setSessao] = useState(undefined); // undefined = ainda verificando
  const [perfil, setPerfil] = useState(undefined);
  const [travado, setTravado] = useState(true);
  const [, forcar] = useState(0);

  const repoReal = useMemo(() => (supabase ? criarRepoSupabase(supabase) : null), []);
  const repoDemo = useMemo(() => (demo ? criarRepoDemo() : null), [demo, versaoDemo]);

  useEffect(() => {
    if (!supabase) { setSessao(null); return; }
    supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const uid = sessao?.user?.id;
  const carregarPerfil = useCallback(() => {
    if (!uid) { setPerfil(undefined); return; }
    setPerfil(undefined);
    supabase.from("perfis").select("id,nome,papel,ativo,trocar_senha").eq("id", uid).maybeSingle().then(({ data, error }) => {
      setPerfil(error ? { erro: /fetch|network/i.test(error.message) ? "Sem conexão com a internet." : error.message } : data || { semAcesso: true });
    });
  }, [uid]);
  useEffect(carregarPerfil, [carregarPerfil]);

  const sair = useCallback(async () => {
    if (uid) apagarPin(uid);
    setTravado(true);
    await supabase?.auth.signOut();
  }, [uid]);
  const bloquear = useCallback(() => setTravado(true), []);

  /* ---------- Demonstração ---------- */
  if (demo) {
    return (
      <Painel
        key={versaoDemo}
        repo={repoDemo}
        usuario={repoDemo.usuario}
        demo
        onSair={() => setDemo(false)}
        onResetarDemo={() => { if (window.confirm("Voltar a demonstração ao começo?")) { repoDemo.resetar(); setVersaoDemo((v) => v + 1); } }}
      />
    );
  }

  if (sessao === undefined) return <Tela><span className="mudo">Carregando…</span></Tela>;
  if (!sessao) return <Entrada onEntrou={() => setTravado(false)} onDemo={() => setDemo(true)} />;
  if (perfil === undefined) return <Tela><span className="mudo">Carregando…</span></Tela>;
  if (perfil.erro) {
    return (
      <Tela>
        <div className="ent-box" style={{ alignItems: "center" }}>
          <div className="caixa-erro">{perfil.erro}</div>
          <div style={{ display: "flex", gap: 8 }}><button className="bt k" onClick={carregarPerfil}>Tentar de novo</button><button className="bt g" onClick={sair}>Sair</button></div>
        </div>
      </Tela>
    );
  }
  if (perfil.semAcesso || !perfil.ativo) {
    return (
      <Tela>
        <div className="ent-box" style={{ alignItems: "center" }}>
          <h3>Acesso não liberado</h3>
          <p className="mudo" style={{ margin: 0 }}>Seu usuário existe, mas ainda não tem permissão para ver o painel. Fale com o administrador.</p>
          <button className="bt k" onClick={sair}>Sair</button>
        </div>
      </Tela>
    );
  }
  if (perfil.trocar_senha) return <CriarSenha perfil={perfil} supabase={supabase} onPronto={() => setPerfil({ ...perfil, trocar_senha: false })} onSair={sair} />;
  if (!temPin(perfil.id)) return <CriarPin perfil={perfil} onPronto={() => { setTravado(false); forcar((n) => n + 1); }} onSair={sair} />;
  if (travado) return <Desbloquear perfil={perfil} onOk={() => setTravado(false)} onEsgotou={sair} onSair={sair} />;

  return <Painel repo={repoReal} usuario={perfil} onSair={sair} onBloquear={bloquear} />;
}
