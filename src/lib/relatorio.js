/* Relatório do período em PDF (A4), no visual do RetroFlow.
   As bibliotecas de PDF só são carregadas quando alguém pede o relatório. */
import logoUrl from "../assets/logo-escuro.png";
import { brl, fmtData, fmtHoras, fmtNum, hoje, nomeMes, diasDesde } from "./format.js";
import { ativos, calcularResumo, calcularSaldos, textoPagamento, CONTAS, periodoTexto } from "../dados/calculos.js";

const INK = [23, 23, 26];
const Y = [255, 193, 7];
const Y_SOFT = [255, 246, 214];
const MUTED = [143, 137, 127];
const LINE = [230, 226, 218];
const OK = [21, 128, 61];
const BAD = [198, 40, 40];

const noPeriodo = (data, periodo) => periodo === "tudo" || (data || "").startsWith(periodo);
// jsPDF usa fontes padrão (WinAnsi): troca espaços especiais e símbolos que ela não desenha.
const t = (v) => String(v ?? "").replace(/[  ]/g, " ").replace(/→/g, "a").replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

// Carrega o logo já reduzido (nitidez de impressão sem pesar o arquivo).
async function carregarImagem(url, largura = 480) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = largura;
  c.height = Math.round((img.naturalHeight / img.naturalWidth) * largura);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}

