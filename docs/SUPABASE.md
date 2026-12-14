# Ligando o painel ao Supabase

Passo a passo para colocar o painel no ar com dados sincronizados entre a Erica, a Amanda e o administrador.
Leva uns 20 minutos. Tudo é feito no painel do Supabase (supabase.com), sem programar.

> **Regra de ouro:** a chave **service_role** (ou "secret") nunca vai para o app, para o `.env` nem para o git.
> O app só usa a chave pública **anon / publishable**. A service_role só existe dentro da Edge Function, e o
> próprio Supabase a injeta lá.

---

## 1. Criar o projeto

1. Em supabase.com, **New project** na organização da empresa.
2. Região: **South America (São Paulo)**.
3. Guarde a senha do banco em um gerenciador de senhas (não precisa dela no app).

## 2. Criar as tabelas e as regras de segurança

1. Menu **SQL Editor** → **New query**.
2. Cole todo o conteúdo de [`supabase/schema.sql`](../supabase/schema.sql) e clique em **Run**.
3. Deve terminar sem erro. Isso cria as tabelas, o histórico automático, as travas (ninguém apaga de verdade,
   ninguém mexe no histórico) e liga a sincronização em tempo real.

### 2b. Se o banco já tinha o sistema antigo

O `schema.sql` guarda as tabelas antigas (`abastecimentos`, `clientes`, `configuracoes`, `manutencoes`,
`maquinas`, `operadores`, `usuarios`) intactas no esquema **antigo**, fora do alcance do site. Nada é apagado.

Depois, em outra query, rode [`supabase/migrar-sistema-antigo.sql`](../supabase/migrar-sistema-antigo.sql). Ele:

- traz os clientes, com telefone, documento e cidade;
- transforma abastecimentos em despesas de **Diesel** e manutenções já feitas em despesas de **Manutenção**,
  em dois lotes que aparecem em **Importar** e podem ser desfeitos pelo administrador;
- guarda o maior horímetro já registrado como ponto de partida do primeiro serviço;
- deixa o bucket `comprovantes` privado.

No fim ele mostra uma conferência (quantos clientes, despesas e o horímetro). Rodar de novo é bloqueado.

### 2c. Atualizações do banco

Bancos criados antes de uma mudança precisam rodar o script dela, uma vez, no SQL Editor. Ficam em
[`supabase/atualizacoes/`](../supabase/atualizacoes/), com a data no nome. Todos podem rodar de novo sem problema.

- `2026-12-03-senha-provisoria.sql`: senha provisória com troca obrigatória no primeiro login, e apagar
  usuário sem erro (antes, quem já tinha excluído algo travava o **Delete user**).
- `2026-12-03-leituras-horimetro.sql`: a equipe anota o número do horímetro com a data (botão **Horímetro** no Início).
- `2026-12-14-sem-cobranca.sql`: serviço **sem cobrança** (ex.: o dono usando a máquina). Conta as horas, mas não entra em A receber nem no dinheiro. Também permite marcar um cliente para não cobrar (página Clientes).
- `2026-12-14-jurandir-sem-cobranca.sql` (opcional): passa os serviços já lançados do Jurandir para sem cobrança. Rode primeiro só o `select` e confira.
  A sugestão do próximo serviço passa a ser o número com a data mais recente, não o maior.

## 3. Fechar o cadastro público

**Authentication → Sign In / Providers**:

- **Allow new users to sign up**: **desligado**. Só o administrador cria usuários.
- Em **Email**: deixe o provedor ligado, mas **Confirm email** pode ficar desligado (os e-mails são internos,
  tipo `erica@retropainel.local`, e não recebem mensagens).

## 4. Criar a conta de administrador (você)

1. **Authentication → Users → Add user → Create new user**.
2. E-mail: `<seu-usuario>@retropainel.local` (ex.: `dono@retropainel.local`). Escolha uma senha forte.
   Marque **Auto Confirm User**.
3. No **SQL Editor**, rode (trocando o e-mail e o nome):

   ```sql
   insert into public.perfis (id, nome, papel)
   select id, 'Seu Nome', 'admin' from auth.users where email = 'dono@retropainel.local';
   ```

Se você já tem um login nesse projeto (do sistema antigo), pode usar ele mesmo: pule os itens 1 e 2 e use o seu
e-mail no comando acima. Na entrada do administrador dá para digitar o e-mail completo. Logins antigos sem linha
em `perfis` não enxergam nada no painel.

