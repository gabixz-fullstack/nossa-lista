-- Tabela da checklist do casal.
-- Rode no SQL Editor do Supabase para recriar o banco em outro projeto.

create table public.items (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(btrim(text)) between 1 and 140),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.items is 'Itens da checklist do casal (teste, sem login).';

alter table public.items enable row level security;

-- Versão de teste, sem senha: quem tiver o link do site pode ler e editar.
-- Para colocar login, troque "using (true)" por uma regra com auth.uid().
create policy "Leitura aberta (teste)" on public.items for select to anon, authenticated using (true);
create policy "Inserir aberto (teste)" on public.items for insert to anon, authenticated with check (true);
create policy "Atualizar aberto (teste)" on public.items for update to anon, authenticated using (true) with check (true);
create policy "Remover aberto (teste)" on public.items for delete to anon, authenticated using (true);

grant select, insert, update, delete on public.items to anon, authenticated;
