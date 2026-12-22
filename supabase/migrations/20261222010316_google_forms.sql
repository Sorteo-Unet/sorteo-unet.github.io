-- Los registros llegan desde Google Forms por medio de un script, no desde una sesion web.

-- Las columnas del registro anterior se conservan sin uso; "nombre" guarda el nombre completo.
revoke execute on function public.registrarse(text, text, text, text, integer, text, boolean)
from public, anon, authenticated;

alter table public.inscritos
  alter column user_id drop not null,
  alter column apellido drop not null,
  alter column cedula drop not null,
  alter column semestre drop not null,
  alter column acepto_datos_en drop not null,
  alter column acepto_datos_en drop default,
  add column respuesta_id text not null constraint inscritos_respuesta_unica unique,
  add column enviado_en timestamptz not null;

alter policy "Cada quien ve su registro y los admins ven todos" on public.inscritos
using ((select public.es_admin()));

alter policy "Cada quien ve su registro y los admins ven todos" on public.inscritos
rename to "Solo los admins ven los inscritos";

-- Solo se guarda el hash; el token vive en las propiedades del script de Google.
alter table public.sorteo_config add column token_formulario_hash text;

create table public.rechazos (
  respuesta_id text primary key,
  correo text,
  nombre text,
  instagram text,
  motivo text not null,
  enviado_en timestamptz,
  creado_en timestamptz not null default now(),
  resuelto_en timestamptz
);

alter table public.rechazos enable row level security;
revoke all on public.rechazos from anon, authenticated;
grant select on public.rechazos to authenticated;

create policy "Solo los admins ven los rechazos"
on public.rechazos for select to authenticated
using ((select public.es_admin()));

create function public.registrar_formulario(
  p_token text,
  p_respuesta_id text,
  p_enviado_en timestamptz,
  p_correo text,
  p_nombre text,
  p_carrera text,
  p_instagram text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_config public.sorteo_config;
  v_correo text := lower(trim(p_correo));
  v_motivo text;
  v_restriccion text;
begin
  -- Comparte el bloqueo con girar(): nadie entra mientras se sortea.
  select * into v_config from public.sorteo_config for share;

  if encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
     is distinct from v_config.token_formulario_hash then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  if exists (select 1 from public.inscritos where respuesta_id = p_respuesta_id) then
    return jsonb_build_object('ok', true);
  end if;

  if split_part(coalesce(v_correo, ''), '@', 2) <> 'unet.edu.ve' then
    v_motivo := 'El correo no es @unet.edu.ve.';
  elsif p_enviado_en is null or p_enviado_en < v_config.abre_en or p_enviado_en >= v_config.cierra_en then
    v_motivo := 'Se envió fuera del plazo de registro.';
  elsif exists (select 1 from public.giros) then
    v_motivo := 'Llegó cuando el sorteo ya había comenzado.';
  else
    begin
      insert into public.inscritos (respuesta_id, enviado_en, correo, nombre, carrera, instagram)
      values (
        p_respuesta_id,
        p_enviado_en,
        v_correo,
        left(regexp_replace(trim(p_nombre), '\s+', ' ', 'g'), 60),
        trim(p_carrera),
        lower(ltrim(trim(p_instagram), '@'))
      );
      update public.rechazos set resuelto_en = now() where respuesta_id = p_respuesta_id;
      return jsonb_build_object('ok', true);
    exception
      when unique_violation then
        get stacked diagnostics v_restriccion = constraint_name;
        v_motivo := case v_restriccion
          when 'inscritos_instagram_unico' then 'El usuario de Instagram ya estaba registrado.'
          when 'inscritos_correo_unico' then 'El correo ya estaba registrado.'
          else 'La respuesta ya estaba registrada.'
        end;
      when check_violation or not_null_violation then
        v_motivo := 'Hay un dato vacío o con formato incorrecto.';
    end;
  end if;

  insert into public.rechazos (respuesta_id, correo, nombre, instagram, motivo, enviado_en)
  values (p_respuesta_id, v_correo, p_nombre, p_instagram, v_motivo, p_enviado_en)
  on conflict (respuesta_id) do update set motivo = excluded.motivo;

  return jsonb_build_object('ok', false, 'motivo', v_motivo);
end;
$$;

-- "Ana Maria Perez" se muestra en publico como "Ana M."
create function public.nombre_publico(p_nombre text) returns text
language sql immutable set search_path = '' as $$
  select split_part(p_nombre, ' ', 1) || coalesce(' ' || nullif(left(split_part(p_nombre, ' ', 2), 1), '') || '.', '');
$$;

create or replace function public.participantes_ruleta() returns table (id uuid, nombre text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  return query
  select i.id, public.nombre_publico(i.nombre)
  from public.inscritos i
  where i.estado <> 'descalificado'
    and not exists (select 1 from public.giros g where g.inscrito_id = i.id)
  order by i.creado_en;
end;
$$;

create or replace function public.girar() returns jsonb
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
    'nombre', public.nombre_publico(v_ganador.nombre),
    'participantes', v_total
  );
end;
$$;

create or replace function public.ganadores() returns table (puesto smallint, nombre text, sorteado_en timestamptz)
language sql stable security definer set search_path = '' as $$
  select g.puesto, public.nombre_publico(i.nombre), g.creado_en
  from public.giros g
  join public.inscritos i on i.id = g.inscrito_id
  where g.anulado_en is null
  order by g.puesto;
$$;

revoke execute on function
  public.nombre_publico(text),
  public.registrar_formulario(text, text, timestamptz, text, text, text, text)
from public, anon, authenticated;

-- El script usa la clave publica; lo que autoriza el registro es el token.
grant execute on function
  public.registrar_formulario(text, text, timestamptz, text, text, text, text)
to anon;
