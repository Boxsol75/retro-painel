import { useMemo, useState } from "react";
import { chave, useArmazenado } from "../lib/armazenamento.js";
import { hoje, proximoId } from "../lib/format.js";

export const servicoVazio = {
  cliente: "",
  horas: "",
  valor: "",
  forma: "",
  data: "",
  recebidoPor: "",
  indicadoPor: "",
  obs: "",
};

/* Lista de serviços + formulário de cadastro/edição. */
export function useServicos(taxa, conta) {
  const [servicos, setServicos] = useArmazenado(chave(conta.id, "servicos"), conta.servicos);
  const [filtro, setFiltro] = useState("todos");
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(servicoVazio);

  const visiveis = useMemo(() => {
    const arr = [...servicos].sort((a, b) => (b.data || "9999").localeCompare(a.data || "9999"));
    if (filtro === "pendentes") return arr.filter((s) => !s.forma);
    if (filtro === "pagos") return arr.filter((s) => s.forma);
    return arr;
  }, [servicos, filtro]);

  const paraForm = (s, extra = {}) => ({
    cliente: s.cliente,
    horas: String(s.horas),
    valor: String(s.valor),
    forma: s.forma,
    data: s.data,
    recebidoPor: s.recebidoPor,
    indicadoPor: s.indicadoPor,
    obs: s.obs,
    ...extra,
  });

  const novo = () => {
    setEditando(null);
    setForm({ ...servicoVazio });
    setAberto(true);
  };

  const editar = (s) => {
    setEditando(s.id);
    setForm(paraForm(s));
    setAberto(true);
  };

  /* "Dar baixa": abre o serviço já preenchido como pago hoje. */
  const darBaixa = (s) => {
    setEditando(s.id);
    setForm(paraForm(s, { forma: "Pix", data: hoje() }));
    setAberto(true);
  };

  const fechar = () => {
    setAberto(false);
    setEditando(null);
  };

  /* Horas recalculam o valor sugerido pela taxa atual. */
  const setHoras = (h) => {
    const v = h === "" ? "" : String(Math.round(Number(h) * taxa));
    setForm((f) => ({ ...f, horas: h, valor: v }));
  };

  const setCampo = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const salvar = () => {
    if (!form.cliente.trim() || form.horas === "") return;
    const rec = {
      cliente: form.cliente.trim(),
      horas: Number(form.horas),
      valor: Number(form.valor || Math.round(Number(form.horas) * taxa)),
      forma: form.forma,
      data: form.forma ? form.data || hoje() : "",
      recebidoPor: form.recebidoPor.trim(),
      indicadoPor: form.indicadoPor.trim(),
      obs: form.obs.trim(),
    };
    if (editando) setServicos((p) => p.map((s) => (s.id === editando ? { ...s, ...rec } : s)));
    else setServicos((p) => [...p, { id: proximoId(p), ...rec }]);
    setAberto(false);
    setEditando(null);
    setForm(servicoVazio);
  };

  const excluir = (id) => setServicos((p) => p.filter((s) => s.id !== id));

  return {
    servicos,
    visiveis,
    filtro,
    setFiltro,
    form: { aberto, editando, valores: form, setCampo, setHoras, salvar, fechar },
    novo,
    editar,
    darBaixa,
    excluir,
  };
}
