'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const features = [
    ['achievements', 'Achievements', 'Player unlocks'],
    ['saves', 'Cloud saves', 'Player save slots'],
    ['economy', 'Game economy', 'Currency transactions'],
    [
        'analytics',
        'Anonymous analytics',
        'Total events, not individual players',
    ],
    ['notifications', 'Notifications', 'In-game messages'],
    ['live_ops', 'Live Ops', 'Configured events'],
    ['auth', 'Player auth', 'Linked player accounts'],
    ['leaderboards', 'Leaderboards', 'Player score entries'],
] as const

type CountRow = { feature: string; entry_count: number }
type LoadResult = { rows: CountRow[] } | { error: true }

export default function GameServices({ gameId }: { gameId: string }) {
    const [result, setResult] = useState<LoadResult | null>(null)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        let cancelled = false
        async function load() {
            try {
                const { data, error } = await createClient().rpc(
                    'game_service_counts',
                    { target_game_id: gameId }
                )
                if (error || !data?.length)
                    throw new Error('Counts unavailable')
                if (!cancelled) setResult({ rows: data })
            } catch {
                if (!cancelled) setResult({ error: true })
            }
        }
        void load()
        return () => {
            cancelled = true
        }
    }, [gameId, attempt])

    return (
        <section className="mt-8 space-y-3 border-t border-white/10 pt-6">
            <h3 className="text-lg font-semibold text-white">Game services</h3>
            <p className="text-sm text-slate-400">
                Overview for this game. These counts reflect records written by
                a trusted backend; games are not connected automatically.
            </p>
            {!result ? (
                <p role="status" className="text-sm text-slate-400">
                    Loading game services…
                </p>
            ) : 'error' in result ? (
                <div className="space-y-2">
                    <p role="alert" className="text-sm text-rose-200">
                        Game services could not be loaded.
                    </p>
                    <button
                        type="button"
                        className="ui-button-secondary"
                        onClick={() => {
                            setResult(null)
                            setAttempt((value) => value + 1)
                        }}
                    >
                        Try again
                    </button>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table
                        aria-label="Game services"
                        className="w-full text-left text-sm"
                    >
                        <thead className="text-slate-400">
                            <tr>
                                <th scope="col" className="py-2 pr-4">
                                    Service
                                </th>
                                <th scope="col" className="py-2 pr-4">
                                    What is counted
                                </th>
                                <th scope="col" className="py-2 text-right">
                                    Entries
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {features.map(([key, name, description]) => (
                                <tr
                                    key={key}
                                    className="border-t border-white/10"
                                >
                                    <th
                                        scope="row"
                                        className="py-2 pr-4 font-medium text-white"
                                    >
                                        {name}
                                    </th>
                                    <td className="py-2 pr-4 text-slate-400">
                                        {description}
                                    </td>
                                    <td className="py-2 text-right text-slate-200 tabular-nums">
                                        {result.rows
                                            .find((row) => row.feature === key)
                                            ?.entry_count.toLocaleString() ??
                                            '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    )
}
