export const GAME_CATEGORIES = [
    'arcade',
    'puzzle',
    'action',
    'strategy',
    'sports',
    'other',
] as const
export type GameCategory = (typeof GAME_CATEGORIES)[number]
export type GameStatus = 'draft' | 'published'
export const GAME_PLATFORMS = ['browser', 'mobile', 'desktop'] as const
export type GamePlatform = (typeof GAME_PLATFORMS)[number]
export const GAME_PLATFORM_LABELS: Record<GamePlatform, string> = {
    browser: 'Browser',
    mobile: 'Mobile',
    desktop: 'Desktop',
}
export type Game = {
    id: string
    developer_id: string
    title: string
    description: string
    instructions: string
    category: GameCategory
    platform: GamePlatform
    play_url: string | null
    download_url: string | null
    cover_url: string | null
    source_url: string | null
    status: GameStatus
    created_at: string
    updated_at: string
}
export type GameInput = Pick<
    Game,
    | 'title'
    | 'description'
    | 'instructions'
    | 'category'
    | 'platform'
    | 'play_url'
    | 'download_url'
    | 'cover_url'
    | 'source_url'
    | 'status'
>
export type GameValidationResult =
    | { success: true; data: GameInput & { id?: string } }
    | { success: false; errors: Record<string, string> }
export const GAME_IFRAME_SANDBOX =
    'allow-scripts allow-pointer-lock allow-forms'
export const GAME_IFRAME_ALLOW = 'fullscreen'
export const isGameId = (value: unknown): value is string =>
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        value
    )

/** Syntactic public-host check, not DNS resolution. Never fetch these URLs on the server. */
export function validateGameUrl(
    value: unknown,
    requestOrigin?: string
): string | null {
    if (
        typeof value !== 'string' ||
        value.length > 2048 ||
        /[\s\\\u0000-\u001f\u007f]/.test(value)
    )
        return null
    try {
        const url = new URL(value)
        if (
            !value.startsWith('https://') ||
            url.protocol !== 'https:' ||
            url.username ||
            url.password ||
            (url.port && url.port !== '443')
        )
            return null
        const host = url.hostname.toLowerCase()
        const labels = host.split('.')
        if (
            labels.length < 2 ||
            host.length > 253 ||
            labels.some(
                (label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)
            )
        )
            return null
        if (!/^[a-z]{2,63}$/.test(labels[labels.length - 1])) return null
        if (
            /(^|\.)(localhost|local|internal|intranet|lan|home|test|invalid|example|onion|arpa)$/.test(
                host
            )
        )
            return null
        if (
            /(^|\.)(example\.(com|net|org)|localtest\.me|lvh\.me|nip\.io|sslip\.io)$/.test(
                host
            )
        )
            return null
        if (requestOrigin && url.origin === new URL(requestOrigin).origin)
            return null
        return url.href
    } catch {
        return null
    }
}

/** Full replacement of editable fields, not a partial patch. Ownership is never accepted. */
export function validateGameInput(
    input: unknown,
    requestOrigin?: string
): GameValidationResult {
    if (!input || typeof input !== 'object' || Array.isArray(input))
        return { success: false, errors: { input: 'Expected a game object.' } }
    const raw = input as Record<string, unknown>
    const errors: Record<string, string> = {}
    const allowed = new Set([
        'id',
        'title',
        'description',
        'instructions',
        'category',
        'platform',
        'play_url',
        'download_url',
        'cover_url',
        'source_url',
        'status',
    ])
    for (const key of Object.keys(raw))
        if (!allowed.has(key)) errors[key] = 'Unknown or read-only field.'
    if (raw.id !== undefined && !isGameId(raw.id))
        errors.id = 'Expected a UUID.'
    const text = (key: string, max: number) => {
        const value = typeof raw[key] === 'string' ? raw[key].trim() : ''
        if (!value || Array.from(value).length > max || value.includes('\0'))
            errors[key] = `Required; maximum ${max} characters.`
        return value
    }
    const title = text('title', 120)
    const description = text('description', 5000)
    const instructions = text('instructions', 5000)
    if (!GAME_CATEGORIES.includes(raw.category as GameCategory))
        errors.category = 'Invalid category.'
    if (raw.status !== 'draft' && raw.status !== 'published')
        errors.status = 'Expected draft or published.'
    const platform = raw.platform === undefined ? 'browser' : raw.platform
    if (!GAME_PLATFORMS.includes(platform as GamePlatform))
        errors.platform = 'Invalid platform.'
    const optionalUrl = (key: string) => {
        if (raw[key] === undefined || raw[key] === null || raw[key] === '')
            return null
        const value = validateGameUrl(raw[key], requestOrigin)
        if (!value) errors[key] = 'Expected a public HTTPS URL or null.'
        return value
    }
    const play_url = optionalUrl('play_url')
    const download_url = optionalUrl('download_url')
    if (platform === 'browser') {
        if (!play_url) errors.play_url = 'A public HTTPS play URL is required.'
        if (download_url)
            errors.download_url = 'Browser games use a play URL only.'
    } else if (platform === 'mobile' || platform === 'desktop') {
        if (play_url) errors.play_url = 'Native games use a download URL only.'
        if (raw.status === 'published' && !download_url)
            errors.download_url =
                'A public HTTPS download URL is required to publish.'
    }
    const cover_url = optionalUrl('cover_url')
    const source_url = optionalUrl('source_url')
    if (Object.keys(errors).length) return { success: false, errors }
    return {
        success: true,
        data: {
            ...(raw.id === undefined ? {} : { id: raw.id as string }),
            title,
            description,
            instructions,
            category: raw.category as GameCategory,
            platform: platform as GamePlatform,
            play_url,
            download_url,
            cover_url,
            source_url,
            status: raw.status as GameStatus,
        },
    }
}
