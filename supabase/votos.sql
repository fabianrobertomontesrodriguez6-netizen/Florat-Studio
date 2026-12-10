-- Florat Studio · me gusta / no me gusta
-- Pégalo entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.
--
-- La tabla queda cerrada (RLS sin políticas): la web solo puede usar las dos
-- funciones de abajo, que validan los datos. 1 voto por navegador y proyecto.

create table if not exists public.votos (
  item        text        not null check (item ~ '^(juego|programa)-[0-9]+$'),
  cliente     uuid        not null,
  valor       smallint    not null check (valor in (-1, 1)),
  actualizado timestamptz not null default now(),
  primary key (item, cliente)
);

alter table public.votos enable row level security;
revoke all on table public.votos from anon, authenticated;

-- Guarda, cambia o quita (p_valor = 0) el voto de un navegador y devuelve el recuento.
create or replace function public.votar(p_item text, p_cliente uuid, p_valor integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_item is null or p_item !~ '^(juego|programa)-[0-9]+$' or p_cliente is null then
    raise exception 'datos no válidos';
  end if;

  if p_valor = 0 then
    delete from public.votos v where v.item = p_item and v.cliente = p_cliente;
  elsif p_valor in (-1, 1) then
    insert into public.votos (item, cliente, valor)
    values (p_item, p_cliente, p_valor)
    on conflict on constraint votos_pkey
    do update set valor = excluded.valor, actualizado = now();
  else
    raise exception 'valor no válido';
  end if;

  return (
    select jsonb_build_object(
      'item', p_item,
      'likes', count(*) filter (where v.valor = 1),
      'dislikes', count(*) filter (where v.valor = -1)
    )
    from public.votos v
    where v.item = p_item
  );
end;
$$;

-- Recuento de varios proyectos a la vez (los que no tienen votos no aparecen).
create or replace function public.conteo_votos(p_items text[])
returns table (item text, likes bigint, dislikes bigint)
language sql
stable
security definer
set search_path = public
as $$
  select v.item,
         count(*) filter (where v.valor = 1),
         count(*) filter (where v.valor = -1)
  from public.votos v
  where v.item = any (p_items[1:200])
  group by v.item;
$$;

revoke all on function public.votar(text, uuid, integer) from public;
revoke all on function public.conteo_votos(text[]) from public;
grant execute on function public.votar(text, uuid, integer) to anon, authenticated;
grant execute on function public.conteo_votos(text[]) to anon, authenticated;
