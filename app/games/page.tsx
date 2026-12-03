'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
    GAME_CATEGORIES,
    GAME_PLATFORMS,
    GAME_PLATFORM_LABELS,
    type Game,
} from '@/lib/luma/games'

export default function GamesPage() {
    const [games, setGames] = useState<Game[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [attempt, setAttempt] = useState(0)
    const [search, setSearch] = useState('')
    const [category, setCategory] = useState('all')
    const [platform, setPlatform] = useState('all')

    useEffect(() => {
        let cancelled = false
        async function load() {
            setLoading(true)
            setError(null)
            try {
                const { data, error } = await createClient()
                    .from('games')
                    .select('*')
                    .eq('status', 'published')
                    .order('created_at', { ascending: false })
                if (error) throw error
                if (!cancelled) setGames((data ?? []) as Game[])
            } catch {
                if (!cancelled)
                    setError('Games could not be loaded. Please try again.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        void load()
        return () => {
            cancelled = true
        }
    }, [attempt])

    const filtered = useMemo(
        () =>
            games.filter(
                (game) =>
                    (category === 'all' || game.category === category) &&
                    (platform === 'all' || game.platform === platform) &&
                    `${game.title} ${game.description}`
                        .toLowerCase()
                        .includes(search.trim().toLowerCase())
            ),
        [games, search, category, platform]
    )

    return (
        <main className="glass-page mx-auto max-w-7xl space-y-6 pb-20 sm:px-4">
            <Link
                href="/"
                className="text-sm text-indigo-300 hover:text-indigo-200"
            >
                ← Back to store
            </Link>
            <header className="glass-panel p-6 sm:p-8">
                <p className="ui-eyebrow mb-3">Browser · Mobile · Desktop</p>
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                    Games
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                    Discover games published by developers. Play in your browser
                    or visit the developer’s download page for mobile and
                    desktop.
                </p>
                <Link
                    href="/dashboard/games"
                    className="ui-button-secondary mt-5"
                >
                    Publish your game
                </Link>
            </header>
            <div className="grid gap-4 sm:grid-cols-[1fr_12rem_12rem]">
                <label className="space-y-2 text-sm text-slate-300">
                    Search games
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search titles and descriptions"
                        className="glass-input w-full"
                    />
                </label>
                <label className="space-y-2 text-sm text-slate-300">
                    Category
                    <select
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                        className="glass-input w-full"
                    >
                        <option value="all">All categories</option>
                        {GAME_CATEGORIES.map((value) => (
                            <option key={value} value={value}>
                                {value.charAt(0).toUpperCase() + value.slice(1)}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="space-y-2 text-sm text-slate-300">
                    Platform
                    <select
                        value={platform}
                        onChange={(event) => setPlatform(event.target.value)}
                        className="glass-input w-full"
                    >
                        <option value="all">All platforms</option>
                        {GAME_PLATFORMS.map((value) => (
                            <option key={value} value={value}>
                                {GAME_PLATFORM_LABELS[value]}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            {loading ? (
                <div role="status" className="glass-panel p-8 text-slate-400">
                    Loading games…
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
            ) : filtered.length === 0 ? (
                <div className="glass-panel p-8 text-slate-400">
                    <h2 className="text-lg font-semibold text-white">
                        {games.length
                            ? 'No matching games'
                            : 'No games published yet'}
                    </h2>
                    <p className="mt-2">
                        {games.length
                            ? 'Try another search or change the filters.'
                            : 'Check back soon or publish your own game.'}
                    </p>
                    {games.length > 0 && (
                        <button
                            onClick={() => {
                                setSearch('')
                                setCategory('all')
                                setPlatform('all')
                            }}
                            className="ui-button-secondary mt-4"
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            ) : (
                <section
                    aria-label="Games"
                    className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
                >
                    {filtered.map((game) => (
                        <Link
                            key={game.id}
                            href={`/games/${game.id}`}
                            className="glass-panel group overflow-hidden transition hover:border-indigo-400/40"
                        >
                            <div
                                className="flex aspect-video items-center justify-center bg-indigo-500/10 text-4xl font-semibold text-indigo-300"
                                aria-hidden="true"
                            >
                                {game.cover_url ? (
                                    <img
                                        src={game.cover_url}
                                        alt=""
                                        loading="lazy"
                                        referrerPolicy="no-referrer"
                                        className="h-full w-full object-cover"
                                        onError={(event) => {
                                            event.currentTarget.style.display =
                                                'none'
                                        }}
                                    />
                                ) : (
                                    game.title.slice(0, 1).toUpperCase()
                                )}
                            </div>
                            <div className="space-y-3 p-5">
                                <p className="text-xs font-medium capitalize text-indigo-300">
                                    {GAME_PLATFORM_LABELS[game.platform]} ·{' '}
                                    {game.category}
                                </p>
                                <h2 className="break-words text-xl font-semibold text-white group-hover:text-indigo-200">
                                    {game.title}
                                </h2>
                                <p className="line-clamp-3 text-sm leading-6 text-slate-400">
                                    {game.description}
                                </p>
                                <span className="inline-flex text-sm font-medium text-indigo-300">
                                    {game.platform === 'browser'
                                        ? 'Play game →'
                                        : 'View download →'}
                                </span>
                            </div>
                        </Link>
                    ))}
                </section>
            )}
        </main>
    )
}
