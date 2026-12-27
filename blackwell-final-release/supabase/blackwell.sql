-- Run once in the SQL Editor of your own Supabase project.
-- The game snapshot is authoritative JSONB; the ledger and revisions are
-- relational and append-only. Only the trusted server can write.
begin;
create table if not exists public.bw_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  account_identifier text unique not null default ('BW-' || upper(replace(gen_random_uuid()::text,'-',''))),
  created_at timestamptz not null default now()
);
create table if not exists public.bw_games (
  user_id uuid primary key references public.bw_profiles(user_id) on delete cascade,
  company_id uuid not null default gen_random_uuid(),
  state jsonb not null check (jsonb_typeof(state)='object'),
  revision bigint not null default 0,
  last_tick_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  origin text not null default 'server' check (origin in ('server','legacy'))
);
create table if not exists public.bw_ledger (
  user_id uuid not null references public.bw_profiles(user_id) on delete cascade,
  company_id uuid not null,
  tx_id bigint not null,
  entry jsonb not null,
  recorded_at timestamptz not null default now(),
  primary key(user_id,company_id,tx_id)
);
create table if not exists public.bw_archives (
  user_id uuid not null references public.bw_profiles(user_id) on delete cascade,
  company_id uuid not null,
  state jsonb not null,
  archived_at timestamptz not null default now(),
  primary key(user_id,company_id)
);
create table if not exists public.bw_requests (
  user_id uuid not null references public.bw_profiles(user_id) on delete cascade,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  primary key(user_id,request_id)
);
alter table public.bw_profiles enable row level security;
alter table public.bw_games enable row level security;
alter table public.bw_ledger enable row level security;
alter table public.bw_archives enable row level security;
alter table public.bw_requests enable row level security;
revoke all on public.bw_profiles,public.bw_games,public.bw_ledger,public.bw_archives,public.bw_requests from anon,authenticated;
grant select on public.bw_profiles,public.bw_games,public.bw_ledger,public.bw_archives to authenticated;
grant all on public.bw_profiles,public.bw_games,public.bw_ledger,public.bw_archives,public.bw_requests to service_role;
drop policy if exists bw_own_profiles on public.bw_profiles;
create policy bw_own_profiles on public.bw_profiles for select to authenticated using (auth.uid()=user_id);
drop policy if exists bw_own_games on public.bw_games;
create policy bw_own_games on public.bw_games for select to authenticated using (auth.uid()=user_id);
drop policy if exists bw_own_ledger on public.bw_ledger;
create policy bw_own_ledger on public.bw_ledger for select to authenticated using (auth.uid()=user_id);
drop policy if exists bw_own_archives on public.bw_archives;
create policy bw_own_archives on public.bw_archives for select to authenticated using (auth.uid()=user_id);

create or replace function public.bw_initialize(p_user uuid,p_state jsonb,p_origin text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare g public.bw_games%rowtype;
begin
  insert into public.bw_profiles(user_id) values(p_user) on conflict do nothing;
  insert into public.bw_games(user_id,state,origin) values(p_user,p_state,p_origin) on conflict(user_id) do nothing;
  select * into strict g from public.bw_games where user_id=p_user for update;
  insert into public.bw_ledger(user_id,company_id,tx_id,entry)
    select p_user,g.company_id,(x.entry->>'id')::bigint,x.entry from jsonb_array_elements(g.state->'transactions') as x(entry)
    on conflict do nothing;
  return jsonb_build_object('state',g.state,'revision',g.revision);
end $$;

create or replace function public.bw_commit(p_user uuid,p_revision bigint,p_request uuid,p_state jsonb,p_restart boolean,p_tick_ms integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare g public.bw_games%rowtype;
declare old_count integer;
begin
  select * into strict g from public.bw_games where user_id=p_user for update;
  if exists(select 1 from public.bw_requests where user_id=p_user and request_id=p_request) then
    return jsonb_build_object('state',g.state,'revision',g.revision,'duplicate',true);
  end if;
  if g.revision<>p_revision then
    return jsonb_build_object('state',g.state,'revision',g.revision,'conflict',true);
  end if;
  if p_tick_ms>0 and clock_timestamp()<g.last_tick_at+(p_tick_ms*interval '1 millisecond') then
    return jsonb_build_object('state',g.state,'revision',g.revision,'rateLimited',true);
  end if;
  if p_restart then
    insert into public.bw_archives(user_id,company_id,state) values(p_user,g.company_id,g.state);
    g.company_id:=pg_catalog.gen_random_uuid();
    g.origin:='server';
    old_count:=0;
  else
    old_count:=jsonb_array_length(g.state->'transactions');
    if jsonb_array_length(p_state->'transactions')<old_count or exists(
      select 1 from jsonb_array_elements(g.state->'transactions') with ordinality as old(entry,idx)
      where old.entry is distinct from (p_state->'transactions'->((old.idx-1)::integer))
    ) then raise exception 'Ledger history cannot be changed'; end if;
  end if;
  insert into public.bw_ledger(user_id,company_id,tx_id,entry)
    select p_user,g.company_id,(x.entry->>'id')::bigint,x.entry
    from jsonb_array_elements(p_state->'transactions') with ordinality as x(entry,idx)
    where x.idx>old_count;
  insert into public.bw_requests(user_id,request_id) values(p_user,p_request);
  update public.bw_games set state=p_state,company_id=g.company_id,origin=g.origin,revision=revision+1,
    last_tick_at=case when p_tick_ms>0 or p_restart then clock_timestamp() else last_tick_at end,updated_at=clock_timestamp()
    where user_id=p_user returning * into g;
  return jsonb_build_object('state',g.state,'revision',g.revision);
end $$;
revoke all on function public.bw_initialize(uuid,jsonb,text) from public,anon,authenticated;
revoke all on function public.bw_commit(uuid,bigint,uuid,jsonb,boolean,integer) from public,anon,authenticated;
grant execute on function public.bw_initialize(uuid,jsonb,text) to service_role;
grant execute on function public.bw_commit(uuid,bigint,uuid,jsonb,boolean,integer) to service_role;
commit;