export async function gerarRelatorio({ dados, periodo, usuario, saida = "baixar" }) {
  const [{ jsPDF }, { autoTable }, logo] = await Promise.all([import("jspdf"), import("jspdf-autotable"), carregarImagem(logoUrl)]);
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 14;
  const titulo = periodo === "tudo" ? "Todo o período" : nomeMes(periodo);
  const tituloCap = titulo.charAt(0).toUpperCase() + titulo.slice(1);

  /* ---------- números ---------- */
  const r = calcularResumo(dados, periodo);
  const saldos = calcularSaldos(dados);
  const sv = ativos(dados.servicos);
  const servicos = sv
    .filter((s) => (s.status === "andamento" ? noPeriodo(s.dataInicio, periodo) : noPeriodo(s.dataFim || s.pagoEm || s.dataInicio, periodo)))
    .sort((a, b) => (a.dataFim || a.dataInicio || a.pagoEm || "").localeCompare(b.dataFim || b.dataInicio || b.pagoEm || ""));
  const pagosNoPeriodo = sv.filter((s) => s.status === "pago" && noPeriodo(s.pagoEm, periodo));
  const despesas = ativos(dados.despesas).filter((d) => noPeriodo(d.data, periodo)).sort((a, b) => a.data.localeCompare(b.data));
  const depositos = ativos(dados.depositos || []).filter((d) => noPeriodo(d.data, periodo));
  const abertos = sv.filter((s) => s.status === "a_receber").sort((a, b) => (a.dataFim || "0").localeCompare(b.dataFim || "0"));
  const soma = (l, f) => l.reduce((a, x) => a + (Number(f(x)) || 0), 0);
  const entDin = soma(pagosNoPeriodo, (s) => s.valorDinheiro);
  const entPan = soma(pagosNoPeriodo, (s) => s.valorPan);
  const saiDin = soma(despesas.filter((d) => d.conta === "dinheiro"), (d) => d.valor);
  const saiPan = soma(despesas.filter((d) => d.conta === "pan"), (d) => d.valor);
  const semConta = soma(despesas.filter((d) => !d.conta), (d) => d.valor);
  const dep = soma(depositos, (d) => d.valor);
  const porCategoria = Object.entries(despesas.reduce((m, d) => ({ ...m, [d.categoria]: (m[d.categoria] || 0) + d.valor }), {})).sort((a, b) => b[1] - a[1]);
  const cobrados = servicos.filter((s) => s.status === "pago" || s.status === "a_receber");
  const horasCobradas = soma(cobrados, (s) => s.horas);
  const valorHoraMedio = horasCobradas > 0 ? soma(cobrados, (s) => s.valor) / horasCobradas : null;

  /* ---------- cabeçalho (só na 1ª página) ---------- */
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, 38, "F");
  // faixa zebrada de obra
  doc.setFillColor(...Y);
  doc.rect(0, 38, W, 2.2, "F");
  doc.setFillColor(...INK);
  for (let x = -4; x < W + 4; x += 6) doc.triangle(x, 40.2, x + 3, 40.2, x + 5.2, 38, "F");
  doc.addImage(logo, "PNG", M, 7, 24 * (900 / 438) * 0.62, 24 * 0.62, "logo", "FAST");
  doc.setTextColor(...Y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("RELATÓRIO DO PERÍODO", W - M, 13, { align: "right", charSpace: 0.6 });
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text(t(tituloCap), W - M, 22, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(185, 180, 170);
  const agora = new Date();
  doc.text(t(`Gerado em ${fmtData(hoje())} às ${agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}${usuario?.nome ? " por " + usuario.nome : ""}`), W - M, 29, { align: "right" });

  /* ---------- cartões de resumo ---------- */
  let y = 50;
  const cartao = (x, w, rotulo, valor, sub, estilo = {}) => {
    doc.setFillColor(...(estilo.fundo || [255, 255, 255]));
    doc.setDrawColor(...(estilo.borda || LINE));
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, w, 24, 2.5, 2.5, estilo.fundo ? "F" : "FD");
    if (estilo.ponto) { doc.setFillColor(...estilo.ponto); doc.circle(x + 5, y + 6.2, 1.1, "F"); }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...(estilo.rotulo || MUTED));
    doc.text(t(rotulo.toUpperCase()), x + (estilo.ponto ? 8 : 5), y + 7.2, { charSpace: 0.3 });
    doc.setFontSize(15);
    doc.setTextColor(...(estilo.valor || INK));
    doc.text(t(valor), x + 5, y + 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...(estilo.rotulo || MUTED));
    doc.text(t(sub), x + 5, y + 21);
  };
  const gap = 4;
  const cw = (W - 2 * M - 3 * gap) / 4;
  cartao(M, cw, "Recebido", brl(r.recebido), `${r.qtdPagos} ${r.qtdPagos === 1 ? "pagamento" : "pagamentos"}`, { ponto: OK });
  cartao(M + (cw + gap), cw, "A receber", brl(r.aReceber), `${r.qtdAbertos} em aberto (total)`, { ponto: BAD });
  cartao(M + 2 * (cw + gap), cw, "Despesas", brl(r.despTotal), `${r.qtdDesp} ${r.qtdDesp === 1 ? "lançamento" : "lançamentos"}`, { ponto: MUTED });
  cartao(M + 3 * (cw + gap), cw, "Lucro", brl(r.lucro), "recebido menos despesas", { fundo: INK, valor: r.lucro < 0 ? [255, 120, 120] : Y, rotulo: [185, 180, 170], ponto: Y });
  y += 28;
  cartao(M, cw, "Horas de máquina", fmtHoras(r.horas), `${r.qtdServicos} ${r.qtdServicos === 1 ? "serviço feito" : "serviços feitos"}${r.horasSemCobranca ? ` · ${fmtHoras(r.horasSemCobranca)} sem cobrança` : ""}`);
  cartao(M + (cw + gap), cw, "Média por hora", valorHoraMedio ? brl(valorHoraMedio) : "—", `valor atual: ${brl(dados.valorHora)}/h`);
  cartao(M + 2 * (cw + gap), cw, "Dinheiro em espécie", brl(saldos.dinheiro), `saldo em ${fmtData(hoje())}`, { fundo: Y_SOFT });
  cartao(M + 3 * (cw + gap), cw, "Banco Pan", brl(saldos.pan), `saldo em ${fmtData(hoje())}`, { fundo: Y_SOFT });
  y += 34;

  /* ---------- helpers de seção e tabela ---------- */
  const rodapeY = H - 12;
  const garantirEspaco = (alt) => { if (y + alt > rodapeY - 6) { doc.addPage(); y = 18; } };
  const secao = (txt, extra) => {
    garantirEspaco(22);
    doc.setFillColor(...Y);
    doc.rect(M, y - 3.6, 1.6, 5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...INK);
    doc.text(t(txt), M + 4, y);
    if (extra) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTED);
      doc.text(t(extra), W - M, y, { align: "right" });
    }
    y += 4;
  };
  const tabela = (head, body, opcoes = {}) => {
    autoTable(doc, {
      startY: y,
      head: [head.map(t)],
      body: body.map((l) => l.map(t)),
      foot: opcoes.foot ? [opcoes.foot.map(t)] : undefined,
      margin: { left: M, right: M, top: 18, bottom: 20 },
      theme: "plain",
      styles: { font: "helvetica", fontSize: 8.6, textColor: INK, cellPadding: { top: 2.4, bottom: 2.4, left: 2.5, right: 2.5 }, lineColor: LINE, valign: "middle" },
      headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7.8 },
      footStyles: { fillColor: Y_SOFT, textColor: INK, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [250, 249, 246] },
      bodyStyles: { lineWidth: { bottom: 0.15 } },
      columnStyles: opcoes.colunas || {},
      showFoot: "lastPage",
      didParseCell: (c) => {
        // colunas de valor ficam alinhadas à direita também no título e no total
        if (opcoes.colunas?.[c.column.index]?.halign === "right") c.cell.styles.halign = "right";
        opcoes.celula?.(c);
      },
    });
    y = doc.lastAutoTable.finalY + 10;
  };
  const vazio = (txt) => {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(t(txt), M + 4, y + 4);
    y += 14;
  };
  const direita = { halign: "right" };

  /* ---------- movimento das contas ---------- */
  secao("Movimento das contas no período");
  tabela(
    ["", "Dinheiro em espécie", "Banco Pan"],
    [
      ["Recebimentos", brl(entDin), brl(entPan)],
      ["Despesas pagas", saiDin ? "- " + brl(saiDin) : "—", saiPan ? "- " + brl(saiPan) : "—"],
      ["Depósitos (dinheiro para o Pan)", dep ? "- " + brl(dep) : "—", dep ? "+ " + brl(dep) : "—"],
    ],
    {
      foot: ["Resultado do período", brl(entDin - saiDin - dep), brl(entPan - saiPan + dep)],
      colunas: { 0: { cellWidth: 80 }, 1: direita, 2: direita },
      celula: (c) => { if (c.column.index > 0) c.cell.styles.halign = "right"; },
    }
  );
  if (semConta > 0) {
    y -= 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(t(`Mais ${brl(semConta)} em despesas sem conta informada.`), M, y);
    y += 8;
  }

  /* ---------- serviços ---------- */
  const NOME_SIT = { andamento: "Em andamento", a_receber: "A receber", pago: "Pago", sem_cobranca: "Sem cobrança" };
  secao("Serviços", `${servicos.length} ${servicos.length === 1 ? "serviço" : "serviços"}`);
  if (!servicos.length) vazio("Nenhum serviço neste período.");
  else
    tabela(
      ["Data", "Cliente", "Horímetro", "Horas", "Valor", "Situação"],
      servicos.map((s) => [
        periodoTexto(s),
        s.cliente,
        s.horimetroInicial != null ? `${fmtNum(s.horimetroInicial)} a ${s.horimetroFinal != null ? fmtNum(s.horimetroFinal) : "…"}` : "—",
        s.horas != null ? fmtHoras(s.horas) : "—",
        s.valor != null ? brl(s.valor) : "—",
        s.status === "pago" ? `Pago · ${textoPagamento(s)}` : NOME_SIT[s.status],
      ]),
      {
        foot: ["Total", "", "", fmtHoras(soma(servicos, (s) => s.horas)), brl(soma(servicos, (s) => s.valor)), ""],
        colunas: { 0: { cellWidth: 30 }, 2: { cellWidth: 30 }, 3: { ...direita, cellWidth: 16 }, 4: { ...direita, cellWidth: 26 }, 5: { cellWidth: 42 } },
        celula: (c) => {
          if (c.section === "foot" && (c.column.index === 3 || c.column.index === 4)) c.cell.styles.halign = "right";
          if (c.section === "body" && c.column.index === 5) {
            const st = servicos[c.row.index]?.status;
            c.cell.styles.textColor = st === "pago" ? OK : st === "a_receber" ? BAD : st === "sem_cobranca" ? MUTED : [180, 120, 0];
            c.cell.styles.fontStyle = "bold";
          }
        },
      }
    );

  /* ---------- despesas ---------- */
  secao("Despesas", `${despesas.length} ${despesas.length === 1 ? "lançamento" : "lançamentos"}`);
  if (!despesas.length) vazio("Nenhuma despesa neste período.");
  else {
    tabela(
      ["Data", "Categoria", "Descrição", "Conta", "Valor"],
      despesas.map((d) => [fmtData(d.data), d.categoria, d.descricao || "—", d.conta ? CONTAS[d.conta] : "Não informada", brl(d.valor)]),
      {
        foot: ["Total", "", "", "", brl(r.despTotal)],
        colunas: { 0: { cellWidth: 22 }, 1: { cellWidth: 28 }, 3: { cellWidth: 26 }, 4: { ...direita, cellWidth: 26 } },
        celula: (c) => { if (c.section === "foot" && c.column.index === 4) c.cell.styles.halign = "right"; },
      }
    );
    if (porCategoria.length > 1) {
      secao("Despesas por categoria");
      tabela(
        ["Categoria", "Valor", "% do total"],
        porCategoria.map(([cat, v]) => [cat, brl(v), `${fmtNum((v / r.despTotal) * 100, 0)}%`]),
        { colunas: { 1: direita, 2: { ...direita, cellWidth: 28 } } }
      );
    }
  }

  /* ---------- em aberto ---------- */
  secao("Pagamentos em aberto", `todos os meses · ${brl(r.aReceber)}`);
  if (!abertos.length) vazio("Nenhum pagamento em aberto.");
  else
    tabela(
      ["Cliente", "Terminou", "Esperando", "Valor"],
      abertos.map((s) => {
        const d = diasDesde(s.dataFim);
        return [s.cliente, fmtData(s.dataFim), d === null ? "—" : d <= 0 ? "hoje" : `${d} ${d === 1 ? "dia" : "dias"}`, brl(s.valor)];
      }),
      {
        foot: ["Total", "", "", brl(r.aReceber)],
        colunas: { 1: { cellWidth: 28 }, 2: { cellWidth: 26 }, 3: { ...direita, cellWidth: 30 } },
        celula: (c) => {
          if (c.section === "foot" && c.column.index === 3) c.cell.styles.halign = "right";
          if (c.section === "body" && c.column.index === 2 && (diasDesde(abertos[c.row.index]?.dataFim) ?? 0) > 30) { c.cell.styles.textColor = BAD; c.cell.styles.fontStyle = "bold"; }
        },
      }
    );

  /* ---------- rodapé em todas as páginas ---------- */
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(M, H - 12, W - M, H - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(t(`RetroFlow · Relatório de ${titulo}`), M, H - 7);
    doc.text(`Página ${p} de ${paginas}`, W - M, H - 7, { align: "right" });
  }

  const nome = `retroflow-relatorio-${periodo === "tudo" ? "completo" : periodo}.pdf`;
  if (saida === "blob") return doc.output("blob");
  doc.save(nome);
  return nome;
}
