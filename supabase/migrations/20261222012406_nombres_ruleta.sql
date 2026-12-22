-- Nombres cortos para dibujar la ruleta publica; solo despues del cierre.
create function public.nombres_ruleta() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(public.nombre_publico(i.nombre)), '{}')
  from public.inscritos i, public.sorteo_config c
  where i.estado <> 'descalificado' and now() >= c.cierra_en;
$$;

revoke execute on function public.nombres_ruleta() from public;
grant execute on function public.nombres_ruleta() to anon, authenticated;