## 5. Publicar a função de administração

Ela é quem cria usuários e troca senhas. Roda no servidor do Supabase, com a chave secreta guardada lá.

**Pelo painel (mais fácil):**

1. **Edge Functions → Deploy a new function → Via Editor**.
2. Nome: `admin-usuarios` (exatamente assim).
3. Apague o exemplo, cole o conteúdo de
   [`supabase/functions/admin-usuarios/index.ts`](../supabase/functions/admin-usuarios/index.ts) e clique em **Deploy**.
4. Deixe **Verify JWT** ligado.

**Pela linha de comando (opcional):**

```powershell
npx supabase login
npx supabase link --project-ref SEU-PROJECT-REF
npx supabase functions deploy admin-usuarios
```

**Configurações da função** (Edge Functions → Secrets):

| Nome | Valor |
| --- | --- |
| `DOMINIO_LOGIN` | `retropainel.local` (o mesmo do `.env`) |
| `ORIGENS_PERMITIDAS` | endereço do site, ex.: `https://painel.suaempresa.com.br` (pode listar vários separados por vírgula; durante testes, `http://localhost:5173`) |

`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já vêm prontas; não crie nem copie essas.

## 6. Ligar o app ao projeto

1. **Project Settings → API** (ou botão **Connect**): copie a **Project URL** e a chave **anon / publishable**.
2. Na pasta do projeto, copie `.env.example` para `.env` e preencha:

   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ... (a pública)
   ```

3. `npm run dev` e abra `http://localhost:5173`.

O `.env` está no `.gitignore` e não vai para o repositório.

## 7. Primeiro acesso e equipe

1. Na tela de entrada, toque **5 vezes no logo** (ou abra o endereço com `#admin` no fim) para ver o acesso do administrador.
2. Entre com o seu usuário e senha, crie seu PIN.
3. **Administração → Novo usuário**: crie `erica` (Erica, equipe) e `amanda` (Amanda, equipe).
   O botão de gerar senha cria uma senha forte; passe para cada uma pessoalmente.
   Essa senha é **provisória**: no primeiro login a pessoa é obrigada a criar a dela (duas vezes, mínimo 8 caracteres).
4. Cada uma entra escolhendo o próprio nome, digita a senha provisória, cria a senha dela e depois um PIN de 4
   números para aquele aparelho.

Esqueceu a senha? **Administração → Senha** define uma nova senha provisória, e a pessoa troca de novo ao entrar.
Na lista, quem ainda não trocou aparece como **Senha provisória**.

### Recriar um usuário

1. **Authentication → Users** → ⋯ na linha → **Delete user**. O perfil vai junto; o que a pessoa lançou continua
   no painel, e o histórico mantém o nome dela.
2. Crie de novo em **Administração → Novo usuário**, com o mesmo usuário curto (`erica`, `amanda`). O e-mail
   real da pessoa não é necessário: o login é o usuário curto.

## Como funciona a segurança

- **Login:** usuário e senha no Supabase Auth. O PIN só destrava o app naquele aparelho; 5 PINs errados
  apagam o PIN e pedem a senha de novo. O app trava sozinho depois de 10 minutos parado.
- **Banco:** toda tabela tem RLS. Sem login, ou com usuário sem perfil ativo, não se vê nada.
- **Nada some:** excluir só esconde (lixeira). Só o administrador restaura. Apagar de verdade é bloqueado no banco.
- **Histórico:** cada criação, edição, exclusão e restauração é gravada pelo próprio banco, com o nome de quem fez.
  Ninguém, nem o administrador pelo app, consegue editar ou apagar o histórico.
- **Bloquear alguém** (Administração → Usuários → Bloquear) corta o acesso na hora, em todos os aparelhos.

## Dados antigos (julho e agosto de 2026)

Os 18 serviços da planilha antiga estão guardados em `dados-antigos/`. Para levar ao banco, escolha **um** dos jeitos:

- **Pelo app:** Importar → Serviços → escolha `dados-antigos/servicos-jul-ago-2026.csv` → confira → Importar.
  Dá para desfazer a importação inteira depois.
- **Pelo SQL Editor:** rode `dados-antigos/importar-no-banco.sql` (ele recusa rodar duas vezes).

## Cópia de segurança

Toda semana: **Administração → Cópia de segurança** → baixe Serviços, Despesas e Histórico (abrem no Excel).
O Supabase também faz backup diário do banco nos planos pagos.
