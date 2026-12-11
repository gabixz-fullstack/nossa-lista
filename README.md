# Nossa Lista — Checklist do Casal

Checklist para o casal anotar ideias e combinados, editar o que escreveram, marcar o que já fizeram e filtrar o que falta.
O site é estático (HTML, CSS e JavaScript) e guarda os itens no [Supabase](https://supabase.com).
Para ver a lista é preciso entrar com e-mail e senha.

## Como ver funcionando

- **Online:** abra o link do GitHub Pages do repositório (Settings → Pages mostra o endereço).
- **No computador:** baixe o repositório e dê dois cliques no `index.html`. Não precisa instalar nada.

## Como funciona

| Arquivo | O que faz |
| --- | --- |
| `index.html` | Estrutura da página: tela de login e lista |
| `styles.css` | Visual escuro com neon rosa e roxo |
| `app.js` | Login (Supabase Auth) e a lista: adiciona, edita, marca, filtra e remove itens |
| `config.js` | Endereço do projeto Supabase e chave publicável |
| `supabase/schema.sql` | Tabelas `items` e `members` e as regras de acesso (RLS) |

A tabela `items` tem `id`, `text` (1 a 140 caracteres), `done` e `created_at`.
A tabela `members` diz quais contas podem usar a lista.

## Segurança

- Só contas que estão em `members` conseguem ler ou mudar os itens. Isso é garantido pelo próprio banco (RLS),
  então nem quem tiver a chave de `config.js` consegue ver a lista sem entrar com uma dessas contas.
- A chave em `config.js` é a chave *publishable* do Supabase, feita para ficar no navegador.
- O cadastro aberto fica desligado: as contas são criadas pelo painel do Supabase.

## Dar acesso a uma conta nova

1. No Supabase, vá em **Authentication → Users → Add user → Create new user**, preencha e-mail e senha e marque **Auto Confirm User**.
2. No **SQL Editor**, rode:
   ```sql
   insert into public.members (user_id)
   select id from auth.users where email = 'email-da-pessoa@exemplo.com';
   ```

Para trocar a senha de alguém, use **Authentication → Users**, clique na conta e escolha a opção de alterar a senha.

## Usar outro projeto Supabase

1. Crie um projeto no Supabase e rode `supabase/schema.sql` no SQL Editor.
2. Crie as contas e libere o acesso (passo 5 do `schema.sql`).
3. Em Project Settings → API Keys, copie a URL e a chave *publishable* e troque os dois valores em `config.js`.
