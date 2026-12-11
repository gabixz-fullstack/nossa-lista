-- Banco da checklist do casal.
-- Rode no SQL Editor do Supabase para recriar tudo em outro projeto.

-- 1) Itens da lista
create table public.items (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(btrim(text)) between 1 and 140),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.items is 'Itens da checklist do casal.';

-- 2) Quem pode usar a lista (as contas de vocês dois)
create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.members is 'Contas com acesso à lista.';

alter table public.members enable row level security;

create policy "Membro vê o próprio cadastro" on public.members
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.members from anon, authenticated;
grant select on public.members to authenticated;

-- 3) Função de apoio: a pessoa logada está na lista de membros?
create or replace function public.is_member()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.members m where m.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

-- 4) Só membros logados leem e mexem nos itens
alter table public.items enable row level security;

create policy "Membros leem a lista" on public.items
  for select to authenticated using ((select public.is_member()));
create policy "Membros adicionam itens" on public.items
  for insert to authenticated with check ((select public.is_member()));
create policy "Membros editam itens" on public.items
  for update to authenticated using ((select public.is_member())) with check ((select public.is_member()));
create policy "Membros removem itens" on public.items
  for delete to authenticated using ((select public.is_member()));

revoke all on public.items from anon;
grant select, insert, update, delete on public.items to authenticated;

-- 5) Depois de criar as contas em Authentication → Users → Add user
--    (com "Auto Confirm User" marcado), libere o acesso delas:
--
--    insert into public.members (user_id) select id from auth.users;
--
--    E desligue o cadastro aberto em Authentication → Sign In / Providers
--    → "Allow new users to sign up".
