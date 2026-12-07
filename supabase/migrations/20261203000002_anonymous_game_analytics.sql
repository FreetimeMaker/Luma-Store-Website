begin;

create table public.browser_game_analytics_daily (
    game_id uuid not null references public.games (id) on delete cascade,
    event_day date not null,
    event_count bigint not null check (event_count > 0),
    primary key (game_id, event_day)
);

alter table public.browser_game_analytics_daily enable row level security;

revoke all on table public.browser_game_analytics_daily
from
    public,
    anon,
    authenticated,
    service_role;

-- Block writes until aggregation and removal of the old event table complete.
lock table public.browser_game_analytics in access exclusive mode;

insert into
    public.browser_game_analytics_daily (game_id, event_day, event_count)
select
    game_id,
    (occurred_at at time zone 'UTC')::date,
    count(*)
from
    public.browser_game_analytics
group by
    game_id,
    (occurred_at at time zone 'UTC')::date;

-- A trusted backend can increment today's count without sending player data,
-- arbitrary properties, event names or timestamps to the database.
create function public.record_game_analytics_event (target_game_id uuid) returns void language sql security definer
set
    search_path = '' as $$
  insert into public.browser_game_analytics_daily as daily (game_id, event_day, event_count)
  values (target_game_id, (now() at time zone 'UTC')::date, 1)
  on conflict (game_id, event_day) do update
    set event_count = daily.event_count + 1;
$$;

revoke all on function public.record_game_analytics_event (uuid)
from
    public,
    anon,
    authenticated,
    service_role;

grant
execute on function public.record_game_analytics_event (uuid) to service_role;

create or replace function public.browser_game_service_counts (target_game_id uuid) returns table (feature text, entry_count bigint) language sql stable security definer
set
    search_path = '' as $$
  select counts.feature, counts.entry_count
  from public.games g
  cross join lateral (
    select 'achievements' as feature, count(*) as entry_count from public.browser_game_achievements where game_id = g.id
    union all select 'saves', count(*) from public.browser_game_saves where game_id = g.id
    union all select 'economy', count(*) from public.browser_game_economy where game_id = g.id
    union all select 'analytics', coalesce(sum(event_count), 0)::bigint from public.browser_game_analytics_daily where game_id = g.id
    union all select 'notifications', count(*) from public.browser_game_notifications where game_id = g.id
    union all select 'live_ops', count(*) from public.browser_game_live_ops where game_id = g.id
    union all select 'auth', count(*) from public.browser_game_auth where game_id = g.id
    union all select 'leaderboards', count(*) from public.browser_game_leaderboards where game_id = g.id
  ) counts
  where g.id = target_game_id and g.developer_id = (select auth.uid());
$$;

-- Drop rather than retain event IDs, precise timestamps and raw payloads.
drop table public.browser_game_analytics;

notify pgrst,
'reload schema';

commit;
