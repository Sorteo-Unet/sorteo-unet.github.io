-- Cuatro ganadores, y el correo sale a partir de avisa_en.
alter table public.sorteo_config add column avisa_en timestamptz;
update public.sorteo_config set num_ganadores = 4, avisa_en = '2026-12-24 15:10:00-04' where id = 1;
alter table public.sorteo_config alter column avisa_en set not null;

-- Ademas espera un minuto tras cada giro para que el correo no se adelante a la ruleta.
create or replace function public.ganadores_por_avisar(p_token text) returns table (giro bigint, nombre text, correo text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.token_valido(p_token) then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  return query
  select g.id, i.nombre, i.correo
  from public.giros g
  join public.inscritos i on i.id = g.inscrito_id
  where g.anulado_en is null
    and g.avisado_en is null
    and g.creado_en < now() - interval '1 minute'
    and now() >= (select c.avisa_en from public.sorteo_config c)
  order by g.puesto;
end;
$$;
