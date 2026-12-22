-- Sorteo CEIE UNET: inscripciones, administradores y giros de la ruleta.

create table public.sorteo_config (
  id smallint primary key default 1 check (id = 1),
  abre_en timestamptz not null,
  cierra_en timestamptz not null,
  num_ganadores smallint not null default 3 check (num_ganadores > 0),
  check (cierra_en > abre_en)
);

insert into public.sorteo_config (abre_en, cierra_en)
values ('2026-12-22 00:00:00-04', '2026-12-24 12:00:00-04');

-- Los correos se agregan desde el SQL Editor, nunca en este repo publico.
create table public.admins (
  correo text primary key check (correo = lower(trim(correo)))
);

create table public.inscritos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id),
  correo text not null,
  nombre text not null check (char_length(nombre) between 2 and 60),
  apellido text not null check (char_length(apellido) between 2 and 60),
  cedula text not null check (cedula ~ '^[0-9]{6,9}$'),
  carrera text not null check (char_length(carrera) between 3 and 80),
  semestre smallint not null check (semestre between 1 and 12),
  instagram text not null check (instagram ~ '^[a-z0-9._]{1,30}$'),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'valido', 'descalificado')),
  motivo text,
  acepto_datos_en timestamptz not null default now(),
  creado_en timestamptz not null default now(),
  constraint inscritos_user_unico unique (user_id),
  constraint inscritos_correo_unico unique (correo),
  constraint inscritos_cedula_unica unique (cedula),
  constraint inscritos_instagram_unico unique (instagram)
);

create table public.giros (
  id bigint generated always as identity primary key,
  puesto smallint not null,
  inscrito_id uuid not null unique references public.inscritos (id),
  participantes integer not null,
  creado_en timestamptz not null default now(),
  creado_por uuid not null,
  anulado_en timestamptz,
  anulado_por uuid,
  anulado_motivo text
);

create unique index giros_puesto_vigente on public.giros (puesto) where anulado_en is null;

create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from auth.users u
    join public.admins a on a.correo = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;

create function public.estado_sorteo() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ahora', now(),
    'abre_en', c.abre_en,
    'cierra_en', c.cierra_en,
    'abierto', now() >= c.abre_en and now() < c.cierra_en,
    'inscritos', (select count(*) from public.inscritos where estado <> 'descalificado')
  )
  from public.sorteo_config c;
$$;

