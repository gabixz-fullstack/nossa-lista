# Nossa Lista — Checklist do Casal

Checklist para o casal anotar ideias e combinados, editar o que escreveram, marcar o que já fizeram e filtrar o que falta.
O site é estático (HTML, CSS e JavaScript) e guarda os itens no [Supabase](https://supabase.com).

## Como ver funcionando

- **Online:** abra o link do GitHub Pages do repositório (Settings → Pages mostra o endereço).
- **No computador:** baixe o repositório e dê dois cliques no `index.html`. Não precisa instalar nada.

## Como funciona

| Arquivo | O que faz |
| --- | --- |
| `index.html` | Estrutura da página |
| `styles.css` | Visual escuro com neon rosa e roxo |
| `app.js` | Lista, adiciona, edita, marca, filtra e remove itens usando o `supabase-js` |
| `config.js` | Endereço do projeto Supabase e chave publicável |
| `supabase/schema.sql` | Tabela `items` e regras de acesso (RLS) |

A tabela `items` tem `id`, `text` (1 a 140 caracteres), `done` e `created_at`.

## Observação sobre acesso

Esta é uma versão de teste **sem login**: quem tiver o link pode ler e editar a lista.
A chave em `config.js` é a chave *publishable* do Supabase, feita para ficar no navegador;
o que ela pode fazer é definido pelas políticas em `supabase/schema.sql`.
Para uma versão de verdade, o próximo passo é ativar o login do Supabase Auth e limitar as políticas a cada usuário.

## Usar outro projeto Supabase

1. Crie um projeto no Supabase e rode `supabase/schema.sql` no SQL Editor.
2. Em Project Settings → API Keys, copie a URL e a chave *publishable*.
3. Troque os dois valores em `config.js`.
