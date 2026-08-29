-- =====================================================================
-- FLIGHT WATCH — CONFIGURACIÓN INICIAL COMPLETA DE SUPABASE
-- Ejecutar UNA SOLA VEZ en: Supabase Dashboard → SQL Editor → New query
-- =====================================================================
--
-- PASO ÚNICO DE CONFIGURACIÓN INICIAL (fuera de este SQL):
-- 1. Crear el primer usuario administrador manualmente desde:
--    Supabase Dashboard → Authentication → Add user (email + password).
-- 2. Ejecutar este script completo en el SQL Editor.
-- 3. El trigger creará automáticamente su fila en `profiles` con rol 'staff'.
-- 4. Elevar manualmente a ese primer usuario a 'admin' ejecutando UNA VEZ:
--
--      update public.profiles set role = 'admin' where id =
--        (select id from auth.users where email = 'CORREO_DEL_ADMIN@EJEMPLO.COM');
--
-- A partir de ahí, todos los demás usuarios se crean desde /admin/users
-- en la aplicación (sin volver a tocar el SQL Editor ni el Dashboard).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. EXTENSIONES
-- ---------------------------------------------------------------------
create extension if not exists pgcrypto;


-- ---------------------------------------------------------------------
-- 2. FUNCIÓN GENÉRICA updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ---------------------------------------------------------------------
-- 3. TABLA profiles (1:1 con auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 4. TRIGGER: creación automática de profile al registrarse un usuario
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'staff'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- 5. FUNCIÓN AUXILIAR is_admin() — evita recursión infinita en RLS
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;


-- ---------------------------------------------------------------------
-- 6. TABLAS DE CATÁLOGO Y OPERACIÓN
-- ---------------------------------------------------------------------

create table if not exists public.aircraft (
  id uuid primary key default gen_random_uuid(),
  registration text not null unique,
  designator text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_aircraft_updated_at on public.aircraft;
create trigger trg_aircraft_updated_at
  before update on public.aircraft
  for each row execute function public.set_updated_at();


create table if not exists public.operation_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);


create table if not exists public.flights (
  id uuid primary key default gen_random_uuid(),
  aircraft_id uuid not null references public.aircraft(id) on delete restrict,
  flight_number text not null,
  origin text not null,
  destination text not null,
  scheduled_departure_at timestamptz not null,
  scheduled_arrival_at timestamptz not null,
  boarding_scheduled_at timestamptz not null,
  flight_type text not null default 'REGULAR'
    check (flight_type in ('REGULAR', 'ESPECIAL', 'UBICACION', 'CHARTER')),
  operation_type_id uuid references public.operation_types(id) on delete set null,
  estimated_passengers integer,
  status text not null default 'planned'
    check (status in ('planned', 'boarding', 'in_progress', 'completed', 'cancelled')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_flights_aircraft on public.flights(aircraft_id);
create index if not exists idx_flights_departure on public.flights(scheduled_departure_at);

drop trigger if exists trg_flights_updated_at on public.flights;
create trigger trg_flights_updated_at
  before update on public.flights
  for each row execute function public.set_updated_at();

-- boarding_scheduled_at siempre coherente con scheduled_departure_at - 30 min,
-- calculado en la base de datos para evitar inconsistencias con el frontend.
create or replace function public.compute_boarding_scheduled_at()
returns trigger
language plpgsql
as $$
begin
  new.boarding_scheduled_at = new.scheduled_departure_at - interval '30 minutes';
  return new;
end;
$$;

drop trigger if exists trg_flights_boarding on public.flights;
create trigger trg_flights_boarding
  before insert or update of scheduled_departure_at on public.flights
  for each row execute function public.compute_boarding_scheduled_at();


create table if not exists public.flight_operations (
  id uuid primary key default gen_random_uuid(),
  flight_id uuid not null unique references public.flights(id) on delete cascade,
  actual_boarding_at timestamptz,
  off_blocks_at timestamptz,
  takeoff_at timestamptz,
  landing_at timestamptz,
  on_blocks_at timestamptz,
  arrival_fuel_kg numeric,
  required_fuel_kg numeric,
  total_fuel_kg numeric,
  extra_trip boolean not null default false,
  extra_information text,
  notes text,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_flight_operations_updated_at on public.flight_operations;
create trigger trg_flight_operations_updated_at
  before update on public.flight_operations
  for each row execute function public.set_updated_at();


create table if not exists public.crew_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_crew_members_updated_at on public.crew_members;
create trigger trg_crew_members_updated_at
  before update on public.crew_members
  for each row execute function public.set_updated_at();


create table if not exists public.flight_crew_assignments (
  id uuid primary key default gen_random_uuid(),
  flight_id uuid not null references public.flights(id) on delete cascade,
  crew_member_id uuid not null references public.crew_members(id) on delete cascade,
  crew_role text not null check (crew_role in ('PIC', 'SIC', 'TCP', 'SP', 'DH', 'EXTRATRIP')),
  created_at timestamptz not null default now()
);
create index if not exists idx_fca_flight on public.flight_crew_assignments(flight_id);


create table if not exists public.crew_rotations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text not null default '#33d9d9',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_crew_rotations_updated_at on public.crew_rotations;
create trigger trg_crew_rotations_updated_at
  before update on public.crew_rotations
  for each row execute function public.set_updated_at();


create table if not exists public.crew_rotation_flights (
  id uuid primary key default gen_random_uuid(),
  crew_rotation_id uuid not null references public.crew_rotations(id) on delete cascade,
  flight_id uuid not null references public.flights(id) on delete cascade,
  sequence_order integer not null,
  unique (crew_rotation_id, flight_id)
);
create index if not exists idx_crf_rotation on public.crew_rotation_flights(crew_rotation_id);


create table if not exists public.aircraft_operations (
  id uuid primary key default gen_random_uuid(),
  aircraft_id uuid not null references public.aircraft(id) on delete cascade,
  operation_type_id uuid not null references public.operation_types(id) on delete restrict,
  start_at timestamptz not null,
  end_at timestamptz not null,
  location text,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);
create index if not exists idx_ao_aircraft on public.aircraft_operations(aircraft_id);
create index if not exists idx_ao_start on public.aircraft_operations(start_at);

drop trigger if exists trg_aircraft_operations_updated_at on public.aircraft_operations;
create trigger trg_aircraft_operations_updated_at
  before update on public.aircraft_operations
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 7. PROTECCIÓN DEL CAMPO role EN profiles
-- Un usuario no-admin no puede cambiar su propio `role`, ni el de nadie,
-- vía UPDATE directo (aunque RLS lo permitiera para otras columnas).
-- ---------------------------------------------------------------------
create or replace function public.prevent_role_self_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if not public.is_admin() then
      raise exception 'No tienes permiso para cambiar el rol.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_self_change on public.profiles;
create trigger trg_prevent_role_self_change
  before update on public.profiles
  for each row execute function public.prevent_role_self_change();


-- ---------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY — activar en todas las tablas
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.aircraft enable row level security;
alter table public.operation_types enable row level security;
alter table public.flights enable row level security;
alter table public.flight_operations enable row level security;
alter table public.crew_members enable row level security;
alter table public.flight_crew_assignments enable row level security;
alter table public.crew_rotations enable row level security;
alter table public.crew_rotation_flights enable row level security;
alter table public.aircraft_operations enable row level security;


-- ---- profiles -----------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Inserción: la realiza el trigger handle_new_user (security definer),
-- por lo que no se requiere una policy de insert para usuarios normales.
drop policy if exists "profiles_insert_admin_only" on public.profiles;
create policy "profiles_insert_admin_only"
  on public.profiles for insert
  with check (public.is_admin());


-- ---- aircraft -------------------------------------------------------
drop policy if exists "aircraft_select_authenticated" on public.aircraft;
create policy "aircraft_select_authenticated"
  on public.aircraft for select
  using (auth.uid() is not null);

drop policy if exists "aircraft_write_admin_only" on public.aircraft;
create policy "aircraft_write_admin_only"
  on public.aircraft for all
  using (public.is_admin())
  with check (public.is_admin());


-- ---- operation_types --------------------------------------------------
drop policy if exists "operation_types_select_authenticated" on public.operation_types;
create policy "operation_types_select_authenticated"
  on public.operation_types for select
  using (auth.uid() is not null);

drop policy if exists "operation_types_write_admin_only" on public.operation_types;
create policy "operation_types_write_admin_only"
  on public.operation_types for all
  using (public.is_admin())
  with check (public.is_admin());


-- ---- flights ----------------------------------------------------------
drop policy if exists "flights_select_authenticated" on public.flights;
create policy "flights_select_authenticated"
  on public.flights for select
  using (auth.uid() is not null);

drop policy if exists "flights_write_admin_only" on public.flights;
create policy "flights_write_admin_only"
  on public.flights for insert
  with check (public.is_admin());

drop policy if exists "flights_update_admin_only" on public.flights;
create policy "flights_update_admin_only"
  on public.flights for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "flights_delete_admin_only" on public.flights;
create policy "flights_delete_admin_only"
  on public.flights for delete
  using (public.is_admin());


-- ---- flight_operations --------------------------------------------------
-- admin y staff pueden leer, crear y actualizar datos operacionales reales.
drop policy if exists "flight_operations_select_authenticated" on public.flight_operations;
create policy "flight_operations_select_authenticated"
  on public.flight_operations for select
  using (auth.uid() is not null);

drop policy if exists "flight_operations_insert_authenticated" on public.flight_operations;
create policy "flight_operations_insert_authenticated"
  on public.flight_operations for insert
  with check (auth.uid() is not null);

drop policy if exists "flight_operations_update_authenticated" on public.flight_operations;
create policy "flight_operations_update_authenticated"
  on public.flight_operations for update
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

drop policy if exists "flight_operations_delete_admin_only" on public.flight_operations;
create policy "flight_operations_delete_admin_only"
  on public.flight_operations for delete
  using (public.is_admin());


-- ---- crew_members --------------------------------------------------------
drop policy if exists "crew_members_select_authenticated" on public.crew_members;
create policy "crew_members_select_authenticated"
  on public.crew_members for select
  using (auth.uid() is not null);

drop policy if exists "crew_members_write_admin_only" on public.crew_members;
create policy "crew_members_write_admin_only"
  on public.crew_members for all
  using (public.is_admin())
  with check (public.is_admin());


-- ---- flight_crew_assignments ----------------------------------------------
drop policy if exists "fca_select_authenticated" on public.flight_crew_assignments;
create policy "fca_select_authenticated"
  on public.flight_crew_assignments for select
  using (auth.uid() is not null);

drop policy if exists "fca_write_admin_only" on public.flight_crew_assignments;
create policy "fca_write_admin_only"
  on public.flight_crew_assignments for all
  using (public.is_admin())
  with check (public.is_admin());


-- ---- crew_rotations -----------------------------------------------------
drop policy if exists "crew_rotations_select_authenticated" on public.crew_rotations;
create policy "crew_rotations_select_authenticated"
  on public.crew_rotations for select
  using (auth.uid() is not null);

drop policy if exists "crew_rotations_write_admin_only" on public.crew_rotations;
create policy "crew_rotations_write_admin_only"
  on public.crew_rotations for all
  using (public.is_admin())
  with check (public.is_admin());


-- ---- crew_rotation_flights ------------------------------------------------
drop policy if exists "crf_select_authenticated" on public.crew_rotation_flights;
create policy "crf_select_authenticated"
  on public.crew_rotation_flights for select
  using (auth.uid() is not null);

drop policy if exists "crf_write_admin_only" on public.crew_rotation_flights;
create policy "crf_write_admin_only"
  on public.crew_rotation_flights for all
  using (public.is_admin())
  with check (public.is_admin());


-- ---- aircraft_operations --------------------------------------------------
drop policy if exists "aircraft_operations_select_authenticated" on public.aircraft_operations;
create policy "aircraft_operations_select_authenticated"
  on public.aircraft_operations for select
  using (auth.uid() is not null);

drop policy if exists "aircraft_operations_write_admin_only" on public.aircraft_operations;
create policy "aircraft_operations_write_admin_only"
  on public.aircraft_operations for all
  using (public.is_admin())
  with check (public.is_admin());


-- ---------------------------------------------------------------------
-- 9. DATOS INICIALES MÍNIMOS
-- ---------------------------------------------------------------------
insert into public.operation_types (name, description) values
  ('Pernocte', 'La aeronave permanece en tierra durante la noche'),
  ('Parqueo', 'Aeronave estacionada entre operaciones'),
  ('Mantenimiento', 'Aeronave en mantenimiento programado o no programado'),
  ('Reserva', 'Aeronave en reserva operacional')
on conflict (name) do nothing;

-- =====================================================================
-- FIN DEL SCRIPT — listo para ejecutar una sola vez.
-- =====================================================================
