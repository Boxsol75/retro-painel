/* Paleta e tokens visuais — mundo de máquina pesada. */
export const C = {
  ink: "#20242B",
  paper: "#F3F1EC",
  panel: "#FFFFFF",
  amber: "#E39A0C",
  amberDeep: "#B87A00",
  green: "#2E7D52",
  red: "#BB402A",
  line: "#E4DFD6",
  muted: "#857C71",
  soft: "#FBFAF7",
};

export const inputStyle = {
  border: `1px solid ${C.line}`,
  background: C.panel,
  borderRadius: 8,
  padding: "9px 11px",
  fontSize: 14,
  color: C.ink,
  width: "100%",
  outline: "none",
  boxSizing: "border-box",
};

export const labelStyle = {
  fontSize: 12,
  fontWeight: 600,
  color: C.muted,
  marginBottom: 5,
  display: "block",
  letterSpacing: 0.2,
};

export const cardStyle = {
  background: C.panel,
  border: `1px solid ${C.line}`,
  borderRadius: 12,
};

/* Botões */
export const btnPrimario = { border: "none", cursor: "pointer", background: C.amber, color: C.ink, fontWeight: 700, padding: "10px 18px", borderRadius: 10, fontSize: 14 };
export const btnEscuro = { border: "none", cursor: "pointer", background: C.ink, color: C.paper, fontWeight: 700, padding: "10px 20px", borderRadius: 9, fontSize: 14 };
export const btnNeutro = { border: `1px solid ${C.line}`, cursor: "pointer", background: C.panel, color: C.muted, fontWeight: 600, padding: "10px 18px", borderRadius: 9, fontSize: 14 };
export const btnIcone = { border: `1px solid ${C.line}`, cursor: "pointer", background: C.panel, color: C.muted, fontSize: 13, padding: "6px 9px", borderRadius: 7 };

/* CSS global injetado uma vez pelo App. */
export const globalCss = `
  @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Inter:wght@400;500;600&display=swap');
  .disp{font-family:'Barlow Condensed',Inter,sans-serif;}
  input:focus,select:focus,textarea:focus{border-color:${C.amber}!important;box-shadow:0 0 0 2px rgba(227,154,12,.15);}
  .rowh:hover{background:${C.soft};}
  .btn{transition:transform .06s ease, filter .12s ease;}
  .btn:active{transform:translateY(1px);}
  .btn:hover{filter:brightness(.97);}
`;
