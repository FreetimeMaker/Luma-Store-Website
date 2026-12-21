begin;

create function public.luma_public_release_downloads (target_app_id uuid) returns table (
    version text,
    version_code text,
    published_at timestamptz,
    download_url text
) language sql stable security definer
set
    search_path = '' as $$
  select release.version::text, release.version_code::text,
    release.published_at::timestamptz, artifact.download_url
  from public.store_apps app
  cross join lateral (
    select distinct history.version, history.version_code, history.published_at
    from public.luma_public_version_history(app.package_name) history
    where history.published_at is not null
    order by history.published_at desc, history.version_code desc, history.version desc
    limit 3
  ) release
  cross join lateral (
    select min(v.download_url) as download_url
    from public.luma_app_versions v
    where v.package_name = app.package_name
      and v.version is not distinct from release.version
      and v.version_code::text is not distinct from release.version_code::text
      and v.published_at = release.published_at
      and lower(v.status::text) in ('approved', 'published')
      and v.download_url like 'https://%'
    having count(distinct v.download_url) = 1
  ) artifact
  where app.id = target_app_id and app.archived_at is null;
$$;

revoke all on function public.luma_public_release_downloads (uuid)
from
    public,
    anon,
    authenticated;

grant
execute on function public.luma_public_release_downloads (uuid) to anon,
authenticated;

notify pgrst,
'reload schema';

commit;
