<img src="docs/logo.png" alt="RetroFlow" width="320">

# RetroFlow — Painel da Retroescavadeira

Controle de serviços, horas de máquina, recebimentos e despesas da retroescavadeira.
React + Vite no navegador, Supabase (login, banco e sincronização em tempo real) por trás.

- **Serviços:** cliente, data de início e fim, horímetro inicial e final, valor da hora (R$ 250,00, alterável).
  Dá para iniciar um serviço e finalizar depois, quando souber o horímetro final.
- **Contas:** Dinheiro em espécie (com quem está) e Banco Pan (Pix/cartão, só controle, sem ligação com o banco).
  Pagamento pode ser dividido entre as duas. Depósitos do dinheiro no Pan.
- **Equipe:** Erica e Amanda entram pelo nome + senha (uma vez por aparelho) e depois usam um PIN.
- **Histórico:** tudo o que cada pessoa faz fica registrado pelo banco e não pode ser alterado.
- **Importar:** CSV, Excel ou PDF com tabela, com conferência antes de salvar e opção de desfazer.
- **Administração (escondida):** usuários, senhas, bloqueio, lixeira e cópias de segurança.
- **Demonstração:** dados fictícios, salvos só no navegador, sem acesso ao banco.

## Rodar localmente

```powershell
npm install
npm run dev
```

Abre em `http://localhost:5173`. Sem `.env`, só a demonstração funciona.

## Ligar ao Supabase

Siga [docs/SUPABASE.md](docs/SUPABASE.md). Resumo:

1. Rodar `supabase/schema.sql` no SQL Editor.
2. Desligar o cadastro público e criar o usuário administrador.
3. Publicar a Edge Function `supabase/functions/admin-usuarios`.
4. Copiar `.env.example` para `.env` com a URL e a chave **pública** (anon). Nunca a service_role.

## Acesso do administrador

A tela de entrada mostra só Erica e Amanda. Para o acesso do administrador, toque 5 vezes no logo
ou abra o endereço com `#admin` no fim.

## Publicar

```powershell
npm run build
```

Gera `dist/`, que pode ir para qualquer hospedagem de site estático (Vercel, Netlify, Cloudflare Pages…).
As variáveis do `.env` são lidas na hora do build; configure-as também no painel da hospedagem.
Coloque o endereço final em `ORIGENS_PERMITIDAS` na Edge Function.

## Estrutura

```
supabase/
  schema.sql                    tabelas, RLS, histórico automático, travas
  functions/admin-usuarios/     criar usuário, trocar senha, bloquear (roda no servidor)
dados-antigos/                  os 18 serviços de jul–ago/2026 guardados + CSV e SQL para importar
docs/SUPABASE.md                guia de configuração
src/
  App.jsx                       entrada → PIN → painel (ou demonstração)
  config.js                     equipe, domínio de login, categorias
  components/                   Entrada, Pin, Painel (menu, avisos, travamento) e peças de interface
  paginas/                      Início, Serviços, Contas, Despesas, Clientes, Histórico, Importar, Administração
  modais/                       novo serviço (3 passos), receber, despesa, depósito, valor da hora
  dados/                        acesso ao Supabase, demonstração local, cálculos e conversões
  lib/                          formatação pt-BR, PIN, importar e exportar planilhas
  styles/app.css
mockups/                        modelos de layout aprovados
```

## Segurança, em uma frase cada

- Sem login ou sem perfil ativo, o banco não devolve nada (RLS).
- Excluir só esconde; apagar de verdade é bloqueado no banco; só o administrador restaura.
- O histórico é escrito pelo banco e ninguém edita.
- A chave secreta do Supabase só existe dentro da Edge Function.
- O PIN fica só no aparelho (PBKDF2); 5 erros pedem a senha de novo; trava após 10 minutos parado.
