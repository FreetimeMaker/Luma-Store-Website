'use client'

import Link from 'next/link'
import React, { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type SubmissionStatus =
    | 'Draft'
    | 'Pending'
    | 'In Review'
    | 'Changes Requested'
    | 'Approved'
    | 'Rejected'
    | 'Archived'
type AppPlatform = 'Android' | 'Windows' | 'Linux'
type ArtifactInputMode = 'link' | 'upload'
type PlatformMetadataInput = {
    repoUrl: string
    title: string
    shortDescription: string
    fullDescription: string
    changelog: string
    screenshotsText: string
    featureGraphicUrl: string
}
type PlatformArtifact = {
    platform: AppPlatform
    packageType: 'apk' | 'exe' | 'deb' | 'rpm' | 'appimage'
    downloadUrl: string
    repoUrl?: string
    metadata?: Omit<
        PlatformMetadataInput,
        'repoUrl' | 'screenshotsText' | 'featureGraphicUrl'
    > & { screenshots: string[]; featureGraphic: string | null }
}

type LocalizedMetadata = {
    locale: string
    title: string
    shortDescription: string
    fullDescription: string
    changelog: string
    screenshots: string[]
}

type LocalizedMetadataInput = Omit<LocalizedMetadata, 'screenshots'> & {
    screenshotsText: string
}

type AppSubmission = {
    id: string
    name: string
    shortDescription: string
    description: string
    link: string
    status: SubmissionStatus
    submittedAt: string
    category: string
    categories: string[]
    licenseType: string
    iconUrl: string
    version: string
    platform: string
    platforms: PlatformArtifact[]
    separatePlatformRepos: boolean
    linuxPackageBase: string
    downloadUrl: string
    changelog: string
    packageName: string
    versionCode: string
    screenshots: string[]
    localizedMetadata: LocalizedMetadata[]
    repoUrl: string
    websiteUrl: string
    issueTrackerUrl: string
    translationUrl: string
    authorName: string
    authorEmail: string
    authorWebsite: string
    donateUrl: string
    liberapay: string
    opencollective: string
    bitcoin: string
    litecoin: string
}

type LumaSubmissionRow = {
    id: string
    name: string
    short_description: string | null
    description: string
    link: string | null
    status: SubmissionStatus
    submitted_at: string
    category: string
    categories: unknown
    license_type: string | null
    closed_source: boolean | null
    icon_url: string | null
    version: string | null
    platform: string | null
    platforms: unknown
    separate_platform_repos: boolean | null
    linux_package_base: string | null
    download_url: string | null
    changelog: string | null
    package_name: string | null
    version_code: number | string | null
    screenshots: unknown
    localized_metadata: unknown
    repo_url: string | null
    website_url: string | null
    issue_tracker_url: string | null
    translation_url: string | null
    author_name: string | null
    author_email: string | null
    author_website: string | null
    donate_url: string | null
    liberapay: string | null
    opencollective: string | null
    bitcoin: string | null
    litecoin: string | null
}

type DownloadStats = {
    app_id: string
    total: number
    today: number
    this_month: number
    this_year: number
}

type FastlaneMetadata = {
    title: string
    shortDescription: string
    fullDescription: string
    changelog: string
    screenshots: string[]
    featureGraphic: string | null
    locale: string
    branch: string
}

const FDROID_CATEGORIES = [
    'Action Game',
    'AI Chat',
    'Alarm Clock',
    'Ambient Sound',
    'App Manager',
    'App Store & Updater',
    'Battery',
    'Board Game',
    'Bookmark',
    'Browser',
    'Calculator',
    'Calendar & Agenda',
    'Camera',
    'Card Game',
    'Cast',
    'Casual Game',
    'Clock',
    'Cloud Storage & File Sync',
    'Code & Forge',
    'Connectivity',
    'Contact',
    'Covid',
    'Development',
    'Dice',
    'Diet',
    'DNS & Hosts',
    'Download',
    'Draw',
    'Ebook Reader',
    'Educational Game',
    'Email',
    'Emulator',
    'File Encryption & Vault',
    'File Manager',
    'File Transfer',
    'Firewall',
    'Finance Manager',
    'Flashlight',
    'Forum',
    'Gallery',
    'Game Helper',
    'Graphics',
    'Habit Tracker',
    'Health Manager',
    'Icon Pack',
    'Internet',
    'Inventory',
    'Keyboard & IME',
    'Launcher',
    'Local Media Player',
    'Location Tracker & Sharer',
    'Lyrics',
    'Market & Price',
    'Messaging',
    'Medication',
    'Meditation',
    'Mental Health',
    'Multimedia',
    'Music Practice Tool',
    'Navigation',
    'Network Analyzer',
    'News',
    'Note',
    'Notification',
    'OCR',
    'Online Media Player',
    'Party Game',
    'Pass Wallet',
    'Password & 2FA',
    'Phone & SMS',
    'Platformer Game',
    'Podcast',
    'Public Transport',
    'Push',
    'Puzzle Game',
    'Radio',
    'Reading',
    'Recipe Manager',
    'Recorder',
    'Remote Access',
    'Remote Controller',
    'Religion',
    'Role-Playing Game',
    'Science & Education',
    'Security',
    'Schedule',
    'Shooter Game',
    'Shopping List',
    'Social Network',
    'Sport Game',
    'Sports & Health',
    'Stopwatch',
    'Strategy Game',
    'System',
    'Task',
    'Text Editor',
    'Text Encryption',
    'Text to Speech',
    'Theming',
    'Time Tracker',
    'Timer',
    'Translation & Dictionary',
    'Unit Convertor',
    'Visual Novel',
    'Voice & Video Chat',
    'Volume',
    'VPN & Proxy',
    'Wallet',
    'Wallpaper',
    'Weather',
    'Workout',
    'Word Game',
    'Writing',
] as const

const LICENSE_OPTIONS = [
    ['MIT', 'MIT License'],
    ['Apache-2.0', 'Apache License 2.0'],
    ['GPL-2.0-only', 'GNU GPL v2 only'],
    ['GPL-2.0-or-later', 'GNU GPL v2 or later'],
    ['GPL-3.0-only', 'GNU GPL v3 only'],
    ['GPL-3.0-or-later', 'GNU GPL v3 or later'],
    ['LGPL-2.1-only', 'GNU LGPL v2.1 only'],
    ['LGPL-2.1-or-later', 'GNU LGPL v2.1 or later'],
    ['LGPL-3.0-only', 'GNU LGPL v3 only'],
    ['LGPL-3.0-or-later', 'GNU LGPL v3 or later'],
    ['AGPL-3.0-only', 'GNU AGPL v3 only'],
    ['AGPL-3.0-or-later', 'GNU AGPL v3 or later'],
    ['MPL-2.0', 'Mozilla Public License 2.0'],
    ['BSD-2-Clause', 'BSD 2-Clause'],
    ['BSD-3-Clause', 'BSD 3-Clause'],
    ['ISC', 'ISC License'],
    ['Unlicense', 'The Unlicense'],
    ['CC0-1.0', 'CC0 1.0'],
    ['EPL-2.0', 'Eclipse Public License 2.0'],
    ['EUPL-1.2', 'European Union Public Licence 1.2'],
    ['Zlib', 'zlib License'],
    ['BSL-1.0', 'Boost Software License 1.0'],
    ['Artistic-2.0', 'Artistic License 2.0'],
] as const

const fieldClass = 'glass-input'
const cardClass = 'glass-panel'

function asStringArray(value: unknown): string[] {
    return Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string')
        : []
}

function parseLocalizedMetadata(value: unknown): LocalizedMetadata[] {
    if (!Array.isArray(value)) return []
    return value.flatMap((item) => {
        if (!item || typeof item !== 'object') return []
        const row = item as Record<string, unknown>
        if (typeof row.locale !== 'string') return []
        return [
            {
                locale: row.locale,
                title: typeof row.title === 'string' ? row.title : '',
                shortDescription:
                    typeof row.shortDescription === 'string'
                        ? row.shortDescription
                        : '',
                fullDescription:
                    typeof row.fullDescription === 'string'
                        ? row.fullDescription
                        : '',
                changelog:
                    typeof row.changelog === 'string' ? row.changelog : '',
                screenshots: asStringArray(row.screenshots),
            },
        ]
    })
}

function parsePlatformArtifacts(
    value: unknown,
    legacyPlatform: string | null,
    legacyUrl: string | null,
    legacyLinuxBase: string | null
): PlatformArtifact[] {
    if (Array.isArray(value))
        return value.flatMap((entry) => {
            if (!entry || typeof entry !== 'object') return []
            const item = entry as Record<string, unknown>
            const platform = item.platform
            if (
                platform !== 'Android' &&
                platform !== 'Windows' &&
                platform !== 'Linux'
            )
                return []

            const packageType = String(
                item.packageType ??
                    item.package_type ??
                    (platform === 'Android'
                        ? 'apk'
                        : platform === 'Windows'
                          ? 'exe'
                          : legacyLinuxBase === 'RPM-based'
                            ? 'rpm'
                            : 'deb')
            ) as PlatformArtifact['packageType']
            const downloadUrl = String(
                item.downloadUrl ?? item.download_url ?? ''
            )
            if (!downloadUrl) return []

            const rawRepoUrl = item.repoUrl ?? item.repo_url
            const repoUrl =
                typeof rawRepoUrl === 'string' ? rawRepoUrl : undefined
            const rawMetadata = item.metadata
            let metadata: PlatformArtifact['metadata'] = undefined

            if (rawMetadata && typeof rawMetadata === 'object') {
                const row = rawMetadata as Record<string, unknown>
                metadata = {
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
                    changelog:
                        typeof row.changelog === 'string' ? row.changelog : '',
                    screenshots: asStringArray(row.screenshots),
                    featureGraphic:
                        typeof row.featureGraphic === 'string'
                            ? row.featureGraphic
                            : typeof row.feature_graphic === 'string'
                              ? row.feature_graphic
                              : null,
                }
            }

            return [
                {
                    platform,
                    packageType,
                    downloadUrl,
                    ...(repoUrl ? { repoUrl } : {}),
                    ...(metadata ? { metadata } : {}),
                },
            ]
        })

    if (!legacyPlatform || !legacyUrl) return []
    const platform = legacyPlatform as AppPlatform
    return [
        {
            platform,
            packageType:
                platform === 'Android'
                    ? 'apk'
                    : platform === 'Windows'
                      ? 'exe'
                      : legacyLinuxBase === 'RPM-based'
                        ? 'rpm'
                        : 'deb',
            downloadUrl: legacyUrl,
        },
    ]
}

function rowToApp(item: LumaSubmissionRow): AppSubmission {
    return {
        id: item.id,
        name: item.name,
        shortDescription: item.short_description || '',
        description: item.description,
        link: item.link || '',
        status: item.status,
        submittedAt: item.submitted_at,
        category: item.category,
        categories: asStringArray(item.categories).length
            ? asStringArray(item.categories)
            : [item.category],
        licenseType: item.license_type || '',
        iconUrl: item.icon_url || '',
        version: item.version || '',
        platform: item.platform || '',
        platforms: parsePlatformArtifacts(
            item.platforms,
            item.platform,
            item.download_url,
            item.linux_package_base
        ),
        separatePlatformRepos:
            item.separate_platform_repos === true ||
            parsePlatformArtifacts(
                item.platforms,
                item.platform,
                item.download_url,
                item.linux_package_base
            ).some((platform) =>
                Boolean(platform.repoUrl || platform.metadata)
            ),
        linuxPackageBase: item.linux_package_base || '',
        downloadUrl: item.download_url || '',
        changelog: item.changelog || '',
        packageName: item.package_name || '',
        versionCode: item.version_code == null ? '' : String(item.version_code),
        screenshots: asStringArray(item.screenshots),
        localizedMetadata: parseLocalizedMetadata(item.localized_metadata),
        repoUrl: item.repo_url || item.link || '',
        websiteUrl: item.website_url || '',
        issueTrackerUrl: item.issue_tracker_url || '',
        translationUrl: item.translation_url || '',
        authorName: item.author_name || '',
        authorEmail: item.author_email || '',
        authorWebsite: item.author_website || '',
        donateUrl: item.donate_url || '',
        liberapay: item.liberapay || '',
        opencollective: item.opencollective || '',
        bitcoin: item.bitcoin || '',
        litecoin: item.litecoin || '',
    }
}

function githubRepository(projectUrl: string): {
    owner: string
    repo: string
    branches: string[]
} {
    let parsed: URL
    try {
        parsed = new URL(projectUrl.trim())
    } catch {
        throw new Error('Please enter a valid GitHub repository URL.')
    }
    if (parsed.hostname.toLowerCase() !== 'github.com')
        throw new Error(
            'Fastlane metadata is currently read from GitHub repositories. Please use a github.com repository URL.'
        )
    const parts = parsed.pathname.split('/').filter(Boolean)
    if (parts.length < 2)
        throw new Error('Please enter the URL of a GitHub repository.')
    const branchFromUrl =
        parts[2] === 'tree' && parts[3] ? decodeURIComponent(parts[3]) : null
    return {
        owner: parts[0],
        repo: parts[1].replace(/\.git$/i, ''),
        branches: Array.from(
            new Set([branchFromUrl, 'main', 'master'].filter(Boolean))
        ) as string[],
    }
}

async function fetchText(url: string): Promise<string | null> {
    try {
        const response = await fetch(url, { cache: 'no-store' })
        if (!response.ok) return null
        const value = (await response.text()).trim()
        return value || null
    } catch {
        return null
    }
}

async function fetchFeatureGraphic(
    owner: string,
    repo: string,
    branch: string,
    locale: string
): Promise<string | null> {
    const base = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/fastlane/metadata/android/${locale}/images`
    for (const name of [
        'featureGraphic.png',
        'featureGraphic.webp',
        'featureGraphic.jpg',
        'featureGraphic.jpeg',
    ]) {
        const response = await fetch(`${base}/${name}`, { cache: 'no-store' })
        if (response.ok) return `${base}/${name}`
    }
    return null
}

async function fetchPhoneScreenshots(
    owner: string,
    repo: string,
    branch: string,
    locale: string
): Promise<string[]> {
    const path = `fastlane/metadata/android/${locale}/images/phoneScreenshots`
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path}?ref=${encodeURIComponent(branch)}`
    try {
        const response = await fetch(apiUrl, {
            cache: 'no-store',
            headers: { Accept: 'application/vnd.github+json' },
        })
        if (!response.ok) return []
        const data = await response.json()
        if (!Array.isArray(data)) return []
        return data
            .filter(
                (item) =>
                    item?.type === 'file' &&
                    typeof item?.name === 'string' &&
                    /\.(png|jpe?g)$/i.test(item.name)
            )
            .sort((a, b) => String(a.name).localeCompare(String(b.name)))
            .map((item) => item.download_url)
            .filter(
                (url): url is string =>
                    typeof url === 'string' && url.length > 0
            )
    } catch {
        return []
    }
}

async function fetchFastlaneMetadata(
    projectUrl: string,
    versionCode: string
): Promise<FastlaneMetadata> {
    const numericVersionCode = Number(versionCode)
    if (!Number.isInteger(numericVersionCode) || numericVersionCode <= 0)
        throw new Error(
            'Enter a positive Android versionCode before checking Fastlane metadata.'
        )
    const { owner, repo, branches } = githubRepository(projectUrl)
    for (const branch of branches) {
        for (const locale of ['en-US', 'en-GB', 'de-DE', 'en', 'de']) {
            const base = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/fastlane/metadata/android/${locale}`
            const title = await fetchText(`${base}/title.txt`)
            if (!title) continue
            const shortDescription = await fetchText(
                `${base}/short_description.txt`
            )
            const fullDescription = await fetchText(
                `${base}/full_description.txt`
            )
            if (!shortDescription || !fullDescription) continue
            const changelog =
                (await fetchText(
                    `${base}/changelogs/${numericVersionCode}.txt`
                )) ?? (await fetchText(`${base}/changelogs/default.txt`))
            if (!changelog) continue
            const screenshots = await fetchPhoneScreenshots(
                owner,
                repo,
                branch,
                locale
            )
            if (screenshots.length > 0) {
                const featureGraphic = await fetchFeatureGraphic(
                    owner,
                    repo,
                    branch,
                    locale
                )
                return {
                    title,
                    shortDescription,
                    fullDescription,
                    changelog,
                    screenshots,
                    featureGraphic,
                    locale,
                    branch,
                }
            }
        }
    }
    throw new Error(
        'Fastlane metadata is incomplete. Luma Store requires title.txt, short_description.txt, full_description.txt, a changelog for the versionCode (or default.txt), and at least one phone screenshot.'
    )
}

export default function LumaDeveloperPortal() {
    const supabase = useMemo(() => createClient(), [])
    const [step, setStep] = useState(1)
    const [appName, setAppName] = useState('')
    const [appLink, setAppLink] = useState('')
    const [appCategories, setAppCategories] = useState<string[]>([])
    const [appLicenseType, setAppLicenseType] = useState('')
    const [appIconUrl, setAppIconUrl] = useState('')
    const [iconPreviewError, setIconPreviewError] = useState(false)
    const [appVersion, setAppVersion] = useState('')
    const [appPlatforms, setAppPlatforms] = useState<AppPlatform[]>(['Android'])
    const [separatePlatformRepos, setSeparatePlatformRepos] = useState(false)
    const emptyPlatformMetadata = (): PlatformMetadataInput => ({
        repoUrl: '',
        title: '',
        shortDescription: '',
        fullDescription: '',
        changelog: '',
        screenshotsText: '',
        featureGraphicUrl: '',
    })
    const [platformMetadata, setPlatformMetadata] = useState<
        Record<AppPlatform, PlatformMetadataInput>
    >({
        Android: emptyPlatformMetadata(),
        Windows: emptyPlatformMetadata(),
        Linux: emptyPlatformMetadata(),
    })
    const [androidDownloadUrl, setAndroidDownloadUrl] = useState('')
    const [windowsDownloadUrl, setWindowsDownloadUrl] = useState('')
    const [linuxDebUrl, setLinuxDebUrl] = useState('')
    const [linuxRpmUrl, setLinuxRpmUrl] = useState('')
    const [linuxAppImageUrl, setLinuxAppImageUrl] = useState('')
    const [appPackageName, setAppPackageName] = useState('')
    const [appVersionCode, setAppVersionCode] = useState('')
    const [websiteUrl, setWebsiteUrl] = useState('')
    const [issueTrackerUrl, setIssueTrackerUrl] = useState('')
    const [translationUrl, setTranslationUrl] = useState('')
    const [authorName, setAuthorName] = useState('')
    const [authorEmail, setAuthorEmail] = useState('')
    const [authorWebsite, setAuthorWebsite] = useState('')
    const [donateUrl, setDonateUrl] = useState('')
    const [liberapay, setLiberapay] = useState('')
    const [opencollective, setOpencollective] = useState('')
    const [bitcoin, setBitcoin] = useState('')
    const [litecoin, setLitecoin] = useState('')
    const [closedTitle, setClosedTitle] = useState('')
    const [closedShortDescription, setClosedShortDescription] = useState('')
    const [closedFullDescription, setClosedFullDescription] = useState('')
    const [closedChangelog, setClosedChangelog] = useState('')
    const [closedScreenshotsText, setClosedScreenshotsText] = useState('')
    const [additionalClosedMetadata, setAdditionalClosedMetadata] = useState<
        LocalizedMetadataInput[]
    >([])
    const [fastlaneMetadata, setFastlaneMetadata] =
        useState<FastlaneMetadata | null>(null)
    const [fastlaneError, setFastlaneError] = useState<string | null>(null)
    const [fastlaneLoading, setFastlaneLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitted, setSubmitted] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editingStatus, setEditingStatus] = useState<SubmissionStatus | null>(
        null
    )
    const [myApps, setMyApps] = useState<AppSubmission[]>([])
    const [loadingApps, setLoadingApps] = useState(true)
    const [downloadStats, setDownloadStats] = useState<
        Record<string, DownloadStats>
    >({})
    const [developerBadgePlatform, setDeveloperBadgePlatform] = useState('all')
    const [submissionStoreIds, setSubmissionStoreIds] = useState<
        Record<string, string>
    >({})
    const [developerId, setDeveloperId] = useState<string | null>(null)
    const [developerName, setDeveloperName] = useState<string | null>(null)
    const [draftId, setDraftId] = useState<string | null>(null)
    const [savingDraft, setSavingDraft] = useState(false)
    const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null)
    const [artifactInputMode, setArtifactInputMode] =
        useState<ArtifactInputMode>('link')
    const [uploadingArtifact, setUploadingArtifact] = useState<string | null>(
        null
    )
    const [artifactUploadError, setArtifactUploadError] = useState<
        string | null
    >(null)
    const formTopRef = React.useRef<HTMLFormElement>(null)

    const isAndroid = true
    const isWindows = false
    const isLinux = false
    const manualStoreMetadata = false
    const platformDetails = (
        platform: AppPlatform,
        androidOverride: FastlaneMetadata | null = fastlaneMetadata
    ) => {
        const item = platformMetadata[platform]
        const repoPart = separatePlatformRepos
            ? { repoUrl: item.repoUrl.trim() }
            : {}
        if (platform === 'Android') {
            if (!androidOverride) return repoPart
            return {
                ...repoPart,
                metadata: {
                    title: androidOverride.title.trim(),
                    shortDescription: androidOverride.shortDescription.trim(),
                    fullDescription: androidOverride.fullDescription.trim(),
                    changelog: androidOverride.changelog.trim(),
                    screenshots: androidOverride.screenshots,
                    featureGraphic: androidOverride.featureGraphic,
                },
            }
        }
        const manual = separatePlatformRepos
            ? item
            : {
                  ...item,
                  title: closedTitle,
                  shortDescription: closedShortDescription,
                  fullDescription: closedFullDescription,
                  changelog: closedChangelog,
                  screenshotsText: closedScreenshotsText,
              }
        return {
            ...repoPart,
            metadata: {
                title: manual.title.trim(),
                shortDescription: manual.shortDescription.trim(),
                fullDescription: manual.fullDescription.trim(),
                changelog: manual.changelog.trim(),
                screenshots: manual.screenshotsText
                    .split(/\\r?\\n/)
                    .map((value) => value.trim())
                    .filter(Boolean),
                featureGraphic: null,
            },
        }
    }
    const uploadArtifactFile = async (
        file: File,
        platform: AppPlatform,
        packageType: 'apk' | 'exe' | 'deb' | 'rpm' | 'appimage',
        setUrl: (value: string) => void
    ) => {
        const uploadKey = `${platform}-${packageType}`
        setUploadingArtifact(uploadKey)
        setArtifactUploadError(null)
        try {
            const {
                data: { session },
            } = await supabase.auth.getSession()
            if (!session?.access_token)
                throw new Error(
                    'Your login session expired. Please sign in again.'
                )

            const response = await fetch('/api/luma/upload-url', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                    fileName: file.name,
                    platform,
                    packageType,
                }),
            })
            const payload = (await response.json()) as {
                path?: string
                token?: string
                publicUrl?: string
                error?: string
            }
            if (
                !response.ok ||
                !payload.path ||
                !payload.token ||
                !payload.publicUrl
            ) {
                throw new Error(
                    payload.error || 'Could not prepare file upload.'
                )
            }

            const { error: uploadError } = await supabase.storage
                .from('luma-apps')
                .uploadToSignedUrl(payload.path, payload.token, file, {
                    contentType: file.type || 'application/octet-stream',
                })
            if (uploadError) throw uploadError

            setUrl(payload.publicUrl)
        } catch (error) {
            setArtifactUploadError(
                error instanceof Error ? error.message : 'File upload failed.'
            )
        } finally {
            setUploadingArtifact(null)
        }
    }

    const buildPlatformArtifacts = (
        androidOverride: FastlaneMetadata | null = fastlaneMetadata
    ): PlatformArtifact[] => [
        ...(isAndroid && androidDownloadUrl.trim()
            ? [
                  {
                      platform: 'Android' as const,
                      packageType: 'apk' as const,
                      downloadUrl: androidDownloadUrl.trim(),
                      ...platformDetails('Android', androidOverride),
                  },
              ]
            : []),
        ...(isWindows && windowsDownloadUrl.trim()
            ? [
                  {
                      platform: 'Windows' as const,
                      packageType: 'exe' as const,
                      downloadUrl: windowsDownloadUrl.trim(),
                      ...platformDetails('Windows', androidOverride),
                  },
              ]
            : []),
        ...(isLinux && linuxDebUrl.trim()
            ? [
                  {
                      platform: 'Linux' as const,
                      packageType: 'deb' as const,
                      downloadUrl: linuxDebUrl.trim(),
                      ...platformDetails('Linux', androidOverride),
                  },
              ]
            : []),
        ...(isLinux && linuxRpmUrl.trim()
            ? [
                  {
                      platform: 'Linux' as const,
                      packageType: 'rpm' as const,
                      downloadUrl: linuxRpmUrl.trim(),
                      ...platformDetails('Linux', androidOverride),
                  },
              ]
            : []),
        ...(isLinux && linuxAppImageUrl.trim()
            ? [
                  {
                      platform: 'Linux' as const,
                      packageType: 'appimage' as const,
                      downloadUrl: linuxAppImageUrl.trim(),
                      ...platformDetails('Linux', androidOverride),
                  },
              ]
            : []),
    ]
    const platformArtifacts = buildPlatformArtifacts()
    const validAndroidMetadata =
        !isAndroid ||
        (/^([A-Za-z][A-Za-z0-9_]*\.)+[A-Za-z][A-Za-z0-9_]*$/.test(
            appPackageName.trim()
        ) &&
            /^\d+$/.test(appVersionCode.trim()) &&
            Number(appVersionCode) > 0)
    const invalidateFastlane = () => {
        setFastlaneMetadata(null)
        setFastlaneError(null)
    }
    const saveDraft = async (draftStep = step) => {
        setSavingDraft(true)
        try {
            const {
                data: { session },
            } = await supabase.auth.getSession()
            if (!session?.access_token)
                throw new Error(
                    'Your login session expired. Please sign in again.'
                )
            const submission = {
                name: appName.trim() || closedTitle.trim() || 'Untitled draft',
                short_description: closedShortDescription.trim() || null,
                description: closedFullDescription.trim() || null,
                link: appLink.trim() || null,
                repo_url: appLink.trim() || null,
                source_code_url: appLink.trim() || null,
                categories: appCategories,
                category: appCategories[0] || null,
                subcategory: null,
                license_type: appLicenseType || null,
                closed_source: false,
                icon_url: appIconUrl.trim() || null,
                version: appVersion.trim() || null,
                platform: appPlatforms[0] || null,
                platforms: platformArtifacts,
                separate_platform_repos: separatePlatformRepos,
                linux_package_base: null,
                download_url: platformArtifacts[0]?.downloadUrl || null,
                package_name: isAndroid ? appPackageName.trim() || null : null,
                version_code:
                    isAndroid && /^\d+$/.test(appVersionCode.trim())
                        ? Number(appVersionCode)
                        : null,
                website_url: websiteUrl.trim() || null,
                issue_tracker_url: issueTrackerUrl.trim() || null,
                translation_url: translationUrl.trim() || null,
                author_name: authorName.trim() || null,
                author_email: authorEmail.trim() || null,
                author_website: authorWebsite.trim() || null,
            }
            const response = await fetch('/api/luma/submissions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                    submission,
                    editingId: draftId,
                    draft: true,
                    draftStep,
                }),
            })
            const result = (await response.json()) as {
                submission?: LumaSubmissionRow
                error?: string
            }
            if (!response.ok || !result.submission)
                throw new Error(result.error || 'Draft could not be saved')
            setDraftId(result.submission.id)
            setEditingId(result.submission.id)
            setEditingStatus('Draft')
            setDraftSavedAt(new Date().toLocaleTimeString())
        } catch (error) {
            alert(
                error instanceof Error
                    ? `Failed to save draft: ${error.message}`
                    : 'Failed to save draft.'
            )
        } finally {
            setSavingDraft(false)
        }
    }

    const goToStep = (nextStep: number) => {
        void saveDraft(nextStep)
        setStep(nextStep)
        requestAnimationFrame(() => {
            formTopRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            })
        })
    }

    useEffect(() => {
        async function fetchApps() {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) {
                setLoadingApps(false)
                return
            }
            setDeveloperId(user.id)
            const {
                data: { session },
            } = await supabase.auth.getSession()
            if (session?.access_token) {
                const statsResponse = await fetch('/api/luma/download-stats', {
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    cache: 'no-store',
                })
                if (statsResponse.ok) {
                    const statsPayload = (await statsResponse.json()) as {
                        stats?: Record<string, DownloadStats>
                        submissionStoreIds?: Record<string, string>
                    }
                    setDownloadStats(statsPayload.stats ?? {})
                    setSubmissionStoreIds(statsPayload.submissionStoreIds ?? {})
                }
            }
            const [
                { data, error },
                { data: storeApps, error: storeAppsError },
            ] = await Promise.all([
                supabase
                    .from('luma_submissions')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('submitted_at', { ascending: false }),
                supabase
                    .from('store_apps')
                    .select('id,luma_submission_id,developer_name')
                    .eq('developer_id', user.id)
                    .not('luma_submission_id', 'is', null),
            ])

            if (!error && data) {
                const resolvedDeveloperName =
                    (storeApps ?? [])
                        .map((item: { developer_name?: string | null }) =>
                            item.developer_name?.trim()
                        )
                        .find(Boolean) || null
                setDeveloperName(resolvedDeveloperName)
                const canonicalSubmissionIds = new Set(
                    (storeApps ?? [])
                        .map(
                            (item: { luma_submission_id: string | null }) =>
                                item.luma_submission_id
                        )
                        .filter(
                            (id: string | null): id is string =>
                                typeof id === 'string' && id.length > 0
                        )
                )

                const rows = (data as LumaSubmissionRow[]).filter(
                    (item) => item.closed_source !== true
                )
                const canonicalRows = !storeAppsError
                    ? rows.filter(
                          (item) =>
                              item.status !== 'Approved' ||
                              canonicalSubmissionIds.has(item.id)
                      )
                    : rows

                const seenApprovedApps = new Set<string>()
                const visibleSubmissions = canonicalRows.filter((item) => {
                    if (item.status !== 'Approved') return true

                    const appKey =
                        item.package_name?.trim().toLowerCase() ||
                        `${item.name.trim().toLowerCase()}|${(item.platform ?? '').trim().toLowerCase()}`

                    if (seenApprovedApps.has(appKey)) return false
                    seenApprovedApps.add(appKey)
                    return true
                })

                setMyApps(visibleSubmissions.map(rowToApp))
            }
            setLoadingApps(false)
        }
        void fetchApps()
    }, [supabase])

    const resetForm = () => {
        setStep(1)
        setAppName('')
        setAppLink('')
        setAppCategories([])
        setAppLicenseType('')
        setAppIconUrl('')
        setIconPreviewError(false)
        setAppVersion('')
        setAppPlatforms(['Android'])
        setSeparatePlatformRepos(false)
        setPlatformMetadata({
            Android: emptyPlatformMetadata(),
            Windows: emptyPlatformMetadata(),
            Linux: emptyPlatformMetadata(),
        })
        setAndroidDownloadUrl('')
        setWindowsDownloadUrl('')
        setLinuxDebUrl('')
        setLinuxRpmUrl('')
        setLinuxAppImageUrl('')
        setAppPackageName('')
        setAppVersionCode('')
        setWebsiteUrl('')
        setIssueTrackerUrl('')
        setTranslationUrl('')
        setAuthorName('')
        setAuthorEmail('')
        setAuthorWebsite('')
        setDonateUrl('')
        setLiberapay('')
        setOpencollective('')
        setBitcoin('')
        setLitecoin('')
        setClosedTitle('')
        setClosedShortDescription('')
        setClosedFullDescription('')
        setClosedChangelog('')
        setClosedScreenshotsText('')
        setAdditionalClosedMetadata([])
        setFastlaneMetadata(null)
        setFastlaneError(null)
        setEditingId(null)
        setEditingStatus(null)
        setDraftId(null)
        setDraftSavedAt(null)
        setArtifactInputMode('link')
        setUploadingArtifact(null)
        setArtifactUploadError(null)
    }

    const beginEdit = (app: AppSubmission) => {
        if (
            !(
                [
                    'Rejected',
                    'Approved',
                    'Changes Requested',
                ] as SubmissionStatus[]
            ).includes(app.status)
        )
            return
        setEditingId(app.id)
        setEditingStatus(app.status)
        setAppName(app.name)
        setAppLink(app.repoUrl || app.link)
        setAppCategories(
            (app.categories?.length ? app.categories : [app.category]).filter(
                (category) =>
                    FDROID_CATEGORIES.includes(
                        category as (typeof FDROID_CATEGORIES)[number]
                    )
            )
        )
        setAppLicenseType(app.licenseType || '')
        setAppIconUrl(app.iconUrl)
        setIconPreviewError(false)
        setAppVersion(app.version)
        setAppPlatforms(['Android'])
        setSeparatePlatformRepos(app.separatePlatformRepos)
        setPlatformMetadata((current) => {
            const next = { ...current }
            ;(['Android'] as AppPlatform[]).forEach((platform) => {
                const item = app.platforms.find(
                    (entry) => entry.platform === platform
                )
                if (item?.metadata)
                    next[platform] = {
                        repoUrl: item.repoUrl || app.repoUrl || app.link || '',
                        title: item.metadata.title || '',
                        shortDescription: item.metadata.shortDescription || '',
                        fullDescription: item.metadata.fullDescription || '',
                        changelog: item.metadata.changelog || '',
                        screenshotsText: (item.metadata.screenshots || []).join(
                            '\\n'
                        ),
                        featureGraphicUrl: item.metadata.featureGraphic || '',
                    }
                else if (item?.repoUrl)
                    next[platform] = {
                        ...next[platform],
                        repoUrl: item.repoUrl,
                    }
            })
            return next
        })
        setAndroidDownloadUrl(
            app.platforms.find((item) => item.platform === 'Android')
                ?.downloadUrl || ''
        )
        setWindowsDownloadUrl(
            app.platforms.find((item) => item.platform === 'Windows')
                ?.downloadUrl || ''
        )
        setLinuxDebUrl(
            app.platforms.find((item) => item.packageType === 'deb')
                ?.downloadUrl || ''
        )
        setLinuxRpmUrl(
            app.platforms.find((item) => item.packageType === 'rpm')
                ?.downloadUrl || ''
        )
        setAppPackageName(app.packageName)
        setAppVersionCode(app.versionCode)
        setWebsiteUrl(app.websiteUrl)
        setIssueTrackerUrl(app.issueTrackerUrl)
        setTranslationUrl(app.translationUrl)
        setAuthorName(app.authorName)
        setAuthorEmail(app.authorEmail)
        setAuthorWebsite(app.authorWebsite)
        setDonateUrl(app.donateUrl)
        setLiberapay(app.liberapay)
        setOpencollective(app.opencollective)
        setBitcoin(app.bitcoin)
        setLitecoin(app.litecoin)
        const english =
            app.localizedMetadata.find(
                (item) => item.locale.toLowerCase() === 'en-us'
            ) ??
            app.localizedMetadata.find((item) =>
                item.locale.toLowerCase().startsWith('en')
            )
        const manualPlatform =
            app.platforms.find(
                (item) => item.platform === 'Linux' && item.metadata
            )?.metadata ??
            app.platforms.find(
                (item) => item.platform === 'Windows' && item.metadata
            )?.metadata
        setClosedTitle(manualPlatform?.title || english?.title || app.name)
        setClosedShortDescription(
            manualPlatform?.shortDescription ||
                english?.shortDescription ||
                app.shortDescription
        )
        setClosedFullDescription(
            manualPlatform?.fullDescription ||
                english?.fullDescription ||
                app.description
        )
        setClosedChangelog(
            manualPlatform?.changelog || english?.changelog || app.changelog
        )
        setClosedScreenshotsText(
            (
                manualPlatform?.screenshots ||
                english?.screenshots ||
                app.screenshots
            ).join('\\n')
        )
        setAdditionalClosedMetadata(
            app.localizedMetadata
                .filter((item) => item !== english)
                .map((item) => ({
                    ...item,
                    screenshotsText: item.screenshots.join('\\n'),
                }))
        )
        setFastlaneMetadata(null)
        setFastlaneError(null)
        setStep(1)
        setSubmitted(false)
        setArtifactInputMode('link')
        setUploadingArtifact(null)
        setArtifactUploadError(null)
        requestAnimationFrame(() =>
            formTopRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            })
        )
    }

    const removeSubmission = async (app: AppSubmission) => {
        const action = app.status === 'Approved' ? 'archive' : 'delete'
        if (
            !window.confirm(
                `${action === 'archive' ? 'Archive' : 'Delete'} ${app.name}? ${action === 'archive' ? 'It will no longer be an active Store app.' : 'This cannot be undone.'}`
            )
        )
            return
        const {
            data: { session },
        } = await supabase.auth.getSession()
        if (!session?.access_token) return
        const response = await fetch(
            `/api/luma/submissions?id=${encodeURIComponent(app.id)}`,
            {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${session.access_token}` },
            }
        )
        if (!response.ok) {
            const body = await response.json().catch(() => ({}))
            alert(body.error || 'Action failed.')
            return
        }
        setMyApps((items) =>
            action === 'archive'
                ? items.map((item) =>
                      item.id === app.id
                          ? { ...item, status: 'Archived' }
                          : item
                  )
                : items.filter((item) => item.id !== app.id)
        )
    }

    const verifyFastlane = async () => {
        if (!isAndroid) return
        setFastlaneLoading(true)
        setFastlaneError(null)
        setFastlaneMetadata(null)
        try {
            const androidRepo = separatePlatformRepos
                ? platformMetadata.Android.repoUrl.trim()
                : appLink.trim()
            const metadata = await fetchFastlaneMetadata(
                androidRepo,
                appVersionCode
            )
            setFastlaneMetadata(metadata)
            setAppName(metadata.title)
        } catch (error) {
            setFastlaneError(
                error instanceof Error
                    ? error.message
                    : 'Fastlane metadata could not be loaded.'
            )
        } finally {
            setFastlaneLoading(false)
        }
    }

    const addClosedLanguage = () =>
        setAdditionalClosedMetadata((items) => [
            ...items,
            {
                locale: '',
                title: '',
                shortDescription: '',
                fullDescription: '',
                changelog: '',
                screenshotsText: '',
            },
        ])
    const updateClosedLanguage = (
        index: number,
        field: keyof LocalizedMetadataInput,
        value: string
    ) =>
        setAdditionalClosedMetadata((items) =>
            items.map((item, itemIndex) =>
                itemIndex === index ? { ...item, [field]: value } : item
            )
        )
    const removeClosedLanguage = (index: number) =>
        setAdditionalClosedMetadata((items) =>
            items.filter((_, itemIndex) => itemIndex !== index)
        )

    const isApprovedUpdate = editingStatus === 'Approved'
    const isRequestedChange = editingStatus === 'Changes Requested'
    const closedScreenshots = closedScreenshotsText
        .split(/\\r?\\n/)
        .map((value) => value.trim())
        .filter(Boolean)
    const englishMetadataValid = Boolean(
        closedTitle.trim() &&
        closedShortDescription.trim() &&
        closedFullDescription.trim() &&
        closedChangelog.trim() &&
        closedScreenshots.length > 0
    )
    const additionalMetadataValid = additionalClosedMetadata.every((item) =>
        Boolean(
            item.locale.trim() &&
            item.title.trim() &&
            item.shortDescription.trim() &&
            item.fullDescription.trim() &&
            item.changelog.trim() &&
            item.screenshotsText.split(/\\r?\\n/).some((value) => value.trim())
        )
    )
    const localeKeys = [
        'en-US',
        ...additionalClosedMetadata.map((item) =>
            item.locale.trim().toLowerCase()
        ),
    ]
    const localesUnique =
        new Set(localeKeys.map((locale) => locale.toLowerCase())).size ===
        localeKeys.length
    const manualMetadataValid =
        englishMetadataValid && additionalMetadataValid && localesUnique

    const separatePlatformMetadataValid =
        !separatePlatformRepos ||
        appPlatforms.every((platform) => {
            const item = platformMetadata[platform]
            if (!item.repoUrl.trim()) return false
            if (platform === 'Android') return true
            return Boolean(
                item.title.trim() &&
                item.shortDescription.trim() &&
                item.fullDescription.trim() &&
                item.changelog.trim() &&
                item.screenshotsText.trim()
            )
        })

    const continueDisabled = Boolean(
        (isAndroid && !fastlaneMetadata) ||
        (manualStoreMetadata &&
            (separatePlatformRepos
                ? !separatePlatformMetadataValid
                : !manualMetadataValid))
    )

    const continueToReview = () => {
        if (
            !isAndroid &&
            manualStoreMetadata &&
            !separatePlatformRepos &&
            manualMetadataValid
        ) {
            const metadata: FastlaneMetadata = {
                title: closedTitle.trim(),
                shortDescription: closedShortDescription.trim(),
                fullDescription: closedFullDescription.trim(),
                changelog: closedChangelog.trim(),
                screenshots: closedScreenshots,
                featureGraphic: null,
                locale: 'en-US',
                branch: 'manual',
            }
            setFastlaneMetadata(metadata)
            setAppName(metadata.title)
        } else if (!isAndroid && separatePlatformRepos) {
            const primaryPlatform = appPlatforms.find(
                (platform) => platform !== 'Android'
            )
            const primary = primaryPlatform
                ? platformMetadata[primaryPlatform]
                : null
            if (primary) {
                const metadata: FastlaneMetadata = {
                    title: primary.title.trim(),
                    shortDescription: primary.shortDescription.trim(),
                    fullDescription: primary.fullDescription.trim(),
                    changelog: primary.changelog.trim(),
                    screenshots: primary.screenshotsText
                        .split(/\\r?\\n/)
                        .map((value) => value.trim())
                        .filter(Boolean),
                    featureGraphic: null,
                    locale: 'en-US',
                    branch: 'manual',
                }
                setFastlaneMetadata(metadata)
                setAppName(metadata.title)
            }
        }
        goToStep(3)
    }

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault()
        setIsSubmitting(true)
        try {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) throw new Error('Not authenticated')
            if (!appPlatforms.length)
                throw new Error('Luma Store requires Android.')
            if (isAndroid && !androidDownloadUrl.trim())
                throw new Error(
                    'Android requires an uploaded APK or a download URL.'
                )
            if (isWindows && !windowsDownloadUrl.trim())
                throw new Error(
                    'Windows requires an uploaded EXE or a download URL.'
                )
            if (
                isLinux &&
                !linuxDebUrl.trim() &&
                !linuxRpmUrl.trim() &&
                !linuxAppImageUrl.trim()
            )
                throw new Error(
                    'Linux requires an uploaded .deb/.rpm/AppImage file or a download URL.'
                )
            if (!validAndroidMetadata)
                throw new Error(
                    'Android apps require a valid package name and positive versionCode.'
                )
            if (
                !appCategories.length ||
                appCategories.some(
                    (category) =>
                        !FDROID_CATEGORIES.includes(
                            category as (typeof FDROID_CATEGORIES)[number]
                        )
                )
            )
                throw new Error(
                    'Please select at least one valid F-Droid category.'
                )
            if (!appLicenseType)
                throw new Error('Please select an open-source license.')
            if (
                manualStoreMetadata &&
                !separatePlatformRepos &&
                !manualMetadataValid
            )
                throw new Error('Only Android apps are supported.')
            if (separatePlatformRepos) {
                for (const platform of appPlatforms) {
                    const item = platformMetadata[platform]
                    if (!item.repoUrl.trim())
                        throw new Error(
                            `${platform} requires its own repository URL.`
                        )
                    if (platform !== 'Android') {
                        const screenshots = item.screenshotsText
                            .split(/\\r?\\n/)
                            .map((value) => value.trim())
                            .filter(Boolean)
                        if (
                            !item.title.trim() ||
                            !item.shortDescription.trim() ||
                            !item.fullDescription.trim() ||
                            !item.changelog.trim() ||
                            screenshots.length === 0
                        ) {
                            throw new Error(
                                `${platform} requires complete manual store metadata and at least one screenshot.`
                            )
                        }
                    }
                }
            }

            const androidRepo = separatePlatformRepos
                ? platformMetadata.Android.repoUrl.trim()
                : appLink.trim()
            const primaryRepo = isAndroid
                ? androidRepo
                : separatePlatformRepos
                  ? platformMetadata[appPlatforms[0]].repoUrl.trim()
                  : appLink.trim()
            githubRepository(primaryRepo)

            const androidStoreMetadata = isAndroid
                ? await fetchFastlaneMetadata(androidRepo, appVersionCode)
                : null
            if (androidStoreMetadata) {
                setFastlaneMetadata(androidStoreMetadata)
                setAppName(androidStoreMetadata.title)
            }

            const manualLocalizedMetadata: LocalizedMetadata[] =
                manualStoreMetadata
                    ? [
                          {
                              locale: 'en-US',
                              title: closedTitle.trim(),
                              shortDescription: closedShortDescription.trim(),
                              fullDescription: closedFullDescription.trim(),
                              changelog: closedChangelog.trim(),
                              screenshots: closedScreenshots,
                          },
                          ...additionalClosedMetadata.map((item) => ({
                              locale: item.locale.trim(),
                              title: item.title.trim(),
                              shortDescription: item.shortDescription.trim(),
                              fullDescription: item.fullDescription.trim(),
                              changelog: item.changelog.trim(),
                              screenshots: item.screenshotsText
                                  .split(/\\r?\\n/)
                                  .map((value) => value.trim())
                                  .filter(Boolean),
                          })),
                      ]
                    : []

            const firstManualPlatform = appPlatforms.find(
                (platform) => platform !== 'Android'
            )
            const firstManualMetadata =
                separatePlatformRepos && firstManualPlatform
                    ? platformMetadata[firstManualPlatform]
                    : null
            const manualPrimaryMetadata: FastlaneMetadata | null =
                firstManualMetadata
                    ? {
                          title: firstManualMetadata.title.trim(),
                          shortDescription:
                              firstManualMetadata.shortDescription.trim(),
                          fullDescription:
                              firstManualMetadata.fullDescription.trim(),
                          changelog: firstManualMetadata.changelog.trim(),
                          screenshots: firstManualMetadata.screenshotsText
                              .split(/\\r?\\n/)
                              .map((value) => value.trim())
                              .filter(Boolean),
                          featureGraphic: null,
                          locale: 'en-US',
                          branch: 'manual',
                      }
                    : manualLocalizedMetadata[0]
                      ? {
                            title: manualLocalizedMetadata[0].title,
                            shortDescription:
                                manualLocalizedMetadata[0].shortDescription,
                            fullDescription:
                                manualLocalizedMetadata[0].fullDescription,
                            changelog: manualLocalizedMetadata[0].changelog,
                            screenshots: manualLocalizedMetadata[0].screenshots,
                            featureGraphic: null,
                            locale: 'en-US',
                            branch: 'manual',
                        }
                      : null

            const currentStoreMetadata =
                androidStoreMetadata ?? manualPrimaryMetadata
            if (!currentStoreMetadata)
                throw new Error('Store metadata is incomplete.')
            setFastlaneMetadata(currentStoreMetadata)
            setAppName(currentStoreMetadata.title)

            const localizedMetadata: LocalizedMetadata[] = androidStoreMetadata
                ? [
                      {
                          locale: androidStoreMetadata.locale || 'en-US',
                          title: androidStoreMetadata.title,
                          shortDescription:
                              androidStoreMetadata.shortDescription,
                          fullDescription: androidStoreMetadata.fullDescription,
                          changelog: androidStoreMetadata.changelog,
                          screenshots: androidStoreMetadata.screenshots,
                      },
                  ]
                : manualLocalizedMetadata

            const submissionArtifacts =
                buildPlatformArtifacts(androidStoreMetadata)

            const appMetadata = {
                name: currentStoreMetadata.title,
                short_description: currentStoreMetadata.shortDescription,
                description: currentStoreMetadata.fullDescription,
                link: primaryRepo,
                repo_url: primaryRepo,
                source_code_url: primaryRepo,
                category: appCategories[0],
                categories: appCategories,
                subcategory: null,
                license_type: appLicenseType,
                closed_source: false,
                localized_metadata: localizedMetadata,
                icon_url: appIconUrl.trim(),
                version: appVersion.trim(),
                platform: appPlatforms[0],
                platforms: submissionArtifacts,
                separate_platform_repos: separatePlatformRepos,
                linux_package_base: null,
                download_url: submissionArtifacts[0]?.downloadUrl || null,
                changelog: currentStoreMetadata.changelog,
                package_name: isAndroid ? appPackageName.trim() : null,
                version_code: isAndroid ? Number(appVersionCode) : null,
                screenshots: currentStoreMetadata.screenshots,
                website_url: websiteUrl.trim() || null,
                issue_tracker_url: issueTrackerUrl.trim() || null,
                translation_url: translationUrl.trim() || null,
                author_name: authorName.trim() || null,
                author_email: authorEmail.trim() || null,
                author_website: authorWebsite.trim() || null,
            }

            const {
                data: { session },
            } = await supabase.auth.getSession()
            if (!session?.access_token)
                throw new Error(
                    'Your login session expired. Please sign in again.'
                )

            const response = await fetch('/api/luma/submissions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`,
                    ...(session.provider_token
                        ? {
                              [session.user.app_metadata?.provider === 'gitlab'
                                  ? 'X-GitLab-Token'
                                  : session.user.app_metadata?.provider ===
                                      'custom:codeberg'
                                    ? 'X-Codeberg-Token'
                                    : 'X-GitHub-Token']: session.provider_token,
                          }
                        : {}),
                },
                body: JSON.stringify({
                    submission: appMetadata,
                    editingId: draftId || editingId,
                    editingStatus: draftId ? 'Draft' : editingStatus,
                }),
            })
            const result = (await response.json()) as {
                submission?: LumaSubmissionRow
                error?: string
            }
            if (!response.ok)
                throw new Error(result.error || 'Submission could not be saved')
            const data = result.submission ?? null
            if (!data) throw new Error('Submission could not be saved')
            const savedApp = rowToApp(data)
            if (editingId)
                setMyApps((apps) =>
                    apps.map((app) => (app.id === editingId ? savedApp : app))
                )
            else setMyApps((apps) => [savedApp, ...apps])
            setSubmitted(true)
            setEditingId(null)
            setEditingStatus(null)
        } catch (err) {
            const error = err as {
                message?: string
                code?: string
                details?: string
                hint?: string
            }
            const details = [
                error.message,
                error.code,
                error.details,
                error.hint,
            ]
                .filter(Boolean)
                .join(' | ')
            alert(`Failed to save submission${details ? `: ${details}` : '.'}`)
        } finally {
            setIsSubmitting(false)
        }
    }

    const getStatusColor = (status: SubmissionStatus) => {
        switch (status) {
            case 'Draft':
                return 'border-slate-600/50 bg-slate-800/50 text-slate-300'
            case 'Pending':
                return 'border-yellow-700/50 bg-yellow-900/30 text-yellow-300'
            case 'In Review':
                return 'border-blue-700/50 bg-blue-900/30 text-blue-300'
            case 'Changes Requested':
                return 'border-orange-700/50 bg-orange-900/30 text-orange-300'
            case 'Approved':
                return 'border-emerald-700/50 bg-emerald-900/30 text-emerald-300'
            case 'Rejected':
                return 'border-red-700/50 bg-red-900/30 text-red-300'
        }
    }

    if (submitted)
        return (
            <div className="glass-page mx-auto max-w-3xl py-16 text-center">
                <div className={`${cardClass} p-10`}>
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-950/40 text-2xl text-emerald-300">
                        ✓
                    </div>
                    <h1 className="text-3xl font-bold text-white">
                        {isApprovedUpdate
                            ? 'Update submitted'
                            : isRequestedChange
                              ? 'Changes resubmitted'
                              : 'Submission received'}
                    </h1>
                    <p className="mt-3 text-slate-400">
                        App metadata for{' '}
                        <strong className="text-white">{appName}</strong> were
                        saved. The automatic security scan and validation will
                        run next.
                    </p>
                    <button
                        onClick={() => {
                            setSubmitted(false)
                            resetForm()
                        }}
                        className="mt-8 ui-button-primary px-5 py-2.5 font-medium text-white hover:bg-indigo-500"
                    >
                        Back to apps
                    </button>
                </div>
            </div>
        )

    return (
        <div className="glass-page mx-auto max-w-6xl space-y-8 pb-20">
            <header className="border-b border-slate-800 pb-7">
                <h1 className="text-3xl font-bold text-white">
                    <span className="bg-gradient-to-r from-pink-500 to-indigo-500 bg-clip-text text-transparent">
                        Luma Store
                    </span>{' '}
                    Developer Portal
                </h1>
                <p className="mt-2 max-w-2xl text-slate-400">
                    Submit and maintain Android apps.
                </p>
            </header>

            <Link
                href="/dashboard/games"
                className="glass-panel block p-5 transition hover:border-indigo-400/30"
            >
                <h2 className="font-semibold text-white">Browser games</h2>
                <p className="mt-1 text-sm text-slate-400">
                    Create, edit and publish games that players can play
                    directly in their browser.
                </p>
            </Link>

            <section className="grid gap-4 sm:grid-cols-3">
                <Link
                    href="/dashboard/analytics"
                    className="rounded-3xl border border-white/10 bg-slate-900/50 p-5 shadow-lg shadow-black/10 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-indigo-400/30 hover:bg-slate-900/70"
                >
                    <h2 className="font-semibold text-white">Analytics</h2>
                    <p className="mt-1 text-sm text-slate-400">
                        Downloads, platforms, top apps and funding clicks.
                    </p>
                </Link>
                <Link
                    href="/dashboard/profile"
                    className="rounded-3xl border border-white/10 bg-slate-900/50 p-5 shadow-lg shadow-black/10 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-indigo-400/30 hover:bg-slate-900/70"
                >
                    <h2 className="font-semibold text-white">
                        Developer profile
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                        Bio, avatar, website and source-hosting links.
                    </p>
                </Link>
                <Link
                    href="/dashboard/funding"
                    className="rounded-3xl border border-white/10 bg-slate-900/50 p-5 shadow-lg shadow-black/10 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-indigo-400/30 hover:bg-slate-900/70"
                >
                    <h2 className="font-semibold text-white">
                        Developer funding
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                        Manage support methods for all of your apps.
                    </p>
                </Link>
            </section>

            <section className={cardClass}>
                <div className="border-b border-white/10 px-6 py-5">
                    <p className="text-xs font-semibold uppercase tracking-[.16em] text-slate-500">
                        Recent activity
                    </p>
                    <h2 className="mt-1 font-semibold text-white">
                        What changed
                    </h2>
                </div>
                <div className="divide-y divide-white/10">
                    {myApps.slice(0, 6).map((app) => {
                        const stats = submissionStoreIds[app.id]
                            ? downloadStats[submissionStoreIds[app.id]]
                            : undefined
                        return (
                            <div
                                key={app.id}
                                className="flex items-start justify-between gap-4 px-6 py-4"
                            >
                                <div>
                                    <p className="text-sm font-medium text-white">
                                        {app.name}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        {app.status === 'Approved'
                                            ? 'Published in Luma Store'
                                            : app.status === 'Changes Requested'
                                              ? 'Changes requested'
                                              : app.status === 'Rejected'
                                                ? 'Submission rejected'
                                                : app.status === 'Pending' ||
                                                    app.status === 'In Review'
                                                  ? 'Submission under review'
                                                  : 'Submission ' +
                                                    app.status.toLowerCase()}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <span
                                        className={`rounded-full border px-2 py-1 text-[11px] ${getStatusColor(app.status)}`}
                                    >
                                        {app.status}
                                    </span>
                                    {stats && (
                                        <p className="mt-2 text-xs text-slate-500">
                                            ↓{' '}
                                            {Number(
                                                stats.total || 0
                                            ).toLocaleString()}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                    {!loadingApps && myApps.length === 0 && (
                        <div className="px-6 py-8 text-center text-sm text-slate-500">
                            Activity will appear here after your first
                            submission.
                        </div>
                    )}
                </div>
            </section>

            <section className={cardClass}>
                <div className="border-b border-slate-800 px-6 py-5">
                    <h2 className="font-semibold text-white">
                        Luma Store downloads
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Combined across all of your published apps and all
                        versions. Only files hosted by Luma Store are counted.
                    </p>
                </div>
                <div className="p-6">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-4">
                        <p className="text-xs uppercase tracking-wider text-slate-500">
                            All-time downloads
                        </p>
                        <p className="mt-2 text-2xl font-bold text-white">
                            {Object.values(downloadStats)
                                .reduce(
                                    (sum, row) => sum + Number(row.total || 0),
                                    0
                                )
                                .toLocaleString()}
                        </p>
                    </div>
                </div>
                {developerId && developerName && (
                    <div className="border-t border-slate-800 px-6 py-5">
                        <p className="mb-3 text-xs uppercase tracking-wide text-slate-500">
                            README badge · all apps
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                            <select
                                value={developerBadgePlatform}
                                onChange={(e) =>
                                    setDeveloperBadgePlatform(e.target.value)
                                }
                                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
                            >
                                <option value="all">All platforms</option>
                                <option value="Android">Android</option>
                                <option value="Windows">Windows</option>
                                <option value="Linux">Linux</option>
                            </select>
                            <img
                                src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/download-badge?developer_id=${encodeURIComponent(developerId)}&badge_v=3${developerBadgePlatform === 'all' ? '' : `&platform=${encodeURIComponent(developerBadgePlatform)}`}`}
                                alt="Luma Store total downloads"
                                className="h-5 w-auto"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    const platformPart =
                                        developerBadgePlatform === 'all'
                                            ? ''
                                            : `&platform=${encodeURIComponent(developerBadgePlatform)}`
                                    navigator.clipboard.writeText(
                                        `[![Luma Store total downloads](${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/download-badge?developer_id=${encodeURIComponent(developerId)}&badge_v=3${platformPart})](${window.location.origin}/discover/developers/${encodeURIComponent(developerName)})`
                                    )
                                }}
                                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
                            >
                                Copy badge Markdown
                            </button>
                        </div>
                    </div>
                )}
            </section>

            <div className="grid gap-5 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
                <main className="space-y-6 sm:space-y-8">
                    <section className={cardClass}>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-4 sm:px-6 sm:py-5">
                            <div>
                                <h2 className="font-semibold text-white">
                                    {isApprovedUpdate
                                        ? 'Submit App Update'
                                        : isRequestedChange
                                          ? 'Fix Requested Changes'
                                          : editingId
                                            ? 'Edit Rejected Submission'
                                            : 'New App Submission'}
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    Step {step} of 3
                                </p>
                            </div>
                            <div className="flex gap-1.5">
                                {[1, 2, 3].map((item) => (
                                    <div
                                        key={item}
                                        className={`h-1.5 w-9 rounded-full ${item <= step ? 'bg-indigo-500' : 'bg-slate-700'}`}
                                    />
                                ))}
                            </div>
                        </div>
                        <form
                            ref={formTopRef}
                            onSubmit={handleSubmit}
                            className="scroll-mt-20 p-4 sm:p-6 md:p-8"
                        >
                            <div className="mb-5 flex flex-wrap items-center justify-end gap-3">
                                <span className="text-xs text-slate-500">
                                    {draftSavedAt
                                        ? `Draft saved ${draftSavedAt}`
                                        : 'Not saved yet'}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => void saveDraft()}
                                    disabled={savingDraft}
                                    className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:text-white disabled:opacity-40"
                                >
                                    {savingDraft ? 'Saving…' : 'Save draft'}
                                </button>
                            </div>
                            {step === 1 && (
                                <div className="space-y-6">
                                    <div className="grid gap-5 md:grid-cols-2">
                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                                Platform
                                            </label>
                                            <div className="rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm font-medium text-slate-200">
                                                Android
                                            </div>
                                            <p className="mt-2 text-xs text-slate-500">
                                                Luma Store accepts Android APK
                                                apps only.
                                            </p>
                                        </div>
                                    </div>
                                    <div className="grid gap-5 md:grid-cols-2">
                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                                F-Droid Categories
                                            </label>
                                            <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-700 bg-slate-950/70">
                                                {FDROID_CATEGORIES.map(
                                                    (category) => (
                                                        <label
                                                            key={category}
                                                            className="flex cursor-pointer items-center gap-3 border-b border-slate-800 px-4 py-3 text-sm text-slate-200 last:border-b-0 hover:bg-slate-900/80"
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={appCategories.includes(
                                                                    category
                                                                )}
                                                                onChange={(e) =>
                                                                    setAppCategories(
                                                                        (
                                                                            current
                                                                        ) =>
                                                                            e
                                                                                .target
                                                                                .checked
                                                                                ? [
                                                                                      ...new Set(
                                                                                          [
                                                                                              ...current,
                                                                                              category,
                                                                                          ]
                                                                                      ),
                                                                                  ]
                                                                                : current.filter(
                                                                                      (
                                                                                          item
                                                                                      ) =>
                                                                                          item !==
                                                                                          category
                                                                                  )
                                                                    )
                                                                }
                                                                className="h-4 w-4 accent-indigo-500"
                                                            />
                                                            <span>
                                                                {category}
                                                            </span>
                                                        </label>
                                                    )
                                                )}
                                            </div>
                                            <p className="mt-2 text-xs text-slate-500">
                                                {appCategories.length
                                                    ? `${appCategories.length} selected`
                                                    : 'No category selected'}{' '}
                                                · Select all categories that
                                                apply.
                                            </p>
                                        </div>
                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                                Open-Source License
                                            </label>
                                            <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-700 bg-slate-950/70">
                                                {LICENSE_OPTIONS.map(
                                                    ([value, label]) => (
                                                        <label
                                                            key={value}
                                                            className="flex cursor-pointer items-center gap-3 border-b border-slate-800 px-4 py-3 text-sm text-slate-200 last:border-b-0 hover:bg-slate-900/80"
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="app-license"
                                                                value={value}
                                                                checked={
                                                                    appLicenseType ===
                                                                    value
                                                                }
                                                                onChange={() =>
                                                                    setAppLicenseType(
                                                                        value
                                                                    )
                                                                }
                                                                className="h-4 w-4 accent-indigo-500"
                                                            />
                                                            <span>
                                                                {label}{' '}
                                                                <span className="text-slate-500">
                                                                    ({value})
                                                                </span>
                                                            </span>
                                                        </label>
                                                    )
                                                )}
                                            </div>
                                            <p className="mt-2 text-xs text-slate-500">
                                                {appLicenseType
                                                    ? `Selected: ${LICENSE_OPTIONS.find(([value]) => value === appLicenseType)?.[1] || appLicenseType}`
                                                    : 'No license selected'}{' '}
                                                · Select one license.
                                            </p>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-slate-300">
                                            App Icon URL
                                        </label>
                                        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_180px]">
                                            <input
                                                type="url"
                                                required
                                                value={appIconUrl}
                                                onChange={(e) => {
                                                    setAppIconUrl(
                                                        e.target.value
                                                    )
                                                    setIconPreviewError(false)
                                                }}
                                                className={fieldClass}
                                            />
                                            <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4 text-center">
                                                <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-900">
                                                    {appIconUrl.trim() &&
                                                    !iconPreviewError ? (
                                                        <img
                                                            src={appIconUrl.trim()}
                                                            alt="App icon preview"
                                                            className="h-full w-full object-cover"
                                                            onError={() =>
                                                                setIconPreviewError(
                                                                    true
                                                                )
                                                            }
                                                        />
                                                    ) : (
                                                        <span className="text-xs text-slate-500">
                                                            No icon
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="ui-panel-muted p-4 sm:p-5">
                                        <h3 className="font-semibold text-white">
                                            Author
                                        </h3>
                                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                                            <div>
                                                <label className="mb-2 block text-sm text-slate-300">
                                                    Author name
                                                </label>
                                                <input
                                                    value={authorName}
                                                    onChange={(e) =>
                                                        setAuthorName(
                                                            e.target.value
                                                        )
                                                    }
                                                    className={fieldClass}
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-2 block text-sm text-slate-300">
                                                    Author email
                                                </label>
                                                <input
                                                    type="email"
                                                    value={authorEmail}
                                                    onChange={(e) =>
                                                        setAuthorEmail(
                                                            e.target.value
                                                        )
                                                    }
                                                    className={fieldClass}
                                                />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="mb-2 block text-sm text-slate-300">
                                                    Author website
                                                </label>
                                                <input
                                                    type="url"
                                                    value={authorWebsite}
                                                    onChange={(e) =>
                                                        setAuthorWebsite(
                                                            e.target.value
                                                        )
                                                    }
                                                    className={fieldClass}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-stretch sm:justify-end">
                                        <button
                                            type="button"
                                            onClick={() => goToStep(2)}
                                            disabled={!appPlatforms.length}
                                            className="ui-button-primary w-full px-5 py-2.5 sm:w-auto font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="space-y-6">
                                    <div>
                                        <p className="text-sm font-medium text-slate-300">
                                            Android repository
                                        </p>
                                        <p className="mt-2 text-xs text-slate-500">
                                            Luma Store uses a single Android
                                            repository and Fastlane metadata.
                                        </p>
                                    </div>
                                    {!separatePlatformRepos && (
                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                                GitHub Project / Source URL
                                            </label>
                                            <input
                                                type="url"
                                                value={appLink}
                                                onChange={(e) => {
                                                    setAppLink(e.target.value)
                                                    invalidateFastlane()
                                                }}
                                                className={fieldClass}
                                            />
                                            <p className="mt-2 text-xs text-slate-500">
                                                The repository must be public.
                                                Your GitHub account must own it
                                                or have write access.
                                            </p>
                                        </div>
                                    )}
                                    {separatePlatformRepos && (
                                        <div className="space-y-5">
                                            {appPlatforms.map((platform) => {
                                                const item =
                                                    platformMetadata[platform]
                                                const update = (
                                                    field: keyof PlatformMetadataInput,
                                                    value: string
                                                ) =>
                                                    setPlatformMetadata(
                                                        (current) => ({
                                                            ...current,
                                                            [platform]: {
                                                                ...current[
                                                                    platform
                                                                ],
                                                                [field]: value,
                                                            },
                                                        })
                                                    )
                                                return (
                                                    <div
                                                        key={platform}
                                                        className="ui-panel-muted p-4 sm:p-5"
                                                    >
                                                        <h3 className="font-semibold text-white">
                                                            {platform}{' '}
                                                            repository & listing
                                                        </h3>
                                                        <p className="mt-1 text-xs text-slate-500">
                                                            {platform ===
                                                            'Android'
                                                                ? 'Android listing data comes from Fastlane. Only the repository is entered here.'
                                                                : 'This platform uses manual listing metadata.'}
                                                        </p>
                                                        <div className="mt-4 grid gap-4">
                                                            <input
                                                                type="url"
                                                                required
                                                                value={
                                                                    item.repoUrl
                                                                }
                                                                onChange={(
                                                                    e
                                                                ) => {
                                                                    update(
                                                                        'repoUrl',
                                                                        e.target
                                                                            .value
                                                                    )
                                                                    if (
                                                                        platform ===
                                                                        'Android'
                                                                    )
                                                                        invalidateFastlane()
                                                                }}
                                                                className={
                                                                    fieldClass
                                                                }
                                                                placeholder="https://github.com/owner/repository"
                                                            />
                                                            {platform ===
                                                            'Android' ? (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={
                                                                            verifyFastlane
                                                                        }
                                                                        disabled={
                                                                            !item.repoUrl.trim() ||
                                                                            !validAndroidMetadata ||
                                                                            fastlaneLoading
                                                                        }
                                                                        className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40"
                                                                    >
                                                                        {fastlaneLoading
                                                                            ? 'Checking Fastlane…'
                                                                            : 'Load Android Fastlane listing'}
                                                                    </button>
                                                                    {fastlaneError && (
                                                                        <p className="text-sm text-red-400">
                                                                            {
                                                                                fastlaneError
                                                                            }
                                                                        </p>
                                                                    )}
                                                                    {fastlaneMetadata && (
                                                                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-4">
                                                                            <p className="text-sm font-semibold text-emerald-300">
                                                                                {
                                                                                    fastlaneMetadata.title
                                                                                }
                                                                            </p>
                                                                            <p className="mt-1 text-xs text-slate-500">
                                                                                {
                                                                                    fastlaneMetadata.locale
                                                                                }{' '}
                                                                                ·{' '}
                                                                                {
                                                                                    fastlaneMetadata
                                                                                        .screenshots
                                                                                        .length
                                                                                }{' '}
                                                                                screenshots
                                                                            </p>
                                                                        </div>
                                                                    )}
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <input
                                                                        required
                                                                        value={
                                                                            item.title
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            update(
                                                                                'title',
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            )
                                                                        }
                                                                        className={
                                                                            fieldClass
                                                                        }
                                                                        placeholder="Title"
                                                                    />
                                                                    <textarea
                                                                        required
                                                                        value={
                                                                            item.shortDescription
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            update(
                                                                                'shortDescription',
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            )
                                                                        }
                                                                        className={
                                                                            fieldClass
                                                                        }
                                                                        placeholder="Short description"
                                                                    />
                                                                    <textarea
                                                                        required
                                                                        rows={6}
                                                                        value={
                                                                            item.fullDescription
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            update(
                                                                                'fullDescription',
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            )
                                                                        }
                                                                        className={
                                                                            fieldClass
                                                                        }
                                                                        placeholder="Full description"
                                                                    />
                                                                    <textarea
                                                                        required
                                                                        rows={4}
                                                                        value={
                                                                            item.changelog
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            update(
                                                                                'changelog',
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            )
                                                                        }
                                                                        className={
                                                                            fieldClass
                                                                        }
                                                                        placeholder="Changelog"
                                                                    />
                                                                    <textarea
                                                                        required
                                                                        rows={4}
                                                                        value={
                                                                            item.screenshotsText
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            update(
                                                                                'screenshotsText',
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            )
                                                                        }
                                                                        className={
                                                                            fieldClass
                                                                        }
                                                                        placeholder="Screenshot URLs, one per line"
                                                                    />
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {manualStoreMetadata &&
                                        !separatePlatformRepos && (
                                            <div className="space-y-5">
                                                <div className="rounded-2xl border border-fuchsia-700/30 bg-fuchsia-950/10 p-5">
                                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                                        <div>
                                                            <h3 className="font-semibold text-white">
                                                                Linux / Windows
                                                                manual listing
                                                            </h3>
                                                            <p className="mt-1 text-xs text-slate-500">
                                                                Uses the same
                                                                fields as
                                                                Android, but
                                                                these values are
                                                                entered manually
                                                                · locale en-US.
                                                            </p>
                                                        </div>
                                                        <span className="rounded-full border border-fuchsia-700/50 px-2.5 py-1 text-xs text-fuchsia-300">
                                                            Required
                                                        </span>
                                                    </div>
                                                    <div className="mt-4 grid gap-4">
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Title
                                                            </label>
                                                            <input
                                                                required
                                                                value={
                                                                    closedTitle
                                                                }
                                                                onChange={(e) =>
                                                                    setClosedTitle(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                className={
                                                                    fieldClass
                                                                }
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Short
                                                                description
                                                            </label>
                                                            <textarea
                                                                required
                                                                value={
                                                                    closedShortDescription
                                                                }
                                                                onChange={(e) =>
                                                                    setClosedShortDescription(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                className={
                                                                    fieldClass
                                                                }
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Full description
                                                            </label>
                                                            <textarea
                                                                required
                                                                rows={8}
                                                                value={
                                                                    closedFullDescription
                                                                }
                                                                onChange={(e) =>
                                                                    setClosedFullDescription(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                className={
                                                                    fieldClass
                                                                }
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Changelog
                                                            </label>
                                                            <textarea
                                                                required
                                                                rows={5}
                                                                value={
                                                                    closedChangelog
                                                                }
                                                                onChange={(e) =>
                                                                    setClosedChangelog(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                className={
                                                                    fieldClass
                                                                }
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Screenshot URLs
                                                            </label>
                                                            <textarea
                                                                required
                                                                rows={5}
                                                                value={
                                                                    closedScreenshotsText
                                                                }
                                                                onChange={(e) =>
                                                                    setClosedScreenshotsText(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                className={
                                                                    fieldClass
                                                                }
                                                                placeholder="https://.../screenshot1.png
https://.../screenshot2.png"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                                {additionalClosedMetadata.map(
                                                    (metadata, index) => (
                                                        <div
                                                            key={index}
                                                            className="rounded-2xl border border-slate-700 bg-slate-950/30 p-5"
                                                        >
                                                            <div className="flex items-center justify-between">
                                                                <h3 className="font-semibold text-white">
                                                                    Additional
                                                                    language
                                                                </h3>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        removeClosedLanguage(
                                                                            index
                                                                        )
                                                                    }
                                                                    className="text-xs text-red-300"
                                                                >
                                                                    Remove
                                                                </button>
                                                            </div>
                                                            <div className="mt-4 grid gap-4">
                                                                <input
                                                                    required
                                                                    value={
                                                                        metadata.locale
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateClosedLanguage(
                                                                            index,
                                                                            'locale',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                    placeholder="de-DE"
                                                                />
                                                                <input
                                                                    required
                                                                    value={
                                                                        metadata.title
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateClosedLanguage(
                                                                            index,
                                                                            'title',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                    placeholder="Title"
                                                                />
                                                                <textarea
                                                                    required
                                                                    value={
                                                                        metadata.shortDescription
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateClosedLanguage(
                                                                            index,
                                                                            'shortDescription',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                    placeholder="Short description"
                                                                />
                                                                <textarea
                                                                    required
                                                                    rows={6}
                                                                    value={
                                                                        metadata.fullDescription
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateClosedLanguage(
                                                                            index,
                                                                            'fullDescription',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                    placeholder="Full description"
                                                                />
                                                                <textarea
                                                                    required
                                                                    rows={4}
                                                                    value={
                                                                        metadata.changelog
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateClosedLanguage(
                                                                            index,
                                                                            'changelog',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                    placeholder="Changelog"
                                                                />
                                                                <textarea
                                                                    required
                                                                    rows={4}
                                                                    value={
                                                                        metadata.screenshotsText
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateClosedLanguage(
                                                                            index,
                                                                            'screenshotsText',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                    placeholder="Screenshot URLs, one per line"
                                                                />
                                                            </div>
                                                        </div>
                                                    )
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={addClosedLanguage}
                                                    className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-slate-200"
                                                >
                                                    + Add language
                                                </button>
                                            </div>
                                        )}

                                    <div className="ui-panel-muted p-4 sm:p-5">
                                        <div className="flex flex-wrap items-start justify-between gap-4">
                                            <div>
                                                <h3 className="font-semibold text-white">
                                                    App files
                                                </h3>
                                                <p className="mt-1 text-sm text-slate-400">
                                                    Choose whether Luma Store
                                                    should use your download
                                                    links or upload the release
                                                    files directly.
                                                </p>
                                            </div>
                                            <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950/70 p-1">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setArtifactInputMode(
                                                            'link'
                                                        )
                                                        setArtifactUploadError(
                                                            null
                                                        )
                                                    }}
                                                    className={`rounded-lg px-3 py-2 text-sm font-medium transition ${artifactInputMode === 'link' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-white'}`}
                                                >
                                                    Use links
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setArtifactInputMode(
                                                            'upload'
                                                        )
                                                        setArtifactUploadError(
                                                            null
                                                        )
                                                    }}
                                                    className={`rounded-lg px-3 py-2 text-sm font-medium transition ${artifactInputMode === 'upload' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-white'}`}
                                                >
                                                    Upload files
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mt-5 grid gap-4 md:grid-cols-2">
                                            {artifactInputMode === 'link' ? (
                                                <>
                                                    {isAndroid && (
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Android APK URL
                                                            </label>
                                                            <input
                                                                type="url"
                                                                required
                                                                value={
                                                                    androidDownloadUrl
                                                                }
                                                                onChange={(e) =>
                                                                    setAndroidDownloadUrl(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                className={
                                                                    fieldClass
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                                    {isWindows && (
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Windows EXE URL
                                                            </label>
                                                            <input
                                                                type="url"
                                                                required
                                                                value={
                                                                    windowsDownloadUrl
                                                                }
                                                                onChange={(e) =>
                                                                    setWindowsDownloadUrl(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                className={
                                                                    fieldClass
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                                    {isLinux && (
                                                        <>
                                                            <div>
                                                                <label className="mb-2 block text-sm text-slate-300">
                                                                    Linux .deb
                                                                    URL
                                                                </label>
                                                                <input
                                                                    type="url"
                                                                    value={
                                                                        linuxDebUrl
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        setLinuxDebUrl(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="mb-2 block text-sm text-slate-300">
                                                                    Linux .rpm
                                                                    URL
                                                                </label>
                                                                <input
                                                                    type="url"
                                                                    value={
                                                                        linuxRpmUrl
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        setLinuxRpmUrl(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="mb-2 block text-sm text-slate-300">
                                                                    Linux
                                                                    AppImage URL
                                                                </label>
                                                                <input
                                                                    type="url"
                                                                    value={
                                                                        linuxAppImageUrl
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        setLinuxAppImageUrl(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                />
                                                            </div>
                                                        </>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    {isAndroid && (
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Android APK
                                                            </label>
                                                            <input
                                                                type="file"
                                                                accept=".apk,application/vnd.android.package-archive"
                                                                required={
                                                                    !androidDownloadUrl.trim()
                                                                }
                                                                disabled={
                                                                    uploadingArtifact !==
                                                                    null
                                                                }
                                                                onChange={(
                                                                    e
                                                                ) => {
                                                                    const file =
                                                                        e.target
                                                                            .files?.[0]
                                                                    if (file)
                                                                        void uploadArtifactFile(
                                                                            file,
                                                                            'Android',
                                                                            'apk',
                                                                            setAndroidDownloadUrl
                                                                        )
                                                                }}
                                                                className={
                                                                    fieldClass
                                                                }
                                                            />
                                                            {androidDownloadUrl && (
                                                                <p className="mt-2 break-all text-xs text-emerald-300">
                                                                    Uploaded ·{' '}
                                                                    {
                                                                        androidDownloadUrl
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                    {isWindows && (
                                                        <div>
                                                            <label className="mb-2 block text-sm text-slate-300">
                                                                Windows EXE
                                                            </label>
                                                            <input
                                                                type="file"
                                                                accept=".exe,application/vnd.microsoft.portable-executable,application/x-msdownload"
                                                                required={
                                                                    !windowsDownloadUrl.trim()
                                                                }
                                                                disabled={
                                                                    uploadingArtifact !==
                                                                    null
                                                                }
                                                                onChange={(
                                                                    e
                                                                ) => {
                                                                    const file =
                                                                        e.target
                                                                            .files?.[0]
                                                                    if (file)
                                                                        void uploadArtifactFile(
                                                                            file,
                                                                            'Windows',
                                                                            'exe',
                                                                            setWindowsDownloadUrl
                                                                        )
                                                                }}
                                                                className={
                                                                    fieldClass
                                                                }
                                                            />
                                                            {windowsDownloadUrl && (
                                                                <p className="mt-2 break-all text-xs text-emerald-300">
                                                                    Uploaded ·{' '}
                                                                    {
                                                                        windowsDownloadUrl
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                    {isLinux && (
                                                        <>
                                                            <div>
                                                                <label className="mb-2 block text-sm text-slate-300">
                                                                    Linux .deb
                                                                </label>
                                                                <input
                                                                    type="file"
                                                                    accept=".deb,application/vnd.debian.binary-package"
                                                                    disabled={
                                                                        uploadingArtifact !==
                                                                        null
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) => {
                                                                        const file =
                                                                            e
                                                                                .target
                                                                                .files?.[0]
                                                                        if (
                                                                            file
                                                                        )
                                                                            void uploadArtifactFile(
                                                                                file,
                                                                                'Linux',
                                                                                'deb',
                                                                                setLinuxDebUrl
                                                                            )
                                                                    }}
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                />
                                                                {linuxDebUrl && (
                                                                    <p className="mt-2 break-all text-xs text-emerald-300">
                                                                        Uploaded
                                                                        ·{' '}
                                                                        {
                                                                            linuxDebUrl
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                            <div>
                                                                <label className="mb-2 block text-sm text-slate-300">
                                                                    Linux .rpm
                                                                </label>
                                                                <input
                                                                    type="file"
                                                                    accept=".rpm,application/x-rpm"
                                                                    disabled={
                                                                        uploadingArtifact !==
                                                                        null
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) => {
                                                                        const file =
                                                                            e
                                                                                .target
                                                                                .files?.[0]
                                                                        if (
                                                                            file
                                                                        )
                                                                            void uploadArtifactFile(
                                                                                file,
                                                                                'Linux',
                                                                                'rpm',
                                                                                setLinuxRpmUrl
                                                                            )
                                                                    }}
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                />
                                                                {linuxRpmUrl && (
                                                                    <p className="mt-2 break-all text-xs text-emerald-300">
                                                                        Uploaded
                                                                        ·{' '}
                                                                        {
                                                                            linuxRpmUrl
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                            <div>
                                                                <label className="mb-2 block text-sm text-slate-300">
                                                                    Linux
                                                                    AppImage
                                                                </label>
                                                                <input
                                                                    type="file"
                                                                    accept=".AppImage,.appimage,application/octet-stream"
                                                                    disabled={
                                                                        uploadingArtifact !==
                                                                        null
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) => {
                                                                        const file =
                                                                            e
                                                                                .target
                                                                                .files?.[0]
                                                                        if (
                                                                            file
                                                                        )
                                                                            void uploadArtifactFile(
                                                                                file,
                                                                                'Linux',
                                                                                'appimage',
                                                                                setLinuxAppImageUrl
                                                                            )
                                                                    }}
                                                                    className={
                                                                        fieldClass
                                                                    }
                                                                />
                                                                {linuxAppImageUrl && (
                                                                    <p className="mt-2 break-all text-xs text-emerald-300">
                                                                        Uploaded
                                                                        ·{' '}
                                                                        {
                                                                            linuxAppImageUrl
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>

                                        {uploadingArtifact && (
                                            <p className="mt-3 text-sm text-indigo-300">
                                                Uploading {uploadingArtifact}…
                                            </p>
                                        )}
                                        {artifactUploadError && (
                                            <p className="mt-3 text-sm text-rose-400">
                                                {artifactUploadError}
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <div>
                                            <label className="mb-2 block text-sm text-slate-300">
                                                Version
                                            </label>
                                            <input
                                                required
                                                value={appVersion}
                                                onChange={(e) =>
                                                    setAppVersion(
                                                        e.target.value
                                                    )
                                                }
                                                className={fieldClass}
                                            />
                                        </div>
                                        {isAndroid && (
                                            <>
                                                <div>
                                                    <label className="mb-2 block text-sm text-slate-300">
                                                        Android Package Name
                                                    </label>
                                                    <input
                                                        required
                                                        value={appPackageName}
                                                        onChange={(e) =>
                                                            setAppPackageName(
                                                                e.target.value
                                                            )
                                                        }
                                                        className={fieldClass}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="mb-2 block text-sm text-slate-300">
                                                        Android versionCode
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        required
                                                        value={appVersionCode}
                                                        onChange={(e) => {
                                                            setAppVersionCode(
                                                                e.target.value
                                                            )
                                                            invalidateFastlane()
                                                        }}
                                                        className={fieldClass}
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <div className="ui-panel-muted p-4 sm:p-5">
                                        <h3 className="font-semibold text-white">
                                            App links
                                        </h3>
                                        <div className="mt-4 grid gap-4">
                                            <div>
                                                <label className="mb-2 block text-sm text-slate-300">
                                                    Website
                                                </label>
                                                <input
                                                    type="url"
                                                    value={websiteUrl}
                                                    onChange={(e) =>
                                                        setWebsiteUrl(
                                                            e.target.value
                                                        )
                                                    }
                                                    className={fieldClass}
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-2 block text-sm text-slate-300">
                                                    Issue tracker
                                                </label>
                                                <input
                                                    type="url"
                                                    value={issueTrackerUrl}
                                                    onChange={(e) =>
                                                        setIssueTrackerUrl(
                                                            e.target.value
                                                        )
                                                    }
                                                    className={fieldClass}
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-2 block text-sm text-slate-300">
                                                    Translation
                                                </label>
                                                <input
                                                    type="url"
                                                    value={translationUrl}
                                                    onChange={(e) =>
                                                        setTranslationUrl(
                                                            e.target.value
                                                        )
                                                    }
                                                    className={fieldClass}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="ui-panel-muted p-4 sm:p-5">
                                        <h3 className="font-semibold text-white">
                                            Developer funding
                                        </h3>
                                        <p className="mt-1 text-sm text-slate-400">
                                            Funding is configured once for your
                                            developer profile and automatically
                                            applies to every app.
                                        </p>
                                        <Link
                                            href="/dashboard/funding"
                                            className="mt-3 inline-flex ui-button-primary px-4 py-2 text-sm font-medium text-white"
                                        >
                                            Manage developer funding
                                        </Link>
                                    </div>

                                    {isAndroid && !separatePlatformRepos && (
                                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-4">
                                            <p className="mb-3 text-sm text-slate-400">
                                                Android listing is always loaded
                                                from Fastlane.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={verifyFastlane}
                                                disabled={
                                                    !appLink.trim() ||
                                                    !validAndroidMetadata ||
                                                    fastlaneLoading
                                                }
                                                className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40"
                                            >
                                                {fastlaneLoading
                                                    ? 'Checking Fastlane…'
                                                    : 'Load Android Fastlane listing'}
                                            </button>
                                            {fastlaneError && (
                                                <p className="mt-3 text-sm text-red-400">
                                                    {fastlaneError}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                    {fastlaneMetadata && (
                                        <div className="ui-panel-muted p-4 sm:p-5">
                                            <p className="text-sm font-semibold text-emerald-300">
                                                Store metadata ready
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {fastlaneMetadata.locale} ·{' '}
                                                {
                                                    fastlaneMetadata.screenshots
                                                        .length
                                                }{' '}
                                                screenshots
                                            </p>
                                            <p className="mt-4 text-lg font-semibold text-white">
                                                {fastlaneMetadata.title}
                                            </p>
                                        </div>
                                    )}
                                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                                        <button
                                            type="button"
                                            onClick={() => goToStep(1)}
                                            className="ui-button-secondary w-full px-5 py-2.5 sm:w-auto text-white"
                                        >
                                            Back
                                        </button>
                                        <button
                                            type="button"
                                            onClick={continueToReview}
                                            disabled={continueDisabled}
                                            className="ui-button-primary w-full px-5 py-2.5 sm:w-auto text-white disabled:opacity-40"
                                        >
                                            Continue
                                        </button>
                                    </div>
                                </div>
                            )}

                            {step === 3 && (
                                <div className="space-y-6">
                                    <div className="ui-panel-muted p-4 sm:p-5">
                                        <dl className="grid gap-4 text-sm md:grid-cols-2">
                                            <div>
                                                <dt className="text-slate-500">
                                                    Title
                                                </dt>
                                                <dd className="text-white">
                                                    {fastlaneMetadata?.title}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-slate-500">
                                                    Platform
                                                </dt>
                                                <dd className="text-white">
                                                    {appPlatforms.join(' · ')}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-slate-500">
                                                    Categories
                                                </dt>
                                                <dd className="text-white">
                                                    {appCategories.join(', ')}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-slate-500">
                                                    Source model
                                                </dt>
                                                <dd className="text-white">
                                                    Open source
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-slate-500">
                                                    License
                                                </dt>
                                                <dd className="text-white">
                                                    {appLicenseType}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-slate-500">
                                                    Version
                                                </dt>
                                                <dd className="text-white">
                                                    {appVersion}
                                                </dd>
                                            </div>
                                            {isAndroid && (
                                                <div>
                                                    <dt className="text-slate-500">
                                                        Package
                                                    </dt>
                                                    <dd className="break-all text-white">
                                                        {appPackageName}
                                                    </dd>
                                                </div>
                                            )}
                                            <div>
                                                <dt className="text-slate-500">
                                                    Author
                                                </dt>
                                                <dd className="text-white">
                                                    {authorName || '—'}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-slate-500">
                                                    Website
                                                </dt>
                                                <dd className="break-all text-white">
                                                    {websiteUrl || '—'}
                                                </dd>
                                            </div>
                                        </dl>
                                    </div>
                                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                                        <button
                                            type="button"
                                            onClick={() => goToStep(2)}
                                            className="ui-button-secondary w-full px-5 py-2.5 sm:w-auto text-white"
                                        >
                                            Back
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={
                                                isSubmitting ||
                                                !fastlaneMetadata
                                            }
                                            className="rounded-xl bg-emerald-600 px-5 py-2.5 font-medium text-white disabled:opacity-40"
                                        >
                                            {isSubmitting
                                                ? 'Saving…'
                                                : isApprovedUpdate
                                                  ? 'Submit Update'
                                                  : isRequestedChange
                                                    ? 'Resubmit Changes'
                                                    : 'Submit App'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </form>
                    </section>

                    <section className={cardClass}>
                        <div className="border-b border-slate-800 px-6 py-5">
                            <h2 className="font-semibold text-white">
                                My submissions
                            </h2>
                        </div>
                        <div className="divide-y divide-slate-800">
                            {loadingApps ? (
                                <div className="p-6 text-slate-400">
                                    Loading…
                                </div>
                            ) : myApps.length === 0 ? (
                                <div className="p-6 text-slate-400">
                                    No submissions yet.
                                </div>
                            ) : (
                                myApps.map((app) => (
                                    <div
                                        key={app.id}
                                        className="grid gap-4 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
                                    >
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-white">
                                                    {app.name}
                                                </h3>
                                                <span
                                                    className={`rounded-full border px-2 py-0.5 text-xs ${getStatusColor(app.status)}`}
                                                >
                                                    {app.status}
                                                </span>
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-sm text-slate-400">
                                                {app.shortDescription ||
                                                    app.description}
                                            </p>
                                            <p className="mt-2 text-xs text-slate-500">
                                                {app.category} · {app.platform}
                                                {app.platform === 'Linux' &&
                                                app.linuxPackageBase
                                                    ? ` (${app.linuxPackageBase})`
                                                    : ''}{' '}
                                                · {app.version || 'No version'}
                                            </p>
                                            {submissionStoreIds[app.id] &&
                                                downloadStats[
                                                    submissionStoreIds[app.id]
                                                ] && (
                                                    <>
                                                        <div className="mt-3 text-xs text-slate-300">
                                                            <span>
                                                                All-time
                                                                downloads:{' '}
                                                                {
                                                                    downloadStats[
                                                                        submissionStoreIds[
                                                                            app
                                                                                .id
                                                                        ]
                                                                    ].total
                                                                }
                                                            </span>
                                                        </div>
                                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                                            <img
                                                                src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/download-badge?${app.packageName ? `package_name=${encodeURIComponent(app.packageName)}` : `app_id=${encodeURIComponent(submissionStoreIds[app.id])}`}`}
                                                                alt={`${app.name} Luma Store downloads`}
                                                                className="h-5 w-auto"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    const badgeKey =
                                                                        app.packageName
                                                                            ? `package_name=${encodeURIComponent(app.packageName)}`
                                                                            : `app_id=${encodeURIComponent(submissionStoreIds[app.id])}`
                                                                    const discoverKey =
                                                                        app.packageName ||
                                                                        submissionStoreIds[
                                                                            app
                                                                                .id
                                                                        ]
                                                                    navigator.clipboard.writeText(
                                                                        `[![Luma Store downloads](${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/download-badge?${badgeKey})](${window.location.origin}/discover/${discoverKey})`
                                                                    )
                                                                }}
                                                                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                                                            >
                                                                Copy badge
                                                                Markdown
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <Link
                                                href={`/dashboard/apps/${app.id}`}
                                                className="ui-button-primary px-4 py-2 text-sm text-white"
                                            >
                                                Details
                                            </Link>
                                            {(
                                                [
                                                    'Rejected',
                                                    'Approved',
                                                    'Changes Requested',
                                                ] as SubmissionStatus[]
                                            ).includes(app.status) && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        beginEdit(app)
                                                    }
                                                    className="ui-button-secondary px-4 py-2 text-sm text-white"
                                                >
                                                    {app.status === 'Approved'
                                                        ? 'Submit update'
                                                        : app.status ===
                                                            'Changes Requested'
                                                          ? 'Fix changes'
                                                          : 'Edit & resubmit'}
                                                </button>
                                            )}
                                            {app.status !== 'Archived' && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void removeSubmission(
                                                            app
                                                        )
                                                    }
                                                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-200 hover:bg-rose-500/20"
                                                >
                                                    {app.status === 'Approved'
                                                        ? 'Archive app'
                                                        : 'Delete'}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </main>

                <aside className="space-y-4">
                    <div className={`${cardClass} p-5`}>
                        <h3 className="font-semibold text-white">
                            Platform rules
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-slate-400">
                            Every submission needs at least one platform.
                            Android, Windows and Linux can be selected together.
                            Add the matching download artifact for every
                            selected platform; Linux supports .deb and .rpm
                            packages.
                        </p>
                    </div>
                    <div className={`${cardClass} p-5`}>
                        <h3 className="font-semibold text-white">
                            Android Fastlane requirements
                        </h3>
                        <ul className="mt-4 space-y-2 text-sm text-slate-400">
                            <li>• title.txt</li>
                            <li>• short_description.txt</li>
                            <li>• full_description.txt</li>
                            <li>
                                • changelogs/&lt;versionCode&gt;.txt or
                                default.txt
                            </li>
                            <li>• images/phoneScreenshots/*</li>
                        </ul>
                    </div>
                </aside>
            </div>
        </div>
    )
}
