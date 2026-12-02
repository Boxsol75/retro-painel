import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Icone, Avatar, Janela } from "./ui.jsx";
import { mesAtual, primeiroNome } from "../lib/format.js";
import { ativos } from "../dados/calculos.js";
import { MINUTOS_BLOQUEIO } from "../config.js";
import Inicio from "../paginas/Inicio.jsx";
import Servicos from "../paginas/Servicos.jsx";
import Contas from "../paginas/Contas.jsx";
import Despesas from "../paginas/Despesas.jsx";
import Clientes from "../paginas/Clientes.jsx";
import Historico from "../paginas/Historico.jsx";
import Importar from "../paginas/Importar.jsx";
import Admin from "../paginas/Admin.jsx";
import Modais from "../modais/Modais.jsx";

const Ctx = createContext(null);
export const usePainel = () => useContext(Ctx);

const PAGINAS = {
  inicio: { nome: "Início", icone: "inicio", C: Inicio },
  servicos: { nome: "Serviços", icone: "servicos", C: Servicos },
  contas: { nome: "Contas", icone: "contas", C: Contas },
  despesas: { nome: "Despesas", icone: "despesas", C: Despesas },
  clientes: { nome: "Clientes", icone: "clientes", C: Clientes },
  historico: { nome: "Histórico", icone: "historico", C: Historico },
  importar: { nome: "Importar", icone: "importar", C: Importar },
  admin: { nome: "Administração", icone: "admin", C: Admin, soAdmin: true },
};
const NA_BARRA = ["inicio", "servicos", "contas", "despesas"];

function useOnline() {
  const [on, setOn] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false);
    window.addEventListener("online", a);
    window.addEventListener("offline", b);
    return () => { window.removeEventListener("online", a); window.removeEventListener("offline", b); };
  }, []);
  return on;
}

/* Trava a tela depois de um tempo sem uso (ou ao voltar para o app depois desse tempo). */
function useBloqueioAutomatico(onBloquear) {
  useEffect(() => {
    if (!onBloquear) return;
    let ultimo = Date.now();
    const limite = MINUTOS_BLOQUEIO * 60000;
    const mexeu = () => { ultimo = Date.now(); };
    const eventos = ["pointerdown", "keydown", "scroll", "touchstart"];
    eventos.forEach((e) => window.addEventListener(e, mexeu, { passive: true }));
    const checar = () => { if (Date.now() - ultimo > limite) onBloquear(); };
    const t = setInterval(checar, 30000);
    const vis = () => (document.visibilityState === "visible" ? checar() : null);
    document.addEventListener("visibilitychange", vis);
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, mexeu));
      clearInterval(t);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [onBloquear]);
}

