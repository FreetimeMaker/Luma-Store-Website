begin;

-- Syntactic public DNS-name checks only. No server-side URL fetching or DNS lookup.
create function public.browser_game_https_url (value text) returns boolean language sql immutable strict
set
    search_path = '' as $$
  select char_length(value) <= 2048
    and value !~ '[[:space:][:cntrl:]\\]'
    and value ~ '^https://[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,63}(:443)?([/?#]|$)'
    and char_length(split_part(split_part(split_part(substring(value from 9), '/', 1), '?', 1), '#', 1)) <= 257
    and lower(value) !~ '^https://([^/?#:]+\.)?(localhost|local|internal|intranet|lan|home|test|invalid|example|onion|arpa)(:443)?([/?#]|$)'
    and lower(value) !~ '^https://([^/?#:]+\.)?(example\.(com|net|org)|localtest\.me|lvh\.me|nip\.io|sslip\.io)(:443)?([/?#]|$)';
$$;

create table public.browser_games (
    id uuid primary key default gen_random_uuid(),
    developer_id uuid not null references auth.users (id) on delete cascade,
    title text not null check (char_length(btrim(title)) between 1 and 120),
    description text not null check (
        char_length(btrim(description)) between 1 and 5000
    ),
    instructions text not null check (
        char_length(btrim(instructions)) between 1 and 5000
    ),
    category text not null check (
        category in (
            'arcade',
            'puzzle',
            'action',
            'strategy',
            'sports',
            'other'
        )
    ),
    play_url text not null check (public.browser_game_https_url (play_url)),
    cover_url text check (
        cover_url is null
        or public.browser_game_https_url (cover_url)
    ),
    source_url text check (
        source_url is null
        or public.browser_game_https_url (source_url)
    ),
    status text not null default 'draft' check (status in ('draft', 'published')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create function public.browser_games_preserve_identity () returns trigger language plpgsql
set
    search_path = '' as $$
begin
  if new.id is distinct from old.id or new.developer_id is distinct from old.developer_id then
    raise exception 'Game identity and ownership cannot change' using errcode = '23514';
  end if;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger browser_games_before_update
before update on public.browser_games for each row
execute function public.browser_games_preserve_identity ();

create index browser_games_published_created_idx on public.browser_games (created_at desc, id)
where
    status = 'published';

create index browser_games_developer_idx on public.browser_games (developer_id);

alter table public.browser_games enable row level security;

create policy browser_games_public_read on public.browser_games for
select
    to anon,
    authenticated using (status = 'published');

create policy browser_games_owner_read on public.browser_games for
select
    to authenticated using (
        developer_id = (
            select
                auth.uid ()
        )
    );

create policy browser_games_owner_insert on public.browser_games for insert to authenticated
with
    check (
        developer_id = (
            select
                auth.uid ()
        )
    );

create policy browser_games_owner_update on public.browser_games
for update
    to authenticated using (
        developer_id = (
            select
                auth.uid ()
        )
    )
with
    check (
        developer_id = (
            select
                auth.uid ()
        )
    );

create policy browser_games_owner_delete on public.browser_games for delete to authenticated using (
    developer_id = (
        select
            auth.uid ()
    )
);

revoke all on public.browser_games
from
    anon,
    authenticated;

grant
select
    on public.browser_games to anon,
    authenticated;

grant insert (
    title,
    description,
    instructions,
    category,
    play_url,
    cover_url,
    source_url,
    status,
    developer_id
) on public.browser_games to authenticated;

grant
update (
    title,
    description,
    instructions,
    category,
    play_url,
    cover_url,
    source_url,
    status
) on public.browser_games to authenticated;

grant delete on public.browser_games to authenticated;

grant all on public.browser_games to service_role;

commit;
