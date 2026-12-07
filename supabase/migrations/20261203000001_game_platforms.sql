begin;

-- Renaming keeps existing game IDs, foreign keys, ownership and RLS intact.
alter table public.browser_games
rename to games;

alter table public.games
add column platform text not null default 'browser',
add column download_url text,
alter column play_url
drop not null,
add constraint games_platform_check check (platform in ('browser', 'mobile', 'desktop')),
add constraint games_platform_urls_check check (
    (
        platform = 'browser'
        and play_url is not null
        and download_url is null
    )
    or (
        platform in ('mobile', 'desktop')
        and play_url is null
        and (
            status = 'draft'
            or download_url is not null
        )
    )
),
add constraint games_download_url_check check (
    download_url is null
    or public.browser_game_https_url (download_url)
);

-- Keep existing browser listings, embeds and writes working without native games.
create view public.browser_games
with
    (security_invoker = true) as
select
    id,
    developer_id,
    title,
    description,
    instructions,
    category,
    play_url,
    cover_url,
    source_url,
    status,
    created_at,
    updated_at
from
    public.games
where
    platform = 'browser'
with
    local check option;

revoke all on public.browser_games
from
    public,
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

grant
select
,
    insert,
update,
delete on public.browser_games to service_role;

-- Use the full catalog so service counts work for all platforms.
create or replace function public.browser_game_service_counts (target_game_id uuid) returns table (feature text, entry_count bigint) language sql stable security definer
set
    search_path = '' as $$
  select counts.feature, counts.entry_count
  from public.games g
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

notify pgrst,
'reload schema';

commit;
