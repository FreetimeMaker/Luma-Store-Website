'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { fetchFastlaneIconUrl } from '@/lib/luma/fastlane'
import {
    detectClientPlatform,
    type ClientPlatform,
} from '@/lib/client-platform'

const backLinkClass =
    'inline-flex min-h-10 items-center text-sm font-medium text-indigo-300 transition hover:text-indigo-200'

function BackToApps({ developer }: { developer: string | null }) {
    const fromDeveloper = useSearchParams().get('from') === 'developer'
    const href =
        fromDeveloper && developer
            ? `/developers/${encodeURIComponent(developer)}`
            : '/'
    return (
        <Link href={href} className={backLinkClass}>
            ← Back to apps
        </Link>
    )
}

type JsonValue =
    | string
    | number
    | boolean
    | null
    | JsonValue[]
    | { [key: string]: JsonValue }

type StoreApp = {
    id: string
    name: string | null
    description: string | null
    developer_name: string | null
    developer_id: string | null
    category_id: string | null
    icon_url: string | null
    version: string | null
    created_at: string | null
    updated_at: string | null
    luma_submission_id: string | null
    package_name: string | null
    version_code: number | string | null
    subcategory: string | null
    license_type: string | null
    short_description: string | null
    screenshots: JsonValue
    changelog: string | null
    ant_features: JsonValue
    author_name: string | null
    author_email: string | null
    author_website: string | null
    website_url: string | null
    source_code_url: string | null
    repo_url: string | null
    issue_tracker_url: string | null
    translation_url: string | null
    changelog_url: string | null
    donate_url: string | null
    liberapay: string | null
    opencollective: string | null
    bitcoin: string | null
    litecoin: string | null
    categories: string[]
}

type RelatedApp = {
    id: string
    name: string | null
    package_name: string | null
    short_description: string | null
    icon_url: string | null
    version: string | null
}
type PlatformDownloadCount = { platform: string; downloads: number | string }
type VersionHistoryItem = {
    version: string | null
    version_code: number | string | null
    changelog: string | null
    published_at: string | null
    download_url?: string
}

function releaseDownloadUrl(value: string | undefined) {
    if (!value) return null
    try {
        const url = new URL(value)
        return url.protocol === 'https:' && !url.username && !url.password
            ? url.href
            : null
    } catch {
        return null
    }
}

type DeveloperFunding = {
    donate_url: string | null
    liberapay: string | null
    opencollective: string | null
    bitcoin: string | null
    litecoin: string | null
    crypto_addresses: Record<string, string> | null
}

type StoreAppPlatform = {
    id: string
    app_id: string
    platform: string
    package_type: string | null
    linux_package_base: string | null
    download_url: string | null
    file_size_mb: number | null
    sha256: string | null
    artifact_verified_at: string | null
    artifact_size_bytes: number | string | null
    permissions: JsonValue
    repo_url: string | null
    listing_metadata: JsonValue
}

type PlatformListing = {
    title: string
    shortDescription: string
    fullDescription: string
    changelog: string
    screenshots: string[]
    featureGraphic: string | null
}

function formatDate(value: string | null) {
    if (!value) return 'Unknown'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Unknown'
    return new Intl.DateTimeFormat('en', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date)
}

function stringArray(value: JsonValue): string[] {
    if (!Array.isArray(value)) return []
    return value.filter(
        (item): item is string =>
            typeof item === 'string' && item.trim().length > 0
    )
}

function hasJsonValue(value: JsonValue) {
    if (value === null) return false
    if (Array.isArray(value)) return value.length > 0
    if (typeof value === 'object') return Object.keys(value).length > 0
    if (typeof value === 'string') return value.trim().length > 0
    return true
}

function platformListing(value: JsonValue): PlatformListing | null {
    if (!value || Array.isArray(value) || typeof value !== 'object') return null
    const row = value as Record<string, JsonValue>
    const screenshots = Array.isArray(row.screenshots)
        ? row.screenshots.filter(
              (item): item is string =>
                  typeof item === 'string' && item.trim().length > 0
          )
        : []
    const listing = {
        title: typeof row.title === 'string' ? row.title : '',
        shortDescription:
            typeof row.shortDescription === 'string'
                ? row.shortDescription
                : typeof row.short_description === 'string'
                  ? row.short_description
                  : '',
        fullDescription:
            typeof row.fullDescription === 'string'
                ? row.fullDescription
                : typeof row.full_description === 'string'
                  ? row.full_description
                  : '',
        changelog: typeof row.changelog === 'string' ? row.changelog : '',
        screenshots,
        featureGraphic:
            typeof row.featureGraphic === 'string'
                ? row.featureGraphic
                : typeof row.feature_graphic === 'string'
                  ? row.feature_graphic
                  : null,
    }
    return listing.title ||
        listing.shortDescription ||
        listing.fullDescription ||
        listing.changelog ||
        listing.screenshots.length ||
        listing.featureGraphic
        ? listing
        : null
}

function Field({
    label,
    value,
    mono = false,
}: {
    label: string
    value: string | number | null | undefined
    mono?: boolean
}) {
    if (value === null || value === undefined || String(value).trim() === '')
        return null
    return (
        <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {label}
            </dt>
            <dd
                className={`mt-1 min-w-0 [overflow-wrap:anywhere] text-sm text-slate-200 ${mono ? 'font-mono text-xs' : ''}`}
            >
                {String(value)}
            </dd>
        </div>
    )
}
function CryptoAddressField({
    label,
    value,
}: {
    label: string
    value: string
}) {
    const compact =
        value.length > 26 ? `${value.slice(0, 12)}…${value.slice(-10)}` : value
    return (
        <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/45 p-3">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {label}
            </dt>
            <dd className="mt-2 flex min-w-0 items-center gap-2">
                <span className="min-w-0 flex-1 font-mono text-xs text-slate-200 sm:hidden">
                    {compact}
                </span>
                <span className="hidden min-w-0 flex-1 break-all font-mono text-xs text-slate-200 sm:block">
                    {value}
                </span>
                <button
                    type="button"
                    onClick={() => void navigator.clipboard.writeText(value)}
                    className="shrink-0 rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-200 transition hover:bg-indigo-500/20 hover:text-white sm:px-3 sm:py-2"
                    aria-label={`Copy ${label} address`}
                >
                    <span className="sm:hidden">Copy</span>
                    <span className="hidden sm:inline">Copy address</span>
                </button>
            </dd>
        </div>
    )
}

function fundingRedirect(
    appId: string,
    provider: 'donate' | 'liberapay' | 'opencollective'
) {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!base) return null
    return `${base}/functions/v1/funding-click?app=${encodeURIComponent(appId)}&provider=${provider}`
}

