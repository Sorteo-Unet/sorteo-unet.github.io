-- La pagina muestra el nombre completo de los ganadores; el resto sigue abreviado.
create or replace function public.ganadores() returns table (puesto smallint, nombre text, sorteado_en timestamptz)
language sql stable security definer set search_path = '' as $$
  select g.puesto, i.nombre, g.creado_en
  from public.giros g
  join public.inscritos i on i.id = g.inscrito_id
  where g.anulado_en is null
  order by g.puesto;
$$;
