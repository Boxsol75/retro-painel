import {
  servicoDeDb, servicoParaDb, despesaDeDb, despesaParaDb, depositoDeDb, depositoParaDb,
  historicoDeDb, importacaoDeDb, leituraDeDb, leituraParaDb,
} from "./mapa.js";

/* Mensagens de erro do banco em português simples. */
export function traduzirErro(e) {
  const msg = e?.message || String(e);
  const regras = [
    [/Failed to fetch|NetworkError|network|fetch failed/i, "Sem conexão com a internet. Nada foi salvo."],
    [/pagamento_valido/, "O pagamento não fecha com o valor do serviço."],
    [/horimetro_em_ordem/, "O horímetro final não pode ser menor que o inicial."],
    [/datas_em_ordem/, "A data de fim não pode ser antes da data de início."],
    [/andamento_valido/, "Serviço em andamento precisa do horímetro inicial e não pode ter fim."],
    [/finalizado_valido/, "Informe as horas e o valor do serviço."],
    [/servicos_status_check|sem_cobranca_valido/, "O banco ainda não aceita serviço sem cobrança. Rode a atualização 2026-12-14-sem-cobranca.sql no Supabase."],
    [/row-level security|permission denied|JWT|not authorized/i, "Sem permissão. Entre de novo na sua conta."],
    [/violates check constraint/i, "Algum valor não é válido. Confira os campos."],
  ];
  for (const [re, texto] of regras) if (re.test(msg)) return new Error(texto);
  return new Error(msg);
}

export function criarRepoSupabase(sb) {
  const ok = ({ data, error }) => {
    if (error) throw traduzirErro(error);
    return data;
  };
  const tentar = async (fn) => {
    try {
      return ok(await fn());
    } catch (e) {
      throw traduzirErro(e);
    }
  };

  const atualizar = (tabela, id, campos) => tentar(() => sb.from(tabela).update(campos).eq("id", id).select().single());

  return {
    tipo: "supabase",

    async carregar() {
      const [s, d, p, c, h, i, pf, cl, lh] = await Promise.all([
        sb.from("servicos").select("*").order("id"),
        sb.from("despesas").select("*").order("data", { ascending: false }),
        sb.from("depositos").select("*").order("data", { ascending: false }),
        sb.from("config").select("*").eq("id", 1).maybeSingle(),
        sb.from("historico").select("*").order("quando", { ascending: false }).limit(400),
        sb.from("importacoes").select("*").order("criado_em", { ascending: false }),
        sb.from("perfis").select("id,nome,papel,ativo"),
        sb.from("clientes").select("*").is("excluido_em", null).order("nome"),
        // Tabela nova: se o banco ainda não foi atualizado, segue sem leituras.
        sb.from("leituras_horimetro").select("*").order("data", { ascending: false }).order("criado_em", { ascending: false }).limit(300)
          .then((r) => (r.error ? { data: [], error: null } : r)),
      ]).catch((e) => { throw traduzirErro(e); });
      return {
        servicos: ok(s).map(servicoDeDb),
        despesas: ok(d).map(despesaDeDb),
        depositos: ok(p).map(depositoDeDb),
        valorHora: Number(ok(c)?.valor_hora ?? 250),
        horimetroBase: ok(c)?.horimetro_base != null ? Number(ok(c).horimetro_base) : null,
        cadastro: ok(cl),
        leituras: ok(lh).map(leituraDeDb),
        historico: ok(h).map(historicoDeDb),
        importacoes: ok(i).map(importacaoDeDb),
        perfis: ok(pf),
      };
    },

    /* Avisa quando qualquer tabela muda (outra pessoa salvou algo). */
    assinar(aoMudar) {
      const canal = sb
        .channel("retro-painel-mudancas")
        .on("postgres_changes", { event: "*", schema: "public" }, aoMudar)
        .subscribe();
      return () => sb.removeChannel(canal);
    },

    criarServico: (s) => tentar(() => sb.from("servicos").insert(servicoParaDb(s)).select().single()),
    atualizarServico: (id, s) => atualizar("servicos", id, servicoParaDb(s)),
    /* Marca ou desmarca "não cobrar" no cadastro do cliente (cria o cadastro se não existir). */
    marcarCobranca: ({ id, nome }, semCobranca) =>
      id ? atualizar("clientes", id, { sem_cobranca: semCobranca })
         : tentar(() => sb.from("clientes").insert({ nome: nome.trim(), sem_cobranca: semCobranca }).select().single()),
    excluirServico: (id) => atualizar("servicos", id, { excluido_em: new Date().toISOString() }),
    restaurarServico: (id) => atualizar("servicos", id, { excluido_em: null }),

    criarDespesa: (d) => tentar(() => sb.from("despesas").insert(despesaParaDb(d)).select().single()),
    atualizarDespesa: (id, d) => atualizar("despesas", id, despesaParaDb(d)),
    excluirDespesa: (id) => atualizar("despesas", id, { excluido_em: new Date().toISOString() }),
    restaurarDespesa: (id) => atualizar("despesas", id, { excluido_em: null }),

    criarDeposito: (d) => tentar(() => sb.from("depositos").insert(depositoParaDb(d)).select().single()),
    excluirDeposito: (id) => atualizar("depositos", id, { excluido_em: new Date().toISOString() }),

    criarLeitura: (l) => tentar(() => sb.from("leituras_horimetro").insert(leituraParaDb(l)).select().single()),
    excluirLeitura: (id) => atualizar("leituras_horimetro", id, { excluido_em: new Date().toISOString() }),

    salvarValorHora: (v) => tentar(() => sb.from("config").update({ valor_hora: v }).eq("id", 1).select().single()),

    /* Importa um lote: cria o registro do lote e depois os itens ligados a ele. */
    async importar(tipo, arquivo, itens) {
      const lote = await tentar(() =>
        sb.from("importacoes").insert({ arquivo: arquivo.slice(0, 200), tipo, quantidade: itens.length }).select().single()
      );
      const tabela = tipo === "servicos" ? "servicos" : "despesas";
      const paraDb = tipo === "servicos" ? servicoParaDb : despesaParaDb;
      const linhas = itens.map((x) => paraDb({ ...x, importacaoId: lote.id }));
      try {
        for (let i = 0; i < linhas.length; i += 200) {
          await tentar(() => sb.from(tabela).insert(linhas.slice(i, i + 200)));
        }
      } catch (e) {
        // Se algo falhar no meio, desfaz o que entrou deste lote.
        await sb.rpc("desfazer_importacao", { p_id: lote.id });
        throw e;
      }
      return lote;
    },
    desfazerImportacao: (id) => tentar(() => sb.rpc("desfazer_importacao", { p_id: id })),
  };
}
