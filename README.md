# Painel de Operação — Retroescavadeira

Painel para controlar serviços prestados, recebimentos e despesas da retroescavadeira.
Feito em React + Vite, sem back-end. Os dados ficam salvos no navegador (`localStorage`), separados por conta.

## Rodar localmente

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`.

## Gerar a versão para publicar

```bash
npm run build          # saída em dist/ (arquivos separados)
npm run build:single   # dist/index.html único, com tudo embutido
```

## Estrutura

```
.
├── index.html                  # ponto de entrada do Vite
├── vite.config.js
└── src
    ├── main.jsx                # monta o React na página
    ├── App.jsx                 # layout geral, abas e composição
    ├── styles
    │   ├── base.css            # reset mínimo
    │   └── theme.js            # paleta, estilos de input/botão, CSS global
    ├── data
    │   ├── constantes.js       # taxa/hora, formas de pagamento, categorias
    │   ├── servicos.js         # serviços vindos da planilha
    │   └── despesas.js         # despesas de exemplo
    ├── lib
    │   └── format.js           # moeda, data, horas, próximo id
    ├── hooks
    │   ├── useServicos.js      # lista + filtro + formulário de serviços
    │   ├── useDespesas.js      # lista + formulário de despesas
    │   └── useEstatisticas.js  # todos os totais do painel
    └── components
        ├── ui.jsx              # peças reutilizáveis (KPI, tabela, segmentos...)
        ├── Cabecalho.jsx       # topo escuro + valor da hora
        ├── ResumoTopo.jsx      # KPIs e indicadores
        ├── AbaServicos.jsx     # aba de serviços
        ├── ServicoForm.jsx
        ├── ServicosTabela.jsx
        ├── AbaDespesas.jsx     # aba de despesas
        ├── DespesaForm.jsx
        └── DespesasTabela.jsx
```

## Como funciona

- **Valor da hora** (topo): ao mudar, o formulário de serviço passa a calcular
  `horas × taxa` automaticamente. Serviços já lançados mantêm o valor gravado.
- **Serviço sem forma de pagamento** = pendente (entra em "A receber").
- **Dar baixa**: abre o serviço já preenchido como pago hoje, é só confirmar.
- **Recebido por**: usado no quadro "Prestação de contas", que mostra quanto cada
  pessoa recebeu em nome do dono e ainda precisa repassar.
- **Lucro** = recebido − despesas.

## Contas e login

- Contas definidas em `src/data/contas.js`: **conta principal** (dados reais) e **conta demo** (dados fictícios de `src/data/demo.js`).
- Cada conta guarda serviços, despesas e valor da hora em chaves próprias (`retro-painel:<conta>:...`). Mexer na demo nunca afeta a principal.
- "Restaurar dados de exemplo" só existe na demo.
- **Atenção:** o login roda só no navegador; quem abrir o código vê as senhas. Serve para separar contas, não como segurança. Para proteção real é preciso back-end.
- Os dados ficam no navegador e no aparelho em que foram lançados. Limpar os dados do navegador apaga os lançamentos.

## Próximos passos sugeridos

- Back-end com login real e dados na nuvem (acesso em vários aparelhos, backup).
- Filtro por período (mês) nos KPIs.
- Exportar relatório em PDF/planilha.
