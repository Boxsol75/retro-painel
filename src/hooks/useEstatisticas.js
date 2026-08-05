import { useMemo } from "react";
import { CATEGORIAS, FORMAS } from "../data/constantes.js";

/* Todos os números do painel derivam daqui. */
export function useEstatisticas(servicos, despesas) {
  return useMemo(() => {
    const pagos = servicos.filter((s) => s.forma);
    const pendentes = servicos.filter((s) => !s.forma);

    const recebido = pagos.reduce((a, s) => a + s.valor, 0);
    const aReceber = pendentes.reduce((a, s) => a + s.valor, 0);
    const horas = servicos.reduce((a, s) => a + Number(s.horas || 0), 0);
    const despTotal = despesas.reduce((a, d) => a + Number(d.valor || 0), 0);

    const porForma = FORMAS.map((f) => ({
      nome: f,
      total: pagos.filter((s) => s.forma === f).reduce((a, s) => a + s.valor, 0),
    })).filter((x) => x.total > 0);

    const porCategoria = CATEGORIAS.map((c) => ({
      nome: c,
      total: despesas.filter((d) => d.categoria === c).reduce((a, d) => a + Number(d.valor || 0), 0),
    })).filter((x) => x.total > 0);

    /* Quem recebeu em nome do dono e ainda precisa repassar. */
    const repasses = {};
    pagos
      .filter((s) => s.recebidoPor)
      .forEach((s) => {
        repasses[s.recebidoPor] = (repasses[s.recebidoPor] || 0) + s.valor;
      });

    return {
      recebido,
      aReceber,
      horas,
      despTotal,
      lucro: recebido - despTotal,
      ticket: pagos.length ? recebido / pagos.length : 0,
      pendCount: pendentes.length,
      total: servicos.length,
      porForma,
      porCategoria,
      repasses,
    };
  }, [servicos, despesas]);
}
