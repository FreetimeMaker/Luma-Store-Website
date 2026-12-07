begin;

-- The existing game_id foreign keys already point to the shared games catalog.
-- Rename in place to preserve records, permissions and constraints.
alter table public.browser_game_achievements
rename to game_achievements;

alter table public.browser_game_saves
rename to game_saves;

alter table public.browser_game_economy
rename to game_economy;

alter table public.browser_game_analytics_daily
rename to game_analytics_daily;

alter table public.browser_game_notifications
rename to game_notifications;

alter table public.browser_game_live_ops
rename to game_live_ops;

alter table public.browser_game_auth
rename to game_auth;

alter table public.browser_game_leaderboards
rename to game_leaderboards;

create or replace function public.record_game_analytics_event (target_game_id uuid) returns void language sql security definer
set
    search_path = '' as $$
  insert into public.game_analytics_daily as daily (game_id, event_day, event_count)
  values (target_game_id, (now() at time zone 'UTC')::date, 1)
  on conflict (game_id, event_day) do update
    set event_count = daily.event_count + 1;
$$;

create function public.game_service_counts (target_game_id uuid) returns table (feature text, entry_count bigint) language sql stable security definer
set
    search_path = '' as $$
  select counts.feature, counts.entry_count
  from public.games g
  cross join lateral (
    select 'achievements' as feature, count(*) as entry_count from public.game_achievements where game_id = g.id
    union all select 'saves', count(*) from public.game_saves where game_id = g.id
    union all select 'economy', count(*) from public.game_economy where game_id = g.id
    union all select 'analytics', coalesce(sum(event_count), 0)::bigint from public.game_analytics_daily where game_id = g.id
    union all select 'notifications', count(*) from public.game_notifications where game_id = g.id
    union all select 'live_ops', count(*) from public.game_live_ops where game_id = g.id
    union all select 'auth', count(*) from public.game_auth where game_id = g.id
    union all select 'leaderboards', count(*) from public.game_leaderboards where game_id = g.id
  ) counts
  where g.id = target_game_id and g.developer_id = (select auth.uid());
$$;

revoke all on function public.game_service_counts (uuid)
from
    public,
    anon,
    authenticated;

grant
execute on function public.game_service_counts (uuid) to authenticated;

-- Keep older dashboard deployments working during rollout.
create or replace function public.browser_game_service_counts (target_game_id uuid) returns table (feature text, entry_count bigint) language sql stable security invoker
set
    search_path = '' as $$
  select * from public.game_service_counts(target_game_id);
$$;

notify pgrst,
'reload schema';

commit;
