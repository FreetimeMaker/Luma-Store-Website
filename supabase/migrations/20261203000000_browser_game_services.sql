begin;

create table public.browser_game_achievements (
    game_id uuid not null references public.browser_games (id) on delete cascade,
    player_id uuid not null references auth.users (id) on delete cascade,
    achievement_key text not null check (
        char_length(btrim(achievement_key)) between 1 and 100
    ),
    unlocked_at timestamptz not null default now(),
    primary key (game_id, player_id, achievement_key)
);

create table public.browser_game_saves (
    game_id uuid not null references public.browser_games (id) on delete cascade,
    player_id uuid not null references auth.users (id) on delete cascade,
    slot text not null check (char_length(btrim(slot)) between 1 and 100),
    save_data jsonb not null check (jsonb_typeof(save_data) = 'object'),
    updated_at timestamptz not null default now(),
    primary key (game_id, player_id, slot)
);

create table public.browser_game_economy (
    id uuid primary key default gen_random_uuid(),
    game_id uuid not null references public.browser_games (id) on delete cascade,
    player_id uuid not null references auth.users (id) on delete cascade,
    transaction_key uuid not null,
    currency text not null check (char_length(btrim(currency)) between 1 and 32),
    amount_delta bigint not null check (amount_delta <> 0),
    created_at timestamptz not null default now(),
    unique (game_id, transaction_key)
);

create table public.browser_game_analytics (
    id uuid primary key default gen_random_uuid(),
    game_id uuid not null references public.browser_games (id) on delete cascade,
    event_name text not null check (char_length(btrim(event_name)) between 1 and 100),
    properties jsonb not null default '{}' check (jsonb_typeof(properties) = 'object'),
    occurred_at timestamptz not null default now()
);

create table public.browser_game_notifications (
    id uuid primary key default gen_random_uuid(),
    game_id uuid not null references public.browser_games (id) on delete cascade,
    player_id uuid not null references auth.users (id) on delete cascade,
    title text not null check (char_length(btrim(title)) between 1 and 120),
    body text not null check (char_length(btrim(body)) between 1 and 2000),
    created_at timestamptz not null default now(),
    read_at timestamptz
);

create table public.browser_game_live_ops (
    game_id uuid not null references public.browser_games (id) on delete cascade,
    event_key text not null check (char_length(btrim(event_key)) between 1 and 100),
    starts_at timestamptz not null,
    ends_at timestamptz not null check (ends_at > starts_at),
    configuration jsonb not null default '{}' check (jsonb_typeof(configuration) = 'object'),
    primary key (game_id, event_key)
);

-- Links existing Supabase identities to a game; never stores credentials.
create table public.browser_game_auth (
    game_id uuid not null references public.browser_games (id) on delete cascade,
    player_id uuid not null references auth.users (id) on delete cascade,
    joined_at timestamptz not null default now(),
    primary key (game_id, player_id)
);

create table public.browser_game_leaderboards (
    game_id uuid not null references public.browser_games (id) on delete cascade,
    leaderboard_key text not null check (
        char_length(btrim(leaderboard_key)) between 1 and 100
    ),
    player_id uuid not null references auth.users (id) on delete cascade,
    score bigint not null,
    updated_at timestamptz not null default now(),
    primary key (game_id, leaderboard_key, player_id)
);

create index browser_game_analytics_game_idx on public.browser_game_analytics (game_id, occurred_at);

create index browser_game_notifications_game_idx on public.browser_game_notifications (game_id);

-- Index cascading player deletions independently of the game-first keys.
create index browser_game_achievements_player_idx on public.browser_game_achievements (player_id);

create index browser_game_saves_player_idx on public.browser_game_saves (player_id);

create index browser_game_economy_player_idx on public.browser_game_economy (player_id);

create index browser_game_notifications_player_idx on public.browser_game_notifications (player_id);

create index browser_game_auth_player_idx on public.browser_game_auth (player_id);

create index browser_game_leaderboards_player_idx on public.browser_game_leaderboards (player_id);

create index browser_game_leaderboards_rank_idx on public.browser_game_leaderboards (game_id, leaderboard_key, score desc, player_id);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'browser_game_achievements', 'browser_game_saves', 'browser_game_economy',
    'browser_game_analytics', 'browser_game_notifications', 'browser_game_live_ops',
    'browser_game_auth', 'browser_game_leaderboards'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated', table_name);
    execute format('grant select, insert, update, delete on table public.%I to service_role', table_name);
  end loop;
end;
$$;

-- The only browser-facing access is aggregate counts for the game's owner.
create function public.browser_game_service_counts (target_game_id uuid) returns table (feature text, entry_count bigint) language sql stable security definer
set
    search_path = '' as $$
  select counts.feature, counts.entry_count
  from public.browser_games g
  cross join lateral (
    select 'achievements' as feature, count(*) as entry_count from public.browser_game_achievements where game_id = g.id
    union all select 'saves', count(*) from public.browser_game_saves where game_id = g.id
    union all select 'economy', count(*) from public.browser_game_economy where game_id = g.id
    union all select 'analytics', count(*) from public.browser_game_analytics where game_id = g.id
    union all select 'notifications', count(*) from public.browser_game_notifications where game_id = g.id
    union all select 'live_ops', count(*) from public.browser_game_live_ops where game_id = g.id
    union all select 'auth', count(*) from public.browser_game_auth where game_id = g.id
    union all select 'leaderboards', count(*) from public.browser_game_leaderboards where game_id = g.id
  ) counts
  where g.id = target_game_id and g.developer_id = (select auth.uid());
$$;

revoke all on function public.browser_game_service_counts (uuid)
from
    public,
    anon,
    authenticated;

grant
execute on function public.browser_game_service_counts (uuid) to authenticated;

commit;
