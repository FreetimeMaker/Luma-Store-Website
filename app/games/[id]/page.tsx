'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
    GAME_IFRAME_ALLOW,
    GAME_IFRAME_SANDBOX,
    GAME_PLATFORM_LABELS,
    isGameId,
    validateGameUrl,
    type Game,
} from '@/lib/luma/games'

export default function GamePage() {
    const { id } = useParams<{ id: string }>()
    const [result, setResult] = useState<{
        id: string
        game: Game | null
        developer: string | null
    } | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [attempt, setAttempt] = useState(0)
    const [consentedId, setConsentedId] = useState<string | null>(null)
    const [frameError, setFrameError] = useState<string | null>(null)
    const player = useRef<HTMLDivElement>(null)

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setError(null)
        setConsentedId(null)
        setFrameError(null)
        async function load() {
            try {
                if (!isGameId(id)) {
                    if (!cancelled)
                        setResult({ id, game: null, developer: null })
                    return
                }
                const supabase = createClient()
                const { data, error } = await supabase
                    .from('games')
                    .select('*')
                    .eq('id', id)
                    .eq('status', 'published')
                    .maybeSingle()
                if (error) throw error
                if (cancelled) return
                const game = data as Game | null
                setResult({ id, game, developer: null })
                if (game?.developer_id) {
                    // Attribution is optional: a missing public profile must not block play.
                    try {
                        const profile = await supabase
                            .from('luma_developer_profiles')
                            .select('display_name')
                            .eq('developer_id', game.developer_id)
                            .maybeSingle()
                        if (!cancelled && !profile.error)
                            setResult({
                                id,
                                game,
                                developer: profile.data?.display_name || null,
                            })
                    } catch {
                        /* Keep the game available without optional attribution. */
                    }
                }
            } catch {
                if (!cancelled)
                    setError('This game could not be loaded. Please try again.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        void load()
        return () => {
            cancelled = true
        }
    }, [id, attempt])

    async function fullscreen() {
        setFrameError(null)
        try {
            if (!player.current?.requestFullscreen)
                throw new Error('Unsupported')
            await player.current.requestFullscreen()
        } catch {
            setFrameError(
                'Fullscreen is unavailable or was denied by your browser. You can still play here.'
            )
        }
    }

    const game = result?.id === id ? result.game : null
    const isBrowser = game?.platform === 'browser'
    const playUrl = isBrowser ? validateGameUrl(game?.play_url) : null
    const downloadUrl = !isBrowser ? validateGameUrl(game?.download_url) : null
    const sourceUrl = game?.source_url ? validateGameUrl(game.source_url) : null
    const active = !!playUrl && consentedId === id

    return (
        <main className="glass-page mx-auto max-w-6xl space-y-6 pb-20 sm:px-4">
            <Link
                href="/games"
                className="text-sm text-indigo-300 hover:text-indigo-200"
            >
                ← Back to games
            </Link>
            {loading || (!error && result?.id !== id) ? (
                <div role="status" className="glass-panel p-8 text-slate-400">
                    Loading game…
                </div>
            ) : error ? (
                <div
                    role="alert"
                    className="glass-panel space-y-4 p-6 text-rose-200"
                >
                    <p>{error}</p>
                    <button
                        className="ui-button-secondary"
                        onClick={() => setAttempt((value) => value + 1)}
                    >
                        Try again
                    </button>
                </div>
            ) : !game ? (
                <section className="glass-panel p-8">
                    <h1 className="text-2xl font-semibold text-white">
                        Game not found
                    </h1>
                    <p className="mt-3 text-slate-400">
                        This game may be unpublished or the link may be
                        incorrect.
                    </p>
                </section>
            ) : (
                <>
                    <header>
                        <p className="ui-eyebrow mb-3 capitalize">
                            {GAME_PLATFORM_LABELS[game.platform]} ·{' '}
                            {game.category}
                        </p>
                        <h1 className="break-words text-3xl font-semibold text-white sm:text-4xl">
                            {game.title}
                        </h1>
                        {result?.developer && (
                            <p className="mt-3 text-sm text-slate-400">
                                By{' '}
                                <Link
                                    href={`/developers/${game.developer_id}`}
                                    className="text-indigo-300 hover:text-indigo-200"
                                >
                                    {result.developer}
                                </Link>
                            </p>
                        )}
                    </header>
                    {!isBrowser ? (
                        <section className="glass-panel space-y-4 p-6">
                            <h2 className="text-xl font-semibold text-white">
                                Get this game
                            </h2>
                            {downloadUrl ? (
                                <>
                                    <p className="break-words text-sm text-slate-400">
                                        This link opens the developer’s external
                                        download page at{' '}
                                        <strong>
                                            {new URL(downloadUrl).hostname}
                                        </strong>
                                        . Check compatibility before installing.
                                    </p>
                                    <a
                                        href={downloadUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="ui-button-primary"
                                    >
                                        Open download page ↗
                                    </a>
                                </>
                            ) : (
                                <p
                                    role="alert"
                                    className="text-sm text-rose-200"
                                >
                                    This game does not have a valid download
                                    URL.
                                </p>
                            )}
                        </section>
                    ) : (
                        <section className="glass-panel overflow-hidden">
                            <div
                                ref={player}
                                className="flex min-h-80 w-full items-center justify-center bg-slate-950 p-4 sm:aspect-video sm:p-0"
                            >
                                {active && playUrl ? (
                                    <iframe
                                        key={game.id}
                                        src={playUrl}
                                        title={game.title}
                                        sandbox={GAME_IFRAME_SANDBOX}
                                        allow={GAME_IFRAME_ALLOW}
                                        allowFullScreen
                                        referrerPolicy="no-referrer"
                                        className="h-[65vh] min-h-80 w-full border-0 sm:h-full"
                                        onError={() =>
                                            setFrameError(
                                                'The external game could not be loaded. Its host may not allow embedding.'
                                            )
                                        }
                                    />
                                ) : (
                                    <div className="max-w-xl space-y-4 p-4 text-center sm:p-8">
                                        <h2 className="text-xl font-semibold text-white">
                                            Load this external game?
                                        </h2>
                                        {playUrl ? (
                                            <>
                                                <p className="break-words text-sm leading-6 text-slate-300">
                                                    Playing connects your
                                                    browser to{' '}
                                                    <strong>
                                                        {
                                                            new URL(playUrl)
                                                                .hostname
                                                        }
                                                    </strong>
                                                    . That host and services
                                                    used by the game will
                                                    receive your IP address and
                                                    connection information and
                                                    may process data under their
                                                    own privacy policies. The
                                                    game is not loaded until you
                                                    agree.
                                                </p>
                                                <p className="text-xs leading-5 text-slate-400">
                                                    The sandbox limits access to
                                                    this site and may prevent
                                                    storage or other game
                                                    features from working.{' '}
                                                    <Link
                                                        href="/privacy"
                                                        className="text-indigo-300"
                                                    >
                                                        Read Luma’s privacy
                                                        policy
                                                    </Link>
                                                    .
                                                </p>
                                                <button
                                                    className="ui-button-primary"
                                                    onClick={() => {
                                                        setFrameError(null)
                                                        setConsentedId(id)
                                                    }}
                                                >
                                                    Agree and load game
                                                </button>
                                            </>
                                        ) : (
                                            <p
                                                role="alert"
                                                className="text-rose-200"
                                            >
                                                This game does not have a valid
                                                external HTTPS play URL.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                            {active && (
                                <div className="flex flex-wrap items-center gap-3 border-t border-white/10 p-4">
                                    <button
                                        onClick={() => void fullscreen()}
                                        className="ui-button-secondary"
                                    >
                                        Fullscreen
                                    </button>
                                    <button
                                        onClick={() => {
                                            setConsentedId(null)
                                            setFrameError(null)
                                        }}
                                        className="ui-button-secondary"
                                    >
                                        Unload game
                                    </button>
                                </div>
                            )}
                        </section>
                    )}
                    {isBrowser && frameError && (
                        <p role="alert" className="text-sm text-amber-200">
                            {frameError}
                        </p>
                    )}
                    {active && (
                        <p className="text-xs leading-5 text-slate-400">
                            Blank game? The external HTTPS host must allow
                            iframe embedding. Some games need storage features
                            that this sandbox intentionally restricts.
                        </p>
                    )}
                    <div className="grid gap-5 md:grid-cols-2">
                        <section className="glass-panel p-6">
                            <h2 className="text-lg font-semibold text-white">
                                About this game
                            </h2>
                            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                                {game.description}
                            </p>
                            {sourceUrl && (
                                <a
                                    href={sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-5 inline-flex text-sm text-indigo-300"
                                >
                                    View source ↗
                                </a>
                            )}
                        </section>
                        <section className="glass-panel p-6">
                            <h2 className="text-lg font-semibold text-white">
                                {isBrowser
                                    ? 'How to play'
                                    : 'Installation and controls'}
                            </h2>
                            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                                {game.instructions}
                            </p>
                        </section>
                    </div>
                </>
            )}
        </main>
    )
}
