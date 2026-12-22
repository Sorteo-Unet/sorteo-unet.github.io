-- El sorteo lo inicia un administrador desde el panel, a partir de sortea_en.

alter table public.sorteo_config add column sortea_en timestamptz;
update public.sorteo_config set sortea_en = '2026-12-24 15:00:00-04' where id = 1;
alter table public.sorteo_config
  alter column sortea_en set not null,
  add constraint sorteo_config_sortea_check check (sortea_en >= cierra_en);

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

  if now() < v_config.sortea_en then
    raise exception 'Todavía no es la hora del sorteo.';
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

-- Elige a todos los ganadores de una vez: o salen todos o no se guarda ninguno.
create function public.iniciar_sorteo() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_config public.sorteo_config;
  v_resultado jsonb := '[]';
begin
  if not public.es_admin() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  select * into v_config from public.sorteo_config for update;

  if exists (select 1 from public.giros) then
    raise exception 'El sorteo ya comenzó.';
  end if;

  for i in 1..v_config.num_ganadores loop
    v_resultado := v_resultado || public.girar();
  end loop;

  return v_resultado;
end;
$$;

create or replace function public.estado_sorteo() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ahora', now(),
    'abre_en', c.abre_en,
    'cierra_en', c.cierra_en,
    'sortea_en', c.sortea_en,
    'abierto', now() >= c.abre_en and now() < c.cierra_en,
    'iniciado', exists (select 1 from public.giros),
    'num_ganadores', c.num_ganadores,
    'inscritos', (select count(*) from public.inscritos where estado <> 'descalificado')
  )
  from public.sorteo_config c;
$$;

revoke execute on function public.iniciar_sorteo() from public, anon, authenticated;
grant execute on function public.iniciar_sorteo() to authenticated;
