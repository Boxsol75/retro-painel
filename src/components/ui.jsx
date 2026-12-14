import React, { useEffect, useRef } from "react";
import logoEscuro from "../assets/logo-escuro.png";

/* ---------- Ícones ---------- */
const P = {
  inicio: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  servicos: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  contas: <><path d="M20 7H5a2 2 0 0 1 0-4h13v4" /><path d="M3 5v14a2 2 0 0 0 2 2h15V7" /><circle cx="16" cy="14" r="1.3" /></>,
  despesas: <><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  clientes: <><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 9M22 21a7 7 0 0 0-4-6.3" /></>,
  historico: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  importar: <><path d="M12 3v12M7 10l5 5 5-5" /><path d="M4 17v3h16v-3" /></>,
  admin: <><path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></>,
  mais: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />,
  check: <path d="M4 12.5 9.5 18 20 6" />,
  menos: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 12h8" /></>,
  dinheiro: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>,
  banco: <path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18" />,
  relogio: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  horimetro: <><path d="M5 18a8 8 0 1 1 14 0" /><path d="M12 13l3.5-3.5" /><circle cx="12" cy="13" r="1" /></>,
  maquina: <><path d="M2 19h12v-4H6l-4 4z" /><circle cx="5" cy="20" r="1.5" /><circle cx="11" cy="20" r="1.5" /><path d="M10 15V9l6-4 4 6-3 1" /><path d="M17 12l3 4h-4" /></>,
  lapis: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />,
  lixo: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  voltar: <path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  busca: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  sair: <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H4" />,
  cadeado: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  arquivo: <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /></>,
  baixar: <><path d="M12 4v11M7 10l5 5 5-5" /><path d="M4 20h16" /></>,
  seta: <path d="M5 12h14M13 6l6 6-6 6" />,
  chave: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l3 3" /></>,
};

export function Icone({ nome, tam = 20, ...rest }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {P[nome]}
    </svg>
  );
}

/* ---------- Avatar com cor fixa por nome ---------- */
const CORES = [["#F3E1FF", "#8B2FC9"], ["#DDF2FF", "#0B6FA8"], ["#FFE8D6", "#B4530B"], ["#E2F6E9", "#1E7A45"], ["#FFE1E6", "#B42345"], ["#E8E6FF", "#4B3FC4"]];
export function Avatar({ nome = "?", tam = "" }) {
  const n = (nome || "?").trim();
  let h = 0;
  for (const c of n.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [bg, fg] = n === "Sistema" ? ["#ECE9E3", "#57534E"] : CORES[h % CORES.length];
  return <span className={`av ${tam}`} style={{ background: bg, color: fg }} aria-hidden="true">{n[0]?.toUpperCase()}</span>;
}

export const NOME_STATUS = { andamento: "Em andamento", a_receber: "A receber", pago: "Pago", sem_cobranca: "Sem cobrança" };
export function Status({ s, excluido, children }) {
  if (excluido) return <span className="st excluido">Excluído</span>;
  return <span className={`st ${s}`}>{children || NOME_STATUS[s]}</span>;
}

/* ---------- Janela (modal) ---------- */
export function Janela({ titulo, sub, onFechar, children, rodape, larga, cabExtra }) {
  const ref = useRef(null);
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onFechar?.();
    document.addEventListener("keydown", esc);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector("input:not([type=hidden]),select,textarea,button.op")?.focus();
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = antes;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="fundo" onMouseDown={(e) => e.target === e.currentTarget && onFechar?.()}>
      <div className={`janela ${larga ? "larga" : ""}`} role="dialog" aria-modal="true" aria-label={titulo} ref={ref}>
        <div className="jcab">
          <div>
            <h2>{titulo}</h2>
            {sub && <p>{sub}</p>}
          </div>
          {onFechar && <button className="ic-bt" onClick={onFechar} aria-label="Fechar"><Icone nome="x" tam={18} /></button>}
        </div>
        {cabExtra}
        <div className="jcorpo">{children}</div>
        {rodape && <div className="jrodape">{rodape}</div>}
      </div>
    </div>
  );
}

export function Campo({ rotulo, opcional, dica, erro, children }) {
  return (
    <div className="campo">
      {rotulo && <label>{rotulo} {opcional && <span className="opc">(opcional)</span>}</label>}
      {children}
      {erro ? <div className="msg-erro">{erro}</div> : dica ? <div className="dica">{dica}</div> : null}
    </div>
  );
}

/* Campo de texto que aceita número no jeito brasileiro (vírgula). */
export function CampoNumero({ valor, onChange, placeholder, erro, grande, autoFocus, id }) {
  return (
    <input
      id={id}
      className={`in n ${erro ? "erro" : ""}`}
      inputMode="decimal"
      autoComplete="off"
      value={valor}
      placeholder={placeholder}
      autoFocus={autoFocus}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
      style={grande ? { fontSize: 26, fontWeight: 900, textAlign: "center", minHeight: 62 } : undefined}
    />
  );
}

/* Escolhe um nome entre sugestões ou digita outro. */
export function EscolhaNome({ valor, onChange, sugestoes, placeholder = "Outro nome" }) {
  const lista = [...new Set(sugestoes.filter(Boolean))];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {lista.length > 0 && (
        <div className="chips">
          {lista.map((n) => (
            <button type="button" key={n} className={`chip ${valor === n ? "on" : ""}`} onClick={() => onChange(valor === n ? "" : n)}>{n}</button>
          ))}
        </div>
      )}
      <input className="in" value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={60} />
    </div>
  );
}

export function Vazio({ children }) {
  return <div className="vazio">{children}</div>;
}

/* Logo RetroFlow (versão para fundo escuro). */
export function Logo({ alto = 44 }) {
  return <img src={logoEscuro} alt="RetroFlow" style={{ height: alto, width: "auto", display: "block" }} />;
}