create function public.registrarse(
  p_nombre text,
  p_apellido text,
  p_cedula text,
  p_carrera text,
  p_semestre integer,
  p_instagram text,
  p_acepta_datos boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_correo text;
  v_id uuid;
  v_restriccion text;
begin
  select lower(email) into v_correo
  from auth.users
  where id = auth.uid() and email_confirmed_at is not null;

  if v_correo is null then
    raise exception 'Debes iniciar sesión para registrarte.';
  elsif split_part(v_correo, '@', 2) <> 'unet.edu.ve' then
    raise exception 'Debes usar tu correo institucional @unet.edu.ve.';
  elsif p_acepta_datos is not true then
    raise exception 'Debes aceptar el uso de tus datos para participar.';
  elsif not exists (
    select 1 from public.sorteo_config where now() >= abre_en and now() < cierra_en
  ) then
    raise exception 'El registro está cerrado.';
  end if;

  insert into public.inscritos (user_id, correo, nombre, apellido, cedula, carrera, semestre, instagram)
  values (
    auth.uid(),
    v_correo,
    trim(p_nombre),
    trim(p_apellido),
    regexp_replace(p_cedula, '[^0-9]', '', 'g'),
    trim(p_carrera),
    p_semestre,
    lower(ltrim(trim(p_instagram), '@'))
  )
  returning id into v_id;

  return v_id;
exception
  when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    raise exception '%', case v_restriccion
      when 'inscritos_cedula_unica' then 'Esa cédula ya está registrada.'
      when 'inscritos_instagram_unico' then 'Ese usuario de Instagram ya está registrado.'
      else 'Ya estás registrado en el sorteo.'
    end;
  when check_violation or not_null_violation or numeric_value_out_of_range then
    raise exception 'Revisa los datos: hay un campo vacío o con formato incorrecto.';
end;
$$;

create function public.moderar(p_inscrito uuid, p_estado text, p_motivo text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  perform 1 from public.sorteo_config for update;

  if p_estado <> 'descalificado' and exists (
    select 1 from public.giros where inscrito_id = p_inscrito and anulado_en is not null
  ) then
    raise exception 'Su giro ya fue anulado; no puede volver al sorteo.';
  end if;

  update public.inscritos
  set estado = p_estado, motivo = nullif(trim(p_motivo), '')
  where id = p_inscrito;

  if not found then
    raise exception 'El inscrito no existe.';
  end if;

  if p_estado = 'descalificado' then
    update public.giros
    set anulado_en = now(), anulado_por = auth.uid(), anulado_motivo = nullif(trim(p_motivo), '')
    where inscrito_id = p_inscrito and anulado_en is null;
  end if;
end;
$$;

create function public.participantes_ruleta() returns table (id uuid, nombre text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  return query
  select i.id, i.nombre || ' ' || left(i.apellido, 1) || '.'
  from public.inscritos i
  where i.estado <> 'descalificado'
    and not exists (select 1 from public.giros g where g.inscrito_id = i.id)
  order by i.creado_en;
end;
$$;

create function public.girar() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_config public.sorteo_config;
  v_puesto smallint;
  v_total integer;
  v_ganador public.inscritos;
begin
  if not public.es_admin() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  -- El bloqueo evita que dos administradores giren a la vez.
  select * into v_config from public.sorteo_config for update;

  if now() < v_config.cierra_en then
    raise exception 'El sorteo se habilita cuando cierre el registro.';
  end if;

  select min(p) into v_puesto
  from generate_series(1, v_config.num_ganadores) p
  where not exists (select 1 from public.giros g where g.puesto = p and g.anulado_en is null);

  if v_puesto is null then
    raise exception 'Ya están elegidos todos los ganadores.';
  end if;

  select count(*) into v_total
  from public.inscritos i
  where i.estado <> 'descalificado'
    and not exists (select 1 from public.giros g where g.inscrito_id = i.id);

  -- gen_random_uuid() usa el generador criptografico de Postgres.
  select i.* into v_ganador
  from public.inscritos i
  where i.estado <> 'descalificado'
    and not exists (select 1 from public.giros g where g.inscrito_id = i.id)
  order by gen_random_uuid()
  limit 1;

  if v_ganador.id is null then
    raise exception 'No quedan participantes disponibles.';
  end if;

  insert into public.giros (puesto, inscrito_id, participantes, creado_por)
  values (v_puesto, v_ganador.id, v_total, auth.uid());

  return jsonb_build_object(
    'puesto', v_puesto,
    'inscrito_id', v_ganador.id,
    'nombre', v_ganador.nombre || ' ' || left(v_ganador.apellido, 1) || '.',
    'participantes', v_total
  );
end;
$$;

create function public.ganadores() returns table (puesto smallint, nombre text, sorteado_en timestamptz)
language sql stable security definer set search_path = '' as $$
  select g.puesto, i.nombre || ' ' || left(i.apellido, 1) || '.', g.creado_en
  from public.giros g
  join public.inscritos i on i.id = g.inscrito_id
  where g.anulado_en is null
  order by g.puesto;
$$;

alter table public.sorteo_config enable row level security;
alter table public.admins enable row level security;
alter table public.inscritos enable row level security;
alter table public.giros enable row level security;

revoke all on public.sorteo_config, public.admins, public.inscritos, public.giros from anon, authenticated;
grant select on public.inscritos, public.giros to authenticated;

create policy "Cada quien ve su registro y los admins ven todos"
on public.inscritos for select to authenticated
using (user_id = (select auth.uid()) or (select public.es_admin()));

create policy "Solo los admins ven los giros"
on public.giros for select to authenticated
using ((select public.es_admin()));

revoke execute on function
  public.es_admin(),
  public.estado_sorteo(),
  public.registrarse(text, text, text, text, integer, text, boolean),
  public.moderar(uuid, text, text),
  public.participantes_ruleta(),
  public.girar(),
  public.ganadores()
from public, anon, authenticated;

grant execute on function public.estado_sorteo(), public.ganadores() to anon, authenticated;
grant execute on function
  public.es_admin(),
  public.registrarse(text, text, text, text, integer, text, boolean),
  public.moderar(uuid, text, text),
  public.participantes_ruleta(),
  public.girar()
to authenticated;

-- Lista en vivo del panel; Realtime respeta las politicas de arriba.
alter publication supabase_realtime add table public.inscritos;
