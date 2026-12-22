-- El script de Google avisa por correo a los ganadores, una sola vez a cada uno.
alter table public.giros add column avisado_en timestamptz;

create function public.token_valido(p_token text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(encode(sha256(convert_to(p_token, 'UTF8')), 'hex') = token_formulario_hash, false)
  from public.sorteo_config;
$$;

-- Espera un minuto para que el correo no se adelante a la ruleta.
create function public.ganadores_por_avisar(p_token text) returns table (giro bigint, nombre text, correo text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.token_valido(p_token) then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  return query
  select g.id, i.nombre, i.correo
  from public.giros g
  join public.inscritos i on i.id = g.inscrito_id
  where g.anulado_en is null and g.avisado_en is null and g.creado_en < now() - interval '1 minute'
  order by g.puesto;
end;
$$;

-- Devuelve false si otro proceso ya lo habia marcado.
create function public.marcar_aviso(p_token text, p_giro bigint, p_avisado boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.token_valido(p_token) then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  update public.giros
  set avisado_en = case when p_avisado then now() end
  where id = p_giro and anulado_en is null and (avisado_en is null) = p_avisado;

  return found;
end;
$$;

revoke execute on function
  public.token_valido(text),
  public.ganadores_por_avisar(text),
  public.marcar_aviso(text, bigint, boolean)
from public, anon, authenticated;

grant execute on function
  public.ganadores_por_avisar(text),
  public.marcar_aviso(text, bigint, boolean)
to anon;