function LinkChip({
    href,
    label,
    onClick,
}: {
    href: string | null
    label: string
    onClick?: () => void
}) {
    if (!href) return null
    return (
        <a
            href={href}
            target="_blank"
            rel="noreferrer"
            onClick={onClick}
            className="inline-flex items-center rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/20 hover:text-white"
        >
            {label} ↗
        </a>
    )
}

export default function DiscoverAppPage() {
    const params = useParams<{ id: string }>()
    const supabase = useMemo(() => createClient(), [])
    const [app, setApp] = useState<StoreApp | null>(null)
    const [platforms, setPlatforms] = useState<StoreAppPlatform[]>([])
    const [selectedListingPlatform, setSelectedListingPlatform] = useState<
        string | null
    >(null)
    const [funding, setFunding] = useState<DeveloperFunding | null>(null)
    const [downloadCount, setDownloadCount] = useState(0)
    const [platformDownloadCounts, setPlatformDownloadCounts] = useState<
        PlatformDownloadCount[]
    >([])
    const [relatedDeveloperApps, setRelatedDeveloperApps] = useState<
        RelatedApp[]
    >([])
    const [similarApps, setSimilarApps] = useState<RelatedApp[]>([])
    const [versionHistory, setVersionHistory] = useState<VersionHistoryItem[]>(
        []
    )
    const [ratingAverage, setRatingAverage] = useState(0)
    const [ratingCount, setRatingCount] = useState(0)
    const [pageUrl, setPageUrl] = useState('')
    const [copied, setCopied] = useState(false)
    const [androidQrUrl, setAndroidQrUrl] = useState<string | null>(null)
    const [screenshotIndex, setScreenshotIndex] = useState<number | null>(null)
    const [appIcon, setAppIcon] = useState<string | null>(null)
    const [clientOs, setClientOs] = useState<ClientPlatform>('Other')
    const ratingApi = 'https://api.free-time.me/lumastore'
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        setPageUrl(window.location.href)

        setClientOs(detectClientPlatform())

        window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
        requestAnimationFrame(() =>
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
        )
    }, [params.id])

    async function shareApp() {
        if (!pageUrl || !app) return
        const data = {
            title: app.name || 'Luma Store app',
            text: app.short_description || 'View this app on Luma Store',
            url: pageUrl,
        }
        if (navigator.share) {
            try {
                await navigator.share(data)
                return
            } catch (error) {
                if (
                    error instanceof DOMException &&
                    error.name === 'AbortError'
                )
                    return
            }
        }
        await navigator.clipboard.writeText(pageUrl)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
    }
    async function copyAppLink() {
        if (!pageUrl) return
        await navigator.clipboard.writeText(pageUrl)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
    }
    async function recordSuccessfulDownload(platform: StoreAppPlatform) {
        if (!app) return
        const response = await fetch(downloadHref(platform), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...(app.package_name
                    ? { package_name: app.package_name }
                    : { app_id: app.id }),
                platform: platform.platform,
                package_type: platform.package_type,
            }),
        })
        if (!response.ok) throw new Error('Download could not be recorded.')
    }

    async function saveDesktopDownload(platform: StoreAppPlatform) {
        if (!platform.download_url) return

        const filename = decodeURIComponent(
            new URL(platform.download_url).pathname.split('/').pop() ||
                'download'
        )
        const picker = (
            window as typeof window & {
                showSaveFilePicker?: (options?: {
                    suggestedName?: string
                    types?: Array<{
                        description?: string
                        accept: Record<string, string[]>
                    }>
                }) => Promise<{
                    createWritable: () => Promise<{
                        write: (
                            data: Blob | ArrayBuffer | Uint8Array
                        ) => Promise<void>
                        close: () => Promise<void>
                    }>
                }>
            }
        ).showSaveFilePicker

        if (picker) {
            try {
                const handle = await picker({ suggestedName: filename })
                const response = await fetch(platform.download_url, {
                    cache: 'no-store',
                })
                if (!response.ok) throw new Error('Artifact download failed.')
                const blob = await response.blob()
                const writable = await handle.createWritable()
                await writable.write(blob)
                await writable.close()
                await recordSuccessfulDownload(platform)
            } catch (error) {
                if (
                    error instanceof DOMException &&
                    error.name === 'AbortError'
                )
                    return
                throw error
            }
            return
        }

        const response = await fetch(platform.download_url, {
            cache: 'no-store',
        })
        if (!response.ok) throw new Error('Artifact download failed.')
        const blob = await response.blob()
        const objectUrl = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = objectUrl
        link.download = filename
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(objectUrl)
        await recordSuccessfulDownload(platform)
    }

    function startDownload(platform: StoreAppPlatform) {
        const downloadUrl = downloadHref(platform)
        const isDesktop = window.matchMedia(
            '(hover: hover) and (pointer: fine)'
        ).matches

        if (platform.platform.toLowerCase() === 'android' && isDesktop) {
            setAndroidQrUrl(downloadUrl)
            return
        }

        if (isDesktop) {
            void saveDesktopDownload(platform).catch((error) => {
                console.error('desktop download', error)
            })
            return
        }

        window.location.assign(downloadUrl)
    }
    useEffect(() => {
        if (!androidQrUrl) return
        const close = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setAndroidQrUrl(null)
        }
        window.addEventListener('keydown', close)
        return () => window.removeEventListener('keydown', close)
    }, [androidQrUrl])

    useEffect(() => {
        let cancelled = false

        async function loadApp() {
            setLoading(true)
            setError(null)

            const identifier = decodeURIComponent(params.id)
            const isUuid =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
                    identifier
                )

            const appResult = await supabase
                .from('store_apps')
                .select(
                    'id,name,description,developer_name,developer_id,category_id,icon_url,version,created_at,updated_at,luma_submission_id,package_name,version_code,subcategory,license_type,short_description,screenshots,changelog,ant_features,author_name,author_email,author_website,website_url,source_code_url,repo_url,issue_tracker_url,translation_url,changelog_url,donate_url,liberapay,opencollective,bitcoin,litecoin,categories'
                )
                .is('archived_at', null)
                .eq(isUuid ? 'id' : 'package_name', identifier)
                .order('updated_at', { ascending: false })
                .limit(1)
                .maybeSingle()

            if (cancelled) return

            if (appResult.error || !appResult.data) {
                setError(
                    appResult.error?.message || 'This app could not be loaded.'
                )
                setApp(null)
                setPlatforms([])
                setLoading(false)
                return
            }

            const loadedApp = appResult.data as StoreApp
            setApp(loadedApp)
            setAppIcon(loadedApp.icon_url ?? null)

            try {
                const key = 'luma-recent-apps'
                const current = JSON.parse(
                    localStorage.getItem(key) || '[]'
                ) as Array<{
                    id: string
                    name: string
                    package_name: string | null
                    icon_url: string | null
                }>
                const next = [
                    {
                        id: loadedApp.id,
                        name:
                            loadedApp.name ||
                            loadedApp.package_name ||
                            'Untitled app',
                        package_name: loadedApp.package_name,
                        icon_url: loadedApp.icon_url,
                    },
                    ...current.filter((item) => item.id !== loadedApp.id),
                ].slice(0, 6)
                localStorage.setItem(key, JSON.stringify(next))
            } catch {}

            const platformPromise = supabase
                .from('store_app_platforms')
                .select(
                    'id,app_id,platform,package_type,linux_package_base,download_url,file_size_mb,sha256,artifact_verified_at,artifact_size_bytes,permissions,repo_url,listing_metadata'
                )
                .eq('app_id', loadedApp.id)
                .order('platform', { ascending: true })

            const fundingPromise = loadedApp.developer_id
                ? supabase
                      .from('luma_developer_funding')
                      .select(
                          'donate_url,liberapay,opencollective,bitcoin,litecoin,crypto_addresses'
                      )
                      .eq('developer_id', loadedApp.developer_id)
                      .maybeSingle()
                : Promise.resolve({ data: null, error: null })

            const totalDownloadsPromise = supabase.rpc(
                'luma_app_download_count',
                {
                    target_app_id: loadedApp.id,
                }
            )

            const platformCountsPromise = supabase.rpc(
                'luma_app_platform_download_counts',
                {
                    target_app_id: loadedApp.id,
                }
            )

            const relatedPromise = loadedApp.developer_id
                ? supabase
                      .from('store_apps')
                      .select(
                          'id,name,package_name,short_description,icon_url,version'
                      )
                      .eq('developer_id', loadedApp.developer_id)
                      .is('archived_at', null)
                      .neq('id', loadedApp.id)
                      .order('updated_at', { ascending: false })
                      .limit(3)
                : Promise.resolve({ data: [], error: null })

            const versionsPromise = loadedApp.package_name
                ? supabase
                      .rpc('luma_public_version_history', {
                          target_package_name: loadedApp.package_name,
                      })
                      .not('published_at', 'is', null)
                      .order('published_at', { ascending: false })
                      .order('version_code', { ascending: false })
                      .order('version', { ascending: false })
                      .limit(3)
                : Promise.resolve({ data: [], error: null })

            const appCategories = Array.isArray(loadedApp.categories)
                ? loadedApp.categories
                : []
            const similarPromise = appCategories.length
                ? supabase
                      .from('store_apps')
                      .select(
                          'id,name,package_name,short_description,icon_url,version,categories'
                      )
                      .is('archived_at', null)
                      .neq('id', loadedApp.id)
                      .overlaps('categories', appCategories)
                      .limit(6)
                : Promise.resolve({ data: [], error: null })

            const ratingPromise = fetch(
                `${ratingApi}/apps/${encodeURIComponent(loadedApp.package_name || loadedApp.id)}/ratings`
            ).catch(() => null)

            const platformResult = await platformPromise
            if (cancelled) return

            const loadedPlatforms = (
                (platformResult.data ?? []) as StoreAppPlatform[]
            ).filter((item) =>
                ['Android', 'Windows', 'Linux'].includes(item.platform)
            )
            setPlatforms(loadedPlatforms)
            const listingPlatforms = Array.from(
                new Set(
                    loadedPlatforms
                        .filter(
                            (item) =>
                                Boolean(item.download_url) ||
                                Boolean(platformListing(item.listing_metadata))
                        )
                        .map((item) => item.platform)
                )
            )
            setSelectedListingPlatform((current) => {
                if (current && listingPlatforms.includes(current))
                    return current

                try {
                    const storedPlatform = localStorage.getItem(
                        'luma-selected-platform'
                    )
                    if (
                        storedPlatform &&
                        listingPlatforms.includes(storedPlatform)
                    ) {
                        return storedPlatform
                    }
                } catch {}

                const detectedPlatform = detectClientPlatform()
                if (listingPlatforms.includes(detectedPlatform))
                    return detectedPlatform
                if (listingPlatforms.includes('Android')) return 'Android'
                return listingPlatforms[0] ?? null
            })

            // App and platform data are enough for the page to render.
            setLoading(false)

            void Promise.all([
                fundingPromise,
                totalDownloadsPromise,
                platformCountsPromise,
                relatedPromise,
                versionsPromise,
                supabase.rpc('luma_public_release_downloads', {
                    target_app_id: loadedApp.id,
                }),
                similarPromise,
                ratingPromise,
            ]).then(
                async ([
                    fundingResult,
                    totalDownloadsResult,
                    platformCountsResult,
                    relatedResult,
                    versionsResult,
                    releaseDownloadsResult,
                    similarResult,
                    ratingResponse,
                ]) => {
                    if (cancelled) return

                    setFunding(
                        (fundingResult.data as DeveloperFunding | null) ?? null
                    )
                    setDownloadCount(Number(totalDownloadsResult.data ?? 0))
                    setPlatformDownloadCounts(
                        (platformCountsResult.data ??
                            []) as PlatformDownloadCount[]
                    )
                    setRelatedDeveloperApps(
                        (relatedResult.data ?? []) as RelatedApp[]
                    )
                    const releases = (versionsResult.data ??
                        []) as VersionHistoryItem[]
                    const downloads = (releaseDownloadsResult.data ??
                        []) as VersionHistoryItem[]
                    setVersionHistory(
                        releases.map((release) => ({
                            ...release,
                            download_url: downloads.find(
                                (item) =>
                                    item.version === release.version &&
                                    String(item.version_code) ===
                                        String(release.version_code) &&
                                    item.published_at === release.published_at
                            )?.download_url,
                        }))
                    )

                    const sortedSimilar = (
                        (similarResult.data ?? []) as (RelatedApp & {
                            categories?: string[]
                        })[]
                    )
                        .sort(
                            (a, b) =>
                                (b.categories || []).filter((item) =>
                                    appCategories.includes(item)
                                ).length -
                                (a.categories || []).filter((item) =>
                                    appCategories.includes(item)
                                ).length
                        )
                        .slice(0, 3)
                    setSimilarApps(sortedSimilar)

                    if (ratingResponse?.ok) {
                        const summary = await ratingResponse
                            .json()
                            .catch(() => null)
                        if (!cancelled && summary) {
                            setRatingCount(Number(summary.count || 0))
                            setRatingAverage(Number(summary.average || 0))
                        }
                    }
                }
            )

            if (!loadedApp.icon_url && loadedApp.repo_url) {
                void fetchFastlaneIconUrl(loadedApp.repo_url).then(
                    (fallbackIcon) => {
                        if (!cancelled && fallbackIcon) setAppIcon(fallbackIcon)
                    }
                )
            }
        }

        void loadApp()
        return () => {
            cancelled = true
        }
    }, [params.id, supabase])

    useEffect(() => {
        if (platforms.length === 0) return

        const listingPlatforms = Array.from(
            new Set(
                platforms
                    .filter(
                        (item) =>
                            Boolean(item.download_url) ||
                            Boolean(platformListing(item.listing_metadata))
                    )
                    .map((item) => item.platform)
            )
        )

        setSelectedListingPlatform((current) => {
            if (current && listingPlatforms.includes(current)) {
                return current
            }

            try {
                const storedPlatform = localStorage.getItem(
                    'luma-selected-platform'
                )
                if (
                    storedPlatform &&
                    listingPlatforms.includes(storedPlatform)
                ) {
                    return storedPlatform
                }
            } catch {}

            if (listingPlatforms.includes(clientOs)) {
                return clientOs
            }

            if (listingPlatforms.includes('Android')) return 'Android'
            return listingPlatforms[0] ?? null
        })
    }, [clientOs, platforms])

    if (loading) {
        return (
            <div className="store-page mx-auto max-w-7xl space-y-5 pb-14 sm:px-4 sm:pb-20">
                <div className="h-5 w-32 animate-pulse rounded bg-slate-800/70" />
                <div className="rounded-[2rem] border border-white/10 bg-slate-900/50 p-5 sm:p-8">
                    <div className="flex gap-5">
                        <div className="h-20 w-20 sm:h-24 sm:w-24 animate-pulse rounded-3xl bg-slate-800/80" />
                        <div className="flex-1 space-y-3 py-2">
                            <div className="h-8 max-w-sm animate-pulse rounded bg-slate-800/80" />
                            <div className="h-4 max-w-xs animate-pulse rounded bg-slate-800/60" />
                            <div className="h-14 max-w-xl animate-pulse rounded-xl bg-slate-800/40" />
                        </div>
                    </div>
                </div>
                <div className="h-44 animate-pulse rounded-3xl border border-white/10 bg-slate-900/40" />
            </div>
        )
    }

    if (error || !app) {
        return (
            <div className="store-page mx-auto max-w-3xl rounded-2xl border border-rose-500/25 bg-rose-950/20 p-4 sm:p-6">
                <h1 className="text-xl font-semibold text-rose-200">
                    App not found
                </h1>
                <p className="mt-2 text-sm text-rose-100/70">
                    {error || 'This app could not be loaded.'}
                </p>
                <Link
                    href="/"
                    className="mt-4 inline-flex text-sm font-medium text-indigo-300 hover:text-indigo-200"
                >
                    ← Back to apps
                </Link>
            </div>
        )
    }

    const listingPlatforms = Array.from(
        new Set(
            platforms
                .filter(
                    (item) =>
                        Boolean(item.download_url) ||
                        Boolean(platformListing(item.listing_metadata))
                )
                .map((item) => item.platform)
        )
    )
    const activePlatformRow = selectedListingPlatform
        ? (platforms.find(
              (item) =>
                  item.platform === selectedListingPlatform &&
                  platformListing(item.listing_metadata)
          ) ??
          platforms.find((item) => item.platform === selectedListingPlatform))
        : undefined
    const activeListing = activePlatformRow
        ? platformListing(activePlatformRow.listing_metadata)
        : null
    const screenshots = activeListing?.screenshots.length
        ? activeListing.screenshots
        : stringArray(app.screenshots)
    const antiFeatures = stringArray(app.ant_features)
    const name =
        activeListing?.title || app.name || app.package_name || 'Untitled app'
    const shortDescription =
        activeListing?.shortDescription || app.short_description
    const description = activeListing?.fullDescription || app.description
    const changelog = activeListing?.changelog || app.changelog
    const downloadablePlatforms = platforms.filter(
        (platform) =>
            Boolean(platform.download_url) &&
            (platform.package_type == null ||
                (platform.platform === 'Android' &&
                    platform.package_type.toLowerCase() === 'apk') ||
                (platform.platform === 'Windows' &&
                    ['exe', 'msi'].includes(
                        platform.package_type.toLowerCase()
                    )) ||
                (platform.platform === 'Linux' &&
                    ['deb', 'rpm'].includes(
                        platform.package_type.toLowerCase()
                    )))
    )
    const preferredDownloadPlatform =
        selectedListingPlatform || (clientOs !== 'Other' ? clientOs : null)
    const matchingDownloads = preferredDownloadPlatform
        ? downloadablePlatforms.filter(
              (platform) =>
                  platform.platform.toLowerCase() ===
                  preferredDownloadPlatform.toLowerCase()
          )
        : []
    const visibleDownloads = preferredDownloadPlatform
        ? matchingDownloads
        : downloadablePlatforms
    const artifactLabel = (platform: StoreAppPlatform) =>
        platform.platform.toLowerCase() === 'linux'
            ? `Linux ${(platform.package_type || platform.linux_package_base || '').toUpperCase().replace('-BASED', '')}`
            : platform.package_type
              ? `${platform.platform} ${platform.package_type.toUpperCase()}`
              : platform.platform
    const downloadHref = (platform: StoreAppPlatform) =>
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/download-app?${app.package_name ? `package_name=${encodeURIComponent(app.package_name)}` : `app_id=${encodeURIComponent(app.id)}`}&platform=${encodeURIComponent(platform.platform)}${platform.package_type ? `&package_type=${encodeURIComponent(platform.package_type)}` : ''}`

    return (
        <div className="store-page mx-auto max-w-7xl space-y-5 px-3 pb-20 sm:space-y-6 sm:px-4">
            <div className="flex items-center">
                <Suspense
                    fallback={
                        <Link href="/" className={backLinkClass}>
                            ← Back to apps
                        </Link>
                    }
                >
                    <BackToApps
                        developer={app.developer_id || app.developer_name}
                    />
                </Suspense>
            </div>

            <section className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0d131d]/90 p-4 shadow-sm sm:p-6">
                <div className="flex min-w-0 items-start gap-4 sm:gap-5">
                    <div className="relative shrink-0">
                        <div
                            aria-hidden="true"
                            className="absolute inset-2 rounded-2xl bg-indigo-500/25 blur-2xl"
                        />
                        {appIcon ? (
                            <img
                                src={appIcon}
                                alt={`${name} icon`}
                                className="relative h-20 w-20 rounded-[1.35rem] border border-indigo-300/20 bg-slate-950 object-cover shadow-[0_12px_32px_rgba(79,70,229,0.22)] sm:h-28 sm:w-28 sm:rounded-[1.6rem]"
                            />
                        ) : (
                            <div className="relative flex h-20 w-20 items-center justify-center rounded-[1.35rem] border border-indigo-300/20 bg-slate-950 text-3xl font-bold text-indigo-200 shadow-[0_12px_32px_rgba(79,70,229,0.22)] sm:h-28 sm:w-28 sm:rounded-[1.6rem] sm:text-4xl">
                                {name.slice(0, 1).toUpperCase()}
                            </div>
                        )}
                    </div>

                    <div className="min-w-0 flex-1 pt-0.5">
                        <h1 className="break-words text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                            {name}
                        </h1>
                        {app.developer_id ? (
                            <Link
                                href={`/developers/${encodeURIComponent(app.developer_name || app.developer_id)}`}
                                className="mt-2 inline-flex max-w-full truncate text-sm font-semibold text-indigo-300 transition hover:text-indigo-200 sm:text-base"
                            >
                                {app.developer_name ||
                                    app.author_name ||
                                    'Unknown developer'}
                            </Link>
                        ) : (
                            <p className="mt-2 truncate text-sm font-semibold text-indigo-300 sm:text-base">
                                {app.developer_name ||
                                    app.author_name ||
                                    'Unknown developer'}
                            </p>
                        )}
                        {app.version && (
                            <p className="mt-1 text-xs text-slate-500">
                                Version {app.version}
                            </p>
                        )}
                    </div>
                </div>

                {shortDescription && (
                    <p className="mt-4 text-sm leading-6 text-slate-400 sm:max-w-3xl sm:text-base">
                        {shortDescription}
                    </p>
                )}

                {listingPlatforms.length > 1 && (
                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-black/10 p-1 sm:flex sm:w-fit sm:flex-wrap">
                        {listingPlatforms.map((platform) => (
                            <button
                                type="button"
                                key={platform}
                                onClick={() => {
                                    setSelectedListingPlatform(platform)
                                    setScreenshotIndex(null)
                                    try {
                                        localStorage.setItem(
                                            'luma-selected-platform',
                                            platform
                                        )
                                    } catch {}
                                }}
                                className={`min-h-11 w-full rounded-xl border px-3 py-2 text-xs font-semibold transition sm:min-h-9 sm:w-auto ${selectedListingPlatform === platform ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-100' : 'border-transparent bg-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white'}`}
                            >
                                {platform}
                            </button>
                        ))}
                    </div>
                )}

                <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-black/10 py-3">
                    <div className="min-w-0 px-2 text-center">
                        <p className="truncate text-sm font-semibold text-white">
                            {ratingCount ? ratingAverage.toFixed(1) : '—'} ★
                        </p>
                        <p className="mt-1 truncate text-[10px] text-slate-500 sm:text-xs">
                            {ratingCount
                                ? `${ratingCount} ratings`
                                : 'No ratings'}
                        </p>
                    </div>
                    <div className="min-w-0 px-2 text-center">
                        <p className="truncate text-sm font-semibold text-white">
                            {downloadCount.toLocaleString()}+
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500 sm:text-xs">
                            Downloads
                        </p>
                    </div>
                    <div className="min-w-0 px-2 text-center">
                        <p className="truncate text-sm font-semibold text-white">
                            {selectedListingPlatform ||
                                visibleDownloads[0]?.platform ||
                                '—'}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500 sm:text-xs">
                            Platform
                        </p>
                    </div>
                </div>

                <div className="mt-4 space-y-2">
                    {visibleDownloads.length > 0 ? (
                        visibleDownloads.map((platform) => (
                            <button
                                key={platform.id}
                                type="button"
                                onClick={() => startDownload(platform)}
                                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-indigo-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/60"
                            >
                                Install {artifactLabel(platform)}
                                {platform.file_size_mb !== null
                                    ? ` · ${platform.file_size_mb.toFixed(2)} MB`
                                    : ''}
                            </button>
                        ))
                    ) : (
                        <div className="rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-center text-sm text-slate-500">
                            No download available
                        </div>
                    )}

                    {app.package_name && (
                        <a
                            href={`lumastore://app/${encodeURIComponent(app.package_name)}`}
                            className="ui-button-primary inline-flex min-h-11 w-full items-center justify-center px-4 py-2.5 text-sm font-semibold text-white sm:w-auto"
                        >
                            Open in Luma Store
                        </a>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={shareApp}
                            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.06] hover:text-white"
                        >
                            <span aria-hidden="true">↗</span>
                            Share
                        </button>
                        <button
                            type="button"
                            onClick={copyAppLink}
                            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.06] hover:text-white"
                        >
                            {copied ? 'Copied!' : 'Copy link'}
                        </button>
                    </div>
                </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
                <div className="min-w-0 space-y-6 sm:space-y-8">
                    {screenshots.length > 0 && (
                        <section>
                            <div className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-3 sm:mx-0 sm:gap-4 sm:px-0">
                                {screenshots.map((url, index) => (
                                    <button
                                        type="button"
                                        key={`${url}-${index}`}
                                        onClick={() =>
                                            setScreenshotIndex(index)
                                        }
                                        className="shrink-0 snap-center overflow-hidden rounded-2xl border border-white/10 bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-300/60"
                                    >
                                        <img
                                            src={url}
                                            alt={`${name} screenshot ${index + 1}`}
                                            className="h-[56svh] max-h-[28rem] w-auto max-w-[88vw] object-contain sm:h-96 sm:max-w-[80vw]"
                                        />
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}

                    {description && (
                        <section>
                            <h2 className="text-2xl font-semibold text-white">
                                About this app
                            </h2>
                            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-300 sm:text-base">
                                {description}
                            </p>
                        </section>
                    )}

                    <section className="glass-panel min-w-0 overflow-hidden p-4 sm:p-6">
                        <h2 className="text-xl font-semibold text-white">
                            App details
                        </h2>
                        <dl className="mt-4 grid min-w-0 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
                            <Field
                                label="Package name"
                                value={app.package_name}
                                mono
                            />
                            <Field label="Version" value={app.version} />
                            <Field
                                label="Version code"
                                value={app.version_code}
                            />
                            <Field label="License" value={app.license_type} />
                            <Field
                                label="Developer"
                                value={app.developer_name}
                            />
                            <Field label="Author" value={app.author_name} />
                            <Field
                                label="Author email"
                                value={app.author_email}
                            />
                            <Field
                                label="Created"
                                value={formatDate(app.created_at)}
                            />
                            <Field
                                label="Updated"
                                value={formatDate(app.updated_at)}
                            />
                        </dl>
                    </section>

                    <section className="glass-panel min-w-0 overflow-hidden p-4 sm:p-6">
                        <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-300">
                                    Trust & transparency
                                </p>
                                <h2 className="mt-1 text-xl font-semibold text-white">
                                    Integrity & privacy
                                </h2>
                                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                                    Information published by Luma Store for this
                                    release.
                                </p>
                            </div>
                            <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
                                {app.source_code_url || app.repo_url
                                    ? 'Source available'
                                    : 'Source not provided'}
                            </span>
                        </div>
                        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            <TrustItem
                                label="Source code"
                                value={
                                    app.source_code_url || app.repo_url
                                        ? 'Repository linked'
                                        : 'Not provided'
                                }
                                tone={
                                    app.source_code_url || app.repo_url
                                        ? 'good'
                                        : 'neutral'
                                }
                            />
                            <TrustItem
                                label="License"
                                value={app.license_type || 'Not provided'}
                                tone={app.license_type ? 'good' : 'neutral'}
                            />
                            <TrustItem
                                label="Anti-features"
                                value={
                                    hasJsonValue(app.ant_features)
                                        ? stringArray(app.ant_features).join(
                                              ', '
                                          ) || 'Declared'
                                        : 'None declared'
                                }
                                tone={
                                    hasJsonValue(app.ant_features)
                                        ? 'warn'
                                        : 'good'
                                }
                            />
                            <TrustItem
                                label="SHA-256"
                                value={
                                    platforms.some((p) => p.sha256)
                                        ? platforms
                                              .filter((p) => p.sha256)
                                              .map(
                                                  (p) =>
                                                      artifactLabel(p) +
                                                      ': ' +
                                                      p.sha256
                                              )
                                              .join(' · ')
                                        : 'Not provided yet'
                                }
                                tone={
                                    platforms.some((p) => p.sha256)
                                        ? 'good'
                                        : 'neutral'
                                }
                            />
                            {(() => {
                                const android = platforms.find(
                                    (p) =>
                                        p.platform.toLowerCase() === 'android'
                                )
                                return android ? (
                                    <AndroidPermissions
                                        permissions={stringArray(
                                            android.permissions
                                        )}
                                    />
                                ) : null
                            })()}
                            <TrustItem
                                label="Artifact verification"
                                value={
                                    platforms.some(
                                        (p) => p.artifact_verified_at
                                    )
                                        ? 'SHA-256 calculated by Luma Store'
                                        : 'Not verified yet'
                                }
                                tone={
                                    platforms.some(
                                        (p) => p.artifact_verified_at
                                    )
                                        ? 'good'
                                        : 'neutral'
                                }
                            />
                        </div>
                    </section>

                    {versionHistory.length > 0 && (
                        <section className="glass-panel p-4 sm:p-6">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                                Releases
                            </p>
                            <h2 className="mt-1 text-xl font-semibold text-white">
                                Version history
                            </h2>
                            <p className="mt-2 text-sm text-slate-400">
                                Download links are shown for the three most
                                recent releases when available. Your device may
                                block downgrades.
                            </p>
                            <div className="mt-4 space-y-3">
                                {versionHistory.map((item, index) => {
                                    const downloadUrl = releaseDownloadUrl(
                                        item.download_url
                                    )
                                    return (
                                        <details
                                            key={
                                                String(item.version) +
                                                '-' +
                                                String(item.version_code) +
                                                '-' +
                                                index
                                            }
                                            open={index === 0}
                                            className="group ui-panel-muted p-4"
                                        >
                                            <summary className="flex cursor-pointer list-none flex-col items-start gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
                                                <span className="font-semibold text-white">
                                                    {item.version
                                                        ? 'v' + item.version
                                                        : 'Version'}
                                                    {index === 0 && (
                                                        <span className="ml-2 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] text-indigo-200">
                                                            Latest
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="text-xs text-slate-500">
                                                    {formatDate(
                                                        item.published_at
                                                    )}{' '}
                                                    · #
                                                    {item.version_code ?? '—'}
                                                </span>
                                            </summary>
                                            <p className="mt-3 whitespace-pre-wrap border-t border-white/10 pt-3 text-sm leading-6 text-slate-400">
                                                {item.changelog ||
                                                    'No changelog provided.'}
                                            </p>
                                            {downloadUrl && (
                                                <a
                                                    href={downloadUrl}
                                                    referrerPolicy="no-referrer"
                                                    className="ui-button-secondary mt-3 inline-flex"
                                                >
                                                    Download{' '}
                                                    {item.version
                                                        ? `v${item.version}`
                                                        : 'this version'}
                                                </a>
                                            )}
                                        </details>
                                    )
                                })}
                            </div>
                        </section>
                    )}

                    {changelog && (
                        <section className="glass-panel p-4 sm:p-6">
                            <h2 className="text-xl font-semibold text-white">
                                Changelog
                            </h2>
                            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                                {changelog}
                            </p>
                        </section>
                    )}

                    <section className="glass-panel p-4 sm:p-6">
                        <h2 className="text-xl font-semibold text-white">
                            Anti-features
                        </h2>
                        {antiFeatures.length > 0 ? (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {antiFeatures.map((item) => (
                                    <span
                                        key={item}
                                        className="rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-200"
                                    >
                                        {item}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-3 text-sm text-slate-500">
                                No anti-features listed.
                            </p>
                        )}
                    </section>

                    {pageUrl &&
                        platforms.some(
                            (p) => p.platform.toLowerCase() === 'android'
                        ) && (
                            <section className="hidden rounded-3xl border border-indigo-400/15 bg-indigo-500/5 p-6 sm:block">
                                <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300">
                                            Continue on Android
                                        </p>
                                        <h2 className="mt-1 text-xl font-semibold text-white">
                                            Open this app on your phone
                                        </h2>
                                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                                            Scan the QR code to open this Luma
                                            Store app page on Android.
                                        </p>
                                    </div>
                                    <div className="mx-auto rounded-3xl bg-white p-3 sm:mx-0">
                                        <img
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(pageUrl)}`}
                                            alt={`QR code for ${name}`}
                                            width={180}
                                            height={180}
                                            className="h-40 w-40 sm:h-44 sm:w-44"
                                        />
                                    </div>
                                </div>
                            </section>
                        )}
                </div>

                <aside className="min-w-0 space-y-4 sm:space-y-6">
                    <section className="rounded-2xl border border-white/10 bg-[#0d131d] p-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
                        <h2 className="text-lg font-semibold text-white">
                            App support
                        </h2>
                        <div className="mt-4 space-y-3 text-sm text-slate-400">
                            <div className="flex items-center justify-between gap-3">
                                <span>License</span>
                                <span className="text-slate-200">
                                    {app.license_type || 'Not provided'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <span>Platforms</span>
                                <span className="text-slate-200">
                                    {platforms.length}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <span>Downloads</span>
                                <span className="text-slate-200">
                                    {downloadCount.toLocaleString()}
                                </span>
                            </div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                            <LinkChip href={app.website_url} label="Website" />
                            <LinkChip
                                href={app.issue_tracker_url}
                                label="Support"
                            />
                            <LinkChip
                                href={
                                    activePlatformRow?.repo_url ||
                                    app.source_code_url
                                }
                                label="Source"
                            />
                        </div>
                    </section>

                    {relatedDeveloperApps.length > 0 && (
                        <section className="rounded-2xl border border-white/10 bg-[#0d131d] p-4 lg:rounded-none lg:border-x-0 lg:border-b-0 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-5">
                            <h2 className="text-lg font-semibold text-white">
                                More from{' '}
                                {app.developer_name || 'this developer'}
                            </h2>
                            <div className="mt-4 space-y-4">
                                {relatedDeveloperApps
                                    .slice(0, 3)
                                    .map((item) => {
                                        const itemName =
                                            item.name ||
                                            item.package_name ||
                                            'Untitled app'
                                        return (
                                            <Link
                                                key={item.id}
                                                href={`/${encodeURIComponent(item.package_name || item.id)}`}
                                                className="flex items-center gap-3 rounded-xl p-1 transition hover:bg-white/[0.03]"
                                            >
                                                {item.icon_url ? (
                                                    <img
                                                        src={item.icon_url}
                                                        alt=""
                                                        className="h-12 w-12 rounded-xl border border-white/10 object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-slate-900 font-semibold text-indigo-200">
                                                        {itemName[0]}
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-white">
                                                        {itemName}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-xs text-slate-500">
                                                        {item.version
                                                            ? `Version ${item.version}`
                                                            : 'View app'}
                                                    </p>
                                                </div>
                                            </Link>
                                        )
                                    })}
                            </div>
                        </section>
                    )}

                    {similarApps.length > 0 && (
                        <section className="rounded-2xl border border-white/10 bg-[#0d131d] p-4 lg:rounded-none lg:border-x-0 lg:border-b-0 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-5">
                            <h2 className="text-lg font-semibold text-white">
                                Similar apps
                            </h2>
                            <div className="mt-4 space-y-4">
                                {similarApps.slice(0, 3).map((item) => {
                                    const itemName =
                                        item.name ||
                                        item.package_name ||
                                        'Untitled app'
                                    return (
                                        <Link
                                            key={item.id}
                                            href={`/${encodeURIComponent(item.package_name || item.id)}`}
                                            className="flex items-center gap-3 rounded-xl p-1 transition hover:bg-white/[0.03]"
                                        >
                                            {item.icon_url ? (
                                                <img
                                                    src={item.icon_url}
                                                    alt=""
                                                    className="h-12 w-12 rounded-xl border border-white/10 object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-slate-900 font-semibold text-indigo-200">
                                                    {itemName[0]}
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-white">
                                                    {itemName}
                                                </p>
                                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                                    {item.version
                                                        ? `Version ${item.version}`
                                                        : 'View app'}
                                                </p>
                                            </div>
                                        </Link>
                                    )
                                })}
                            </div>
                        </section>
                    )}

                    {funding &&
                        (funding.donate_url ||
                            funding.liberapay ||
                            funding.opencollective) && (
                            <section className="rounded-2xl border border-white/10 bg-[#0d131d] p-4 lg:rounded-none lg:border-x-0 lg:border-b-0 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-5">
                                <h2 className="text-lg font-semibold text-white">
                                    Support the developer
                                </h2>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <LinkChip
                                        href={
                                            funding.donate_url
                                                ? fundingRedirect(
                                                      app.id,
                                                      'donate'
                                                  )
                                                : null
                                        }
                                        label="Donate"
                                    />
                                    <LinkChip
                                        href={
                                            funding.liberapay
                                                ? fundingRedirect(
                                                      app.id,
                                                      'liberapay'
                                                  )
                                                : null
                                        }
                                        label="Liberapay"
                                    />
                                    <LinkChip
                                        href={
                                            funding.opencollective
                                                ? fundingRedirect(
                                                      app.id,
                                                      'opencollective'
                                                  )
                                                : null
                                        }
                                        label="OpenCollective"
                                    />
                                </div>
                            </section>
                        )}
                </aside>
            </section>

            {androidQrUrl && (
                <div
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) setAndroidQrUrl(null)
                    }}
                    className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-2 backdrop-blur-md sm:p-4"
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Install on Android"
                        className="glass-panel relative flex max-h-[calc(100dvh-1rem)] w-full max-w-md flex-col overflow-hidden text-center sm:max-h-[calc(100dvh-2rem)]"
                    >
                        <button
                            type="button"
                            onClick={() => setAndroidQrUrl(null)}
                            className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-slate-950/80 text-white backdrop-blur"
                            aria-label="Close"
                        >
                            ×
                        </button>

                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-5 sm:px-6 sm:pb-5 sm:pt-6">
                            {app.icon_url && (
                                <img
                                    src={app.icon_url}
                                    alt=""
                                    className="mx-auto h-12 w-12 rounded-xl object-cover sm:h-14 sm:w-14 lg:h-16 lg:w-16 lg:rounded-2xl"
                                />
                            )}

                            <h2 className="mt-3 break-words pr-8 text-xl font-bold text-white sm:text-2xl">
                                Install {name} on Android
                            </h2>
                            <p className="mt-1.5 text-xs leading-5 text-slate-400 sm:text-sm">
                                Version {app.version || 'latest'} · Scan this
                                code with your Android device.
                            </p>

                            <div className="mt-3 rounded-2xl border border-amber-400/15 bg-amber-500/5 p-3 text-left sm:mt-4 sm:p-4">
                                <p className="text-xs font-semibold text-amber-100 sm:text-sm">
                                    Installing outside your current app store
                                </p>
                                <ol className="mt-2 space-y-1 text-[11px] leading-4.5 text-slate-400 sm:space-y-1.5 sm:text-xs sm:leading-5">
                                    <li>
                                        <strong className="text-slate-300">
                                            1.
                                        </strong>{' '}
                                        Download the APK on your Android device.
                                    </li>
                                    <li>
                                        <strong className="text-slate-300">
                                            2.
                                        </strong>{' '}
                                        Android may ask you to allow installs
                                        from the browser or file manager you
                                        used.
                                    </li>
                                    <li>
                                        <strong className="text-slate-300">
                                            3.
                                        </strong>{' '}
                                        Enable that permission only for the app
                                        you trust, install the APK, then you can
                                        disable it again.
                                    </li>
                                </ol>
                                <p className="mt-2 text-[10px] leading-4 text-slate-500 sm:text-[11px]">
                                    The exact Settings name varies by Android
                                    version and manufacturer. Luma Store does
                                    not ask you to disable Play Protect or other
                                    device security.
                                </p>
                            </div>

                            <div className="mx-auto mt-3 w-fit rounded-2xl bg-white p-2 sm:mt-4 sm:rounded-3xl sm:p-3">
                                <img
                                    src={
                                        'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=' +
                                        encodeURIComponent(androidQrUrl)
                                    }
                                    alt={'QR code to download ' + name}
                                    width={240}
                                    height={240}
                                    className="h-[clamp(9rem,28dvh,13rem)] w-[clamp(9rem,28dvh,13rem)]"
                                />
                            </div>
                        </div>

                        <div className="shrink-0 border-t border-white/10 bg-[#0d131d]/95 p-3 backdrop-blur sm:p-4">
                            <div className="grid gap-2 sm:grid-cols-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        void navigator.clipboard.writeText(
                                            androidQrUrl
                                        )
                                    }
                                    className="glass-action min-h-11 w-full px-4 py-2.5 text-sm"
                                >
                                    Copy link
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        window.location.assign(androidQrUrl)
                                    }
                                    className="min-h-11 w-full rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white"
                                >
                                    Download here instead
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {screenshotIndex !== null && screenshots[screenshotIndex] && (
                <div
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget)
                            setScreenshotIndex(null)
                    }}
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-md"
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Screenshot preview"
                        className="relative flex h-full w-full max-w-6xl items-center justify-center"
                    >
                        <button
                            type="button"
                            onClick={() => setScreenshotIndex(null)}
                            className="absolute right-2 top-2 z-10 h-10 w-10 rounded-full bg-slate-950/80 text-xl text-white"
                            aria-label="Close"
                        >
                            ×
                        </button>
                        {screenshots.length > 1 && (
                            <button
                                type="button"
                                onClick={() =>
                                    setScreenshotIndex(
                                        (screenshotIndex -
                                            1 +
                                            screenshots.length) %
                                            screenshots.length
                                    )
                                }
                                className="absolute left-2 z-10 h-11 w-11 rounded-full bg-slate-950/80 text-2xl text-white"
                                aria-label="Previous"
                            >
                                ‹
                            </button>
                        )}
                        <img
                            src={screenshots[screenshotIndex]}
                            alt={name + ' screenshot ' + (screenshotIndex + 1)}
                            className="max-h-[90vh] max-w-full rounded-2xl object-contain"
                        />
                        {screenshots.length > 1 && (
                            <button
                                type="button"
                                onClick={() =>
                                    setScreenshotIndex(
                                        (screenshotIndex + 1) %
                                            screenshots.length
                                    )
                                }
                                className="absolute right-2 z-10 h-11 w-11 rounded-full bg-slate-950/80 text-2xl text-white"
                                aria-label="Next"
                            >
                                ›
                            </button>
                        )}
                        <span className="absolute bottom-2 rounded-full bg-slate-950/80 px-3 py-1 text-xs text-slate-300">
                            {screenshotIndex + 1} / {screenshots.length}
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}

function permissionTone(permission: string) {
    const value = permission.toUpperCase()

    if (
        value.includes('CAMERA') ||
        value.includes('RECORD_AUDIO') ||
        value.includes('ACCESS_FINE_LOCATION') ||
        value.includes('ACCESS_COARSE_LOCATION') ||
        value.includes('ACCESS_BACKGROUND_LOCATION') ||
        value.includes('READ_CONTACTS') ||
        value.includes('WRITE_CONTACTS') ||
        value.includes('READ_SMS') ||
        value.includes('SEND_SMS') ||
        value.includes('RECEIVE_SMS') ||
        value.includes('READ_CALL_LOG') ||
        value.includes('WRITE_CALL_LOG') ||
        value.includes('CALL_PHONE') ||
        value.includes('ANSWER_PHONE_CALLS') ||
        value.includes('READ_PHONE_STATE') ||
        value.includes('MANAGE_EXTERNAL_STORAGE') ||
        value.includes('REQUEST_INSTALL_PACKAGES') ||
        value.includes('SYSTEM_ALERT_WINDOW') ||
        value.includes('BIND_ACCESSIBILITY_SERVICE')
    ) {
        return 'border-rose-400/25 bg-rose-500/10 text-rose-200'
    }

    if (
        value.includes('READ_EXTERNAL_STORAGE') ||
        value.includes('WRITE_EXTERNAL_STORAGE') ||
        value.includes('READ_MEDIA') ||
        value.includes('POST_NOTIFICATIONS') ||
        value.includes('BLUETOOTH') ||
        value.includes('NEARBY') ||
        value.includes('BODY_SENSORS') ||
        value.includes('ACTIVITY_RECOGNITION') ||
        value.includes('USE_EXACT_ALARM') ||
        value.includes('SCHEDULE_EXACT_ALARM')
    ) {
        return 'border-amber-400/25 bg-amber-500/10 text-amber-200'
    }

    if (
        value.includes('INTERNET') ||
        value.includes('ACCESS_NETWORK_STATE') ||
        value.includes('ACCESS_WIFI_STATE') ||
        value.includes('FOREGROUND_SERVICE') ||
        value.includes('WAKE_LOCK') ||
        value.includes('VIBRATE')
    ) {
        return 'border-indigo-400/25 bg-indigo-500/10 text-indigo-200'
    }

    return 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200'
}

function AndroidPermissions({ permissions }: { permissions: string[] }) {
    return (
        <div className="rounded-2xl border border-white/10 bg-slate-950/25 p-4 sm:col-span-2 lg:col-span-3">
            <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-400" />
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Android permissions
                </p>
            </div>

            {permissions.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                    {permissions.map((permission) => (
                        <span
                            key={permission}
                            className={
                                'max-w-full break-all rounded-full border px-3 py-1.5 text-xs font-medium ' +
                                permissionTone(permission)
                            }
                        >
                            {permission.replace(/^android\.permission\./i, '')}
                        </span>
                    ))}
                </div>
            ) : (
                <p className="mt-2 text-sm font-medium text-slate-400">
                    Not available yet
                </p>
            )}
        </div>
    )
}

function TrustItem({
    label,
    value,
    tone,
}: {
    label: string
    value: string
    tone: 'good' | 'warn' | 'neutral'
}) {
    const style =
        tone === 'good'
            ? 'border-emerald-400/15 bg-emerald-500/5'
            : tone === 'warn'
              ? 'border-amber-400/20 bg-amber-500/10'
              : 'border-white/10 bg-slate-950/25'
    const dot =
        tone === 'good'
            ? 'bg-emerald-400'
            : tone === 'warn'
              ? 'bg-amber-400'
              : 'bg-slate-500'
    return (
        <div className={'min-w-0 rounded-2xl border p-4 ' + style}>
            <div className="flex items-center gap-2">
                <span className={'h-2 w-2 shrink-0 rounded-full ' + dot} />
                <p className="min-w-0 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {label}
                </p>
            </div>
            <p className="mt-2 min-w-0 [overflow-wrap:anywhere] text-sm font-medium text-slate-200">
                {value}
            </p>
        </div>
    )
}
