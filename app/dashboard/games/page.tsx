'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
    GAME_CATEGORIES,
    GAME_PLATFORMS,
    GAME_PLATFORM_LABELS,
    validateGameInput,
    type Game,
    type GamePlatform,
    type GameInput,
    type GameStatus,
} from '@/lib/luma/games'
import GameServices from './GameServices'

const emptyGame: GameInput = {
    title: '',
    description: '',
    instructions: '',
    category: 'arcade',
    platform: 'browser',
    play_url: null,
    download_url: null,
    cover_url: null,
    source_url: null,
    status: 'draft',
}

export default function DashboardGamesPage() {
    const [userId, setUserId] = useState<string | null>(null)
    const [games, setGames] = useState<Game[]>([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [attempt, setAttempt] = useState(0)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [form, setForm] = useState<GameInput>(emptyGame)
    const [saving, setSaving] = useState(false)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [saveError, setSaveError] = useState<string | null>(null)
    const [message, setMessage] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false
        async function load() {
            setLoading(true)
            setLoadError(null)
            try {
                const supabase = createClient()
                const {
                    data: { user },
                    error,
                } = await supabase.auth.getUser()
                if (cancelled) return
                if (!user) {
                    setUserId(null)
                    setGames([])
                    if (error && error.name !== 'AuthSessionMissingError')
                        throw error
                    return
                }
                if (error) throw error
                setUserId(user.id)
                const result = await supabase
                    .from('games')
                    .select('*')
                    .eq('developer_id', user.id)
                    .order('updated_at', { ascending: false })
                if (result.error) throw result.error
                if (!cancelled) setGames((result.data ?? []) as Game[])
            } catch {
                if (!cancelled)
                    setLoadError(
                        'Your games could not be loaded. Please try again.'
                    )
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        void load()
        return () => {
            cancelled = true
        }
    }, [attempt])

    function edit(game: Game | null) {
        setEditingId(game?.id ?? null)
        setForm(
            game
                ? {
                      title: game.title,
                      description: game.description,
                      instructions: game.instructions,
                      category: game.category,
                      platform: game.platform,
                      play_url: game.play_url,
                      download_url: game.download_url,
                      cover_url: game.cover_url,
                      source_url: game.source_url,
                      status: game.status,
                  }
                : { ...emptyGame }
        )
        setErrors({})
        setSaveError(null)
        setMessage(null)
    }

    function field<K extends keyof GameInput>(name: K, value: GameInput[K]) {
        setForm((current) => ({ ...current, [name]: value }))
        setErrors((current) => {
            const next = { ...current }
            delete next[name]
            return next
        })
        setMessage(null)
    }

    async function save(status: GameStatus) {
        if (saving || !userId) return
        setErrors({})
        setSaveError(null)
        setMessage(null)
        const validated = validateGameInput(
            {
                ...form,
                play_url: form.platform === 'browser' ? form.play_url : null,
                download_url:
                    form.platform === 'browser' ? null : form.download_url,
                status,
                ...(editingId ? { id: editingId } : {}),
            },
            window.location.origin
        )
        if (!validated.success) {
            setErrors(validated.errors)
            return
        }
        setSaving(true)
        try {
            const {
                data: { session },
                error,
            } = await createClient().auth.getSession()
            if (error || !session?.access_token || session.user.id !== userId)
                throw new Error(
                    'Your session has expired or changed. Please sign in again before saving.'
                )
            const response = await fetch('/api/luma/games', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(validated.data),
            })
            const body = await response.json()
            if (!response.ok) {
                if (body.errors && typeof body.errors === 'object') {
                    setErrors(
                        Object.fromEntries(
                            Object.entries(body.errors).filter(
                                (entry): entry is [string, string] =>
                                    typeof entry[1] === 'string'
                            )
                        )
                    )
                }
                throw new Error(
                    typeof body.error === 'string'
                        ? body.error
                        : 'Your game could not be saved.'
                )
            }
            const game = body.game as Game | undefined
            if (!game?.id)
                throw new Error(
                    'The server did not confirm the saved game. Reload your games before trying again.'
                )
            setGames((current) => [
                game,
                ...current.filter((item) => item.id !== game.id),
            ])
            setEditingId(game.id)
            setForm({
                title: game.title,
                description: game.description,
                instructions: game.instructions,
                category: game.category,
                platform: game.platform,
                play_url: game.play_url,
                download_url: game.download_url,
                cover_url: game.cover_url,
                source_url: game.source_url,
                status: game.status,
            })
            setMessage(
                game.status === 'published'
                    ? 'Game published. Anyone can now find it in the public games list.'
                    : 'Draft saved. This game is not listed publicly on Luma Store.'
            )
        } catch (error) {
            setSaveError(
                error instanceof Error
                    ? error.message
                    : 'Your game could not be saved. Please try again.'
            )
        } finally {
            setSaving(false)
        }
    }

    const fields = [
        ['title', 'Title', 'text', 120],
        form.platform === 'browser'
            ? (['play_url', 'Play URL (external HTTPS)', 'url', 2048] as const)
            : ([
                  'download_url',
                  'Download URL (required to publish)',
                  'url',
                  2048,
              ] as const),
        ['cover_url', 'Cover image URL (optional HTTPS)', 'url', 2048],
        ['source_url', 'Source code URL (optional HTTPS)', 'url', 2048],
    ] as const

    return (
        <main className="glass-page mx-auto max-w-7xl space-y-6 pb-20 sm:px-4">
            <div className="flex flex-wrap gap-5 text-sm text-indigo-300">
                <Link href="/dashboard">← Back to dashboard</Link>
                <Link href="/games">Browse public games →</Link>
            </div>
            <header>
                <p className="ui-eyebrow mb-3">Developer dashboard</p>
                <h1 className="text-3xl font-semibold text-white">
                    Your games
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
                    Publish browser, mobile, and desktop games. Use a public
                    HTTPS play URL for browser games or a download URL for
                    mobile and desktop games. Files are hosted externally.
                </p>
            </header>
            {loading ? (
                <div role="status" className="glass-panel p-8 text-slate-400">
                    Loading your games…
                </div>
            ) : loadError ? (
                <div
                    role="alert"
                    className="glass-panel space-y-4 p-6 text-rose-200"
                >
                    <p>{loadError}</p>
                    <button
                        className="ui-button-secondary"
                        onClick={() => setAttempt((value) => value + 1)}
                    >
                        Try again
                    </button>
                </div>
            ) : !userId ? (
                <section className="glass-panel space-y-4 p-6">
                    <h2 className="text-xl font-semibold text-white">
                        Sign in to manage games
                    </h2>
                    <p className="text-sm leading-6 text-slate-400">
                        Developer features require an account. Published games
                        can be browsed without signing in. Read our{' '}
                        <Link href="/privacy" className="text-indigo-300">
                            privacy policy
                        </Link>{' '}
                        before using the existing provider sign-in flow.
                    </p>
                    <Link href="/login" className="ui-button-primary">
                        Sign in
                    </Link>
                </section>
            ) : (
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                    <section className="glass-panel space-y-4 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-lg font-semibold text-white">
                                My games
                            </h2>
                            <button
                                disabled={saving}
                                onClick={() => edit(null)}
                                className="ui-button-secondary"
                            >
                                New game
                            </button>
                        </div>
                        {games.length === 0 ? (
                            <p className="text-sm leading-6 text-slate-400">
                                No games yet. Create a draft using the form to
                                get started.
                            </p>
                        ) : (
                            <ul className="space-y-3">
                                {games.map((game) => (
                                    <li
                                        key={game.id}
                                        className={`rounded-xl border p-4 ${editingId === game.id ? 'border-indigo-400/50 bg-indigo-500/10' : 'border-white/10'}`}
                                    >
                                        <h3 className="break-words font-medium text-white">
                                            {game.title}
                                        </h3>
                                        <p className="mt-1 text-xs capitalize text-slate-400">
                                            {game.status} ·{' '}
                                            {
                                                GAME_PLATFORM_LABELS[
                                                    game.platform
                                                ]
                                            }{' '}
                                            · {game.category}
                                        </p>
                                        <div className="mt-3 flex flex-wrap gap-4 text-sm">
                                            <button
                                                disabled={saving}
                                                onClick={() => edit(game)}
                                                className="text-indigo-300 disabled:opacity-50"
                                            >
                                                Edit game
                                            </button>
                                            {game.status === 'published' && (
                                                <Link
                                                    href={`/games/${game.id}`}
                                                    className="text-indigo-300"
                                                >
                                                    Preview public game ↗
                                                </Link>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                    <section className="glass-panel p-5 sm:p-7">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-xl font-semibold text-white">
                                {editingId ? 'Edit game' : 'Create game'}
                            </h2>
                            <span className="text-xs capitalize text-slate-400">
                                {editingId
                                    ? `Saved status: ${games.find((game) => game.id === editingId)?.status ?? form.status}`
                                    : 'New draft'}
                            </span>
                        </div>
                        <form
                            onSubmit={(event) => {
                                event.preventDefault()
                                const submitter = (
                                    event.nativeEvent as SubmitEvent
                                ).submitter
                                const status =
                                    submitter instanceof HTMLButtonElement &&
                                    submitter.value === 'draft'
                                        ? 'draft'
                                        : submitter instanceof
                                                HTMLButtonElement &&
                                            submitter.value === 'published'
                                          ? 'published'
                                          : form.status
                                void save(status)
                            }}
                            className="space-y-5"
                        >
                            <fieldset
                                disabled={saving}
                                className="space-y-5 disabled:opacity-60"
                            >
                                <div>
                                    <label
                                        htmlFor="game-platform"
                                        className="mb-2 block text-sm text-slate-300"
                                    >
                                        Platform
                                    </label>
                                    <select
                                        id="game-platform"
                                        value={form.platform}
                                        onChange={(event) =>
                                            field(
                                                'platform',
                                                event.target
                                                    .value as GamePlatform
                                            )
                                        }
                                        aria-invalid={!!errors.platform}
                                        aria-describedby={
                                            errors.platform
                                                ? 'error-platform'
                                                : 'game-platform-hint'
                                        }
                                        className="glass-input w-full"
                                    >
                                        {GAME_PLATFORMS.map((platform) => (
                                            <option
                                                key={platform}
                                                value={platform}
                                            >
                                                {GAME_PLATFORM_LABELS[platform]}
                                            </option>
                                        ))}
                                    </select>
                                    <p
                                        id="game-platform-hint"
                                        className="mt-2 text-sm text-slate-400"
                                    >
                                        {form.platform === 'browser'
                                            ? 'The host must allow iframe embedding. Test with a sandbox that blocks same-origin access.'
                                            : 'Link to a public HTTPS download or store page. Drafts can be saved without a link.'}
                                    </p>
                                    {errors.platform && (
                                        <p
                                            id="error-platform"
                                            className="mt-2 text-sm text-rose-200"
                                        >
                                            {errors.platform}
                                        </p>
                                    )}
                                </div>
                                {fields.map(
                                    ([name, label, type, maxLength]) => (
                                        <div key={name}>
                                            <label
                                                htmlFor={`game-${name}`}
                                                className="mb-2 block text-sm text-slate-300"
                                            >
                                                {label}
                                            </label>
                                            <input
                                                id={`game-${name}`}
                                                type={type}
                                                maxLength={maxLength}
                                                required={
                                                    name === 'title' ||
                                                    name === 'play_url'
                                                }
                                                value={form[name] ?? ''}
                                                onChange={(event) =>
                                                    field(
                                                        name,
                                                        event.target.value
                                                    )
                                                }
                                                aria-invalid={!!errors[name]}
                                                aria-describedby={
                                                    errors[name]
                                                        ? `error-${name}`
                                                        : undefined
                                                }
                                                className="glass-input w-full"
                                            />
                                            {errors[name] && (
                                                <p
                                                    id={`error-${name}`}
                                                    className="mt-2 text-sm text-rose-200"
                                                >
                                                    {errors[name]}
                                                </p>
                                            )}
                                        </div>
                                    )
                                )}
                                {(
                                    [
                                        ['description', 'Description'],
                                        [
                                            'instructions',
                                            'Instructions and controls',
                                        ],
                                    ] as const
                                ).map(([name, label]) => (
                                    <div key={name}>
                                        <label
                                            htmlFor={`game-${name}`}
                                            className="mb-2 block text-sm text-slate-300"
                                        >
                                            {label}
                                        </label>
                                        <textarea
                                            id={`game-${name}`}
                                            required
                                            maxLength={5000}
                                            rows={5}
                                            value={form[name]}
                                            onChange={(event) =>
                                                field(name, event.target.value)
                                            }
                                            aria-invalid={!!errors[name]}
                                            aria-describedby={
                                                errors[name]
                                                    ? `error-${name}`
                                                    : undefined
                                            }
                                            className="glass-input w-full resize-y"
                                        />
                                        {errors[name] && (
                                            <p
                                                id={`error-${name}`}
                                                className="mt-2 text-sm text-rose-200"
                                            >
                                                {errors[name]}
                                            </p>
                                        )}
                                    </div>
                                ))}
                                <div>
                                    <label
                                        htmlFor="game-category"
                                        className="mb-2 block text-sm text-slate-300"
                                    >
                                        Category
                                    </label>
                                    <select
                                        id="game-category"
                                        className="glass-input w-full"
                                        value={form.category}
                                        onChange={(event) =>
                                            field(
                                                'category',
                                                event.target
                                                    .value as GameInput['category']
                                            )
                                        }
                                    >
                                        {GAME_CATEGORIES.map((category) => (
                                            <option
                                                key={category}
                                                value={category}
                                            >
                                                {category
                                                    .charAt(0)
                                                    .toUpperCase() +
                                                    category.slice(1)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label
                                        htmlFor="game-status"
                                        className="mb-2 block text-sm text-slate-300"
                                    >
                                        Status to save
                                    </label>
                                    <select
                                        id="game-status"
                                        className="glass-input w-full"
                                        value={form.status}
                                        onChange={(event) =>
                                            field(
                                                'status',
                                                event.target.value as GameStatus
                                            )
                                        }
                                    >
                                        <option value="draft">
                                            Draft — not public
                                        </option>
                                        <option value="published">
                                            Published — anyone can play
                                        </option>
                                    </select>
                                </div>
                                <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/5 p-4 text-sm leading-6 text-slate-300">
                                    Publishing is immediate: your game appears
                                    publicly and anyone can play without an
                                    account. You can publish it yourself,
                                    without review. Saving an existing published
                                    game as a draft removes it from public
                                    listing and play pages; it does not remove
                                    your externally hosted files.
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    <button
                                        type="submit"
                                        name="status"
                                        value={form.status}
                                        className={
                                            form.status === 'published'
                                                ? 'ui-button-primary'
                                                : 'ui-button-secondary'
                                        }
                                    >
                                        {saving
                                            ? 'Saving…'
                                            : form.status === 'published'
                                              ? 'Publish publicly'
                                              : 'Save draft'}
                                    </button>
                                    <button
                                        type="submit"
                                        name="status"
                                        value={
                                            form.status === 'draft'
                                                ? 'published'
                                                : 'draft'
                                        }
                                        className="ui-button-secondary"
                                    >
                                        {form.status === 'draft'
                                            ? 'Publish publicly instead'
                                            : 'Save as draft instead'}
                                    </button>
                                </div>
                            </fieldset>
                            {Object.keys(errors).length > 0 && (
                                <div
                                    role="alert"
                                    className="text-sm text-rose-200"
                                >
                                    Please correct the highlighted fields.
                                    {errors.category && (
                                        <p>{errors.category}</p>
                                    )}
                                    {errors.status && <p>{errors.status}</p>}
                                </div>
                            )}
                            {saveError && (
                                <p
                                    role="alert"
                                    className="text-sm text-rose-200"
                                >
                                    {saveError}
                                </p>
                            )}
                            {message && (
                                <p
                                    role="status"
                                    className="text-sm text-emerald-200"
                                >
                                    {message}
                                </p>
                            )}
                            {editingId &&
                                games.find((game) => game.id === editingId)
                                    ?.status === 'published' && (
                                    <Link
                                        href={`/games/${editingId}`}
                                        className="inline-flex text-sm text-indigo-300"
                                    >
                                        Preview published game →
                                    </Link>
                                )}
                        </form>
                        {editingId && (
                            <GameServices key={editingId} gameId={editingId} />
                        )}
                    </section>
                </div>
            )}
        </main>
    )
}
