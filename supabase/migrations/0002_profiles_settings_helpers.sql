-- ============================================================================
-- 0002: profiles, settings (singleton) e funções auxiliares de RLS
-- ============================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role user_role not null default 'vendedor',
  phone text,
  avatar_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Perfil de aplicação para cada usuário do Supabase Auth. Único ponto de verdade do papel (role) usado pelas policies de RLS. Equipe fixa de 4 usuários — sem hierarquia de times.';

-- Cria automaticamente um profile (papel padrão: vendedor) ao criar um usuário
-- no Supabase Auth. O admin ajusta o papel real depois via painel/admin screen.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Configurações globais do CRM (single-tenant: uma única linha).
create table public.settings (
  id boolean primary key default true constraint settings_singleton check (id),
  restrict_deals_by_owner boolean not null default false,
  company_name text not null default 'Antena1 Tecnologia',
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id)
);

comment on table public.settings is
  'Linha única de configuração global. restrict_deals_by_owner desligado por padrão: equipe pequena, todos veem todo o funil (seção 3 do briefing).';

insert into public.settings (id) values (true);

-- --- Funções auxiliares usadas nas policies de RLS (0011_rls_policies.sql) --

create function public.current_profile_role()
returns user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and active = true;
$$;

create function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active = true);
$$;

create function public.is_admin_gestor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_profile_role() = 'admin_gestor';
$$;

create function public.is_admin_or_vendedor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_profile_role() in ('admin_gestor', 'vendedor');
$$;

-- Mantém updated_at sempre atualizado — reaproveitada em todas as tabelas.
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();