export default function Painel({ repo, usuario, onSair, onBloquear, demo, onResetarDemo }) {
  const [dados, setDados] = useState(null);
  const [erroCarga, setErroCarga] = useState(null);
  const [pagina, setPagina] = useState("inicio");
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [periodo, setPeriodo] = useState(mesAtual());
  const online = useOnline();
  const ehAdmin = usuario.papel === "admin";
  useBloqueioAutomatico(onBloquear);

  const recarregar = useCallback(async () => {
    try {
      setDados(await repo.carregar());
      setErroCarga(null);
    } catch (e) {
      setErroCarga(e.message || "Não foi possível carregar os dados.");
    }
  }, [repo]);

  useEffect(() => {
    recarregar();
    let t;
    const off = repo.assinar(() => { clearTimeout(t); t = setTimeout(recarregar, 250); });
    const vis = () => document.visibilityState === "visible" && recarregar();
    window.addEventListener("online", recarregar);
    document.addEventListener("visibilitychange", vis);
    return () => {
      clearTimeout(t);
      off();
      window.removeEventListener("online", recarregar);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [repo, recarregar]);

  const avisar = useCallback((texto, tipo = "ok") => setToast({ texto, tipo, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.tipo === "erro" ? 6500 : 3200);
    return () => clearTimeout(t);
  }, [toast]);

  /* Toda gravação passa por aqui: checa conexão, mostra aviso e recarrega. */
  const executar = useCallback(async (fn, msgOk) => {
    if (repo.tipo === "supabase" && !navigator.onLine) {
      avisar("Sem conexão com a internet. Nada foi salvo.", "erro");
      return false;
    }
    try {
      const r = await fn(repo);
      if (msgOk) avisar(msgOk);
      await recarregar();
      return r ?? true;
    } catch (e) {
      avisar(e.message || "Não foi possível salvar.", "erro");
      return false;
    }
  }, [repo, recarregar, avisar]);

  const nomes = useMemo(() => new Map((dados?.perfis || []).map((p) => [p.id, p.nome])), [dados]);
  const pendentes = useMemo(() => (dados ? ativos(dados.servicos).filter((s) => s.status !== "pago").length : 0), [dados]);

  const ctx = {
    dados, usuario, ehAdmin, demo, online, periodo, setPeriodo, executar, avisar, recarregar, repo,
    abrir: setModal, fechar: () => setModal(null), irPara: (p) => { setPagina(p); setModal(null); window.scrollTo(0, 0); },
    nomeDe: (id) => (id ? nomes.get(id) || "—" : "importado"),
  };

  const visiveis = Object.entries(PAGINAS).filter(([, p]) => !p.soAdmin || ehAdmin);
  const Atual = (PAGINAS[pagina] && (!PAGINAS[pagina].soAdmin || ehAdmin) ? PAGINAS[pagina] : PAGINAS.inicio).C;

  return (
    <Ctx.Provider value={ctx}>
      {!online && repo.tipo === "supabase" && <div className="faixa-aviso">Sem conexão com a internet · nada pode ser salvo até voltar</div>}
      {demo && (
        <div className="faixa-demo">
          <span><b>Demonstração</b><span className="so-pc"> · dados fictícios, só neste navegador, sem acesso aos dados reais.</span></span>
          <button className="bt sm g" onClick={onResetarDemo}>Recomeçar</button>
          <button className="bt sm k" onClick={onSair}>Sair</button>
        </div>
      )}
      <div className="app">
        <aside className="lateral">
          <div className="marca"><div className="logo"><Icone nome="maquina" tam={24} /></div><div><small>Painel</small><b>Retroescavadeira</b></div></div>
          {visiveis.map(([id, p]) => (
            <React.Fragment key={id}>
              {id === "importar" && <div className="nav-sep" />}
              <button className={`nav ${pagina === id ? "on" : ""}`} onClick={() => ctx.irPara(id)}>
                <Icone nome={p.icone} />{p.nome}
                {id === "servicos" && pendentes > 0 && <span className="ct">{pendentes}</span>}
              </button>
            </React.Fragment>
          ))}
          <div className="eu">
            <Avatar nome={usuario.nome} />
            <div>
              <b>{usuario.nome}</b>
              <div style={{ display: "flex", gap: 10 }}>
                {onBloquear && <button onClick={onBloquear}>Travar</button>}
                <button onClick={onSair}>Sair</button>
              </div>
            </div>
          </div>
        </aside>

        <main className="principal">
          {erroCarga && (
            <div className="caixa-erro" style={{ marginBottom: 14, display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
              {erroCarga}
              <button className="bt sm k" onClick={recarregar}>Tentar de novo</button>
            </div>
          )}
          {!dados ? (
            !erroCarga && <div className="vazio" style={{ paddingTop: 80 }}>Carregando…</div>
          ) : (
            <Atual />
          )}
        </main>
      </div>

      <nav className="barra">
        {NA_BARRA.map((id) => (
          <button key={id} className={pagina === id ? "on" : ""} onClick={() => ctx.irPara(id)}>
            <Icone nome={PAGINAS[id].icone} tam={22} />{PAGINAS[id].nome}
            {id === "servicos" && pendentes > 0 && <span className="ct">{pendentes}</span>}
          </button>
        ))}
        <button className={NA_BARRA.includes(pagina) ? "" : "on"} onClick={() => setModal({ tipo: "menu" })}>
          <Icone nome="mais" tam={22} />Mais
        </button>
      </nav>

      {modal?.tipo === "menu" && (
        <Janela titulo={`Olá, ${primeiroNome(usuario.nome)}`} onFechar={() => setModal(null)}>
          <div className="opcoes">
            {visiveis.filter(([id]) => !NA_BARRA.includes(id)).map(([id, p]) => (
              <button key={id} className="op" onClick={() => ctx.irPara(id)}>
                <span className="ic"><Icone nome={p.icone} /></span><b>{p.nome}</b>
              </button>
            ))}
            {onBloquear && <button className="op" onClick={onBloquear}><span className="ic"><Icone nome="cadeado" /></span><b>Travar a tela</b></button>}
            <button className="op" onClick={onSair}><span className="ic"><Icone nome="sair" /></span><div><b>Sair da conta</b><span>Neste aparelho</span></div></button>
          </div>
        </Janela>
      )}
      {dados && modal && modal.tipo !== "menu" && <Modais modal={modal} />}

      {toast && (
        <div key={toast.id} className={`toast ${toast.tipo === "erro" ? "erro" : ""}`} role="status" aria-live="polite">
          <i />{toast.texto}
        </div>
      )}
    </Ctx.Provider>
  );
}
