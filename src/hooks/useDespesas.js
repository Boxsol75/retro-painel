import { useMemo, useState } from "react";
import { chave, useArmazenado } from "../lib/armazenamento.js";
import { hoje, proximoId } from "../lib/format.js";

export const despesaVazia = { data: "", categoria: "Diesel", descricao: "", valor: "" };

/* Lista de despesas + formulário de cadastro/edição. */
export function useDespesas(conta) {
  const [despesas, setDespesas] = useArmazenado(chave(conta.id, "despesas"), conta.despesas);
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(despesaVazia);

  const visiveis = useMemo(
    () => [...despesas].sort((a, b) => (b.data || "").localeCompare(a.data || "")),
    [despesas]
  );

  const nova = () => {
    setEditando(null);
    setForm({ ...despesaVazia, data: hoje() });
    setAberto(true);
  };

  const editar = (d) => {
    setEditando(d.id);
    setForm({ data: d.data, categoria: d.categoria, descricao: d.descricao, valor: String(d.valor) });
    setAberto(true);
  };

  const fechar = () => {
    setAberto(false);
    setEditando(null);
  };

  const setCampo = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const salvar = () => {
    if (form.valor === "" || Number(form.valor) <= 0) return;
    const rec = {
      data: form.data || hoje(),
      categoria: form.categoria,
      descricao: form.descricao.trim(),
      valor: Number(form.valor),
    };
    if (editando) setDespesas((p) => p.map((d) => (d.id === editando ? { ...d, ...rec } : d)));
    else setDespesas((p) => [...p, { id: proximoId(p), ...rec }]);
    setAberto(false);
    setEditando(null);
    setForm(despesaVazia);
  };

  const excluir = (id) => setDespesas((p) => p.filter((d) => d.id !== id));

  return {
    despesas,
    visiveis,
    form: { aberto, editando, valores: form, setCampo, salvar, fechar },
    nova,
    editar,
    excluir,
  };
}
