'use client'

import React, { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import type { UserResponse } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

function ProviderIcon({
    provider,
}: {
    provider: 'github' | 'gitlab' | 'codeberg'
}) {
    return (
        <img
            src={
                provider === 'github'
                    ? '/github.svg'
                    : provider === 'gitlab'
                      ? '/gitlab.svg'
                      : 'https://design.codeberg.org/logo-kit/icon.svg'
            }
            alt=""
            aria-hidden="true"
            className="h-5 w-5 shrink-0 object-contain"
        />
    )
}

function safeNext(value: string | null) {
    return value?.startsWith('/') && !value.startsWith('//') ? value : '/'
}

function authOrigin() {
    return typeof window === 'undefined' ? '' : window.location.origin
}

function LoginContent() {
    const supabase = useMemo(() => createClient(), [])
    const router = useRouter()
    const searchParams = useSearchParams()
    safeNext(searchParams.get('next'))
    const [signInError, setSignInError] = useState<string | null>(
        searchParams.get('error')
    )

    useEffect(() => {
        const urlError = searchParams.get('error')
        if (urlError) console.error('[login] Sign-in failed:', urlError)
    }, [searchParams])

    useEffect(() => {
        supabase.auth.getUser().then(({ data }: UserResponse) => {
            if (data.user) {
                router.replace('/dashboard')
            }
        })
    }, [router, supabase])

    async function redirectTo(provider: 'github' | 'gitlab' | 'codeberg') {
        setSignInError(null)
        const destination = '/dashboard'
        const callbackUrl = `${authOrigin()}/auth/callback?next=${encodeURIComponent(destination)}`

        const { error } = await supabase.auth.signInWithOAuth({
            provider: provider === 'codeberg' ? 'custom:codeberg' : provider,
            options: {
                redirectTo: callbackUrl,
                scopes:
                    provider === 'github'
                        ? 'read:user public_repo'
                        : provider === 'gitlab'
                          ? 'read_user read_api'
                          : 'openid profile email read:user read:repository write:repository',
            },
        })

        if (error) {
            console.error('Login error:', error.message)
            setSignInError(
                provider === 'codeberg'
                    ? `Codeberg sign-in could not be started: ${error.message}`
                    : error.message
            )
        }
    }

    return (
        <main className="glass-page flex min-h-[65vh] items-center justify-center py-5 sm:min-h-[70vh] sm:px-6 sm:py-8">
            <div className="glass-panel w-full max-w-md p-5 sm:p-8">
                <p className="ui-eyebrow mb-3">Developer access</p>
                <h1 className="text-2xl font-semibold text-white">
                    Sign in to Luma Store
                </h1>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                    Sign in with GitHub, GitLab, or Codeberg only to access
                    developer features. Browsing apps, reading app information,
                    and downloading public releases do not require an account.
                </p>

                <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.025] p-3 text-xs leading-5 text-slate-400">
                    GitHub, GitLab, and Codeberg handle the OAuth sign-in and
                    may process connection information under their own privacy
                    policies. Read the{' '}
                    <Link
                        href="/privacy"
                        className="font-medium text-indigo-300 hover:text-indigo-200"
                    >
                        Luma Store privacy policy
                    </Link>{' '}
                    before signing in.
                </div>

                {signInError ? (
                    <div
                        role="alert"
                        className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm leading-5 text-red-200"
                    >
                        {signInError}
                    </div>
                ) : null}

                <div className="mt-6 flex flex-col gap-3">
                    <button
                        onClick={() => redirectTo('github')}
                        className="ui-button-primary min-h-12 w-full justify-start px-4 py-3 text-left"
                    >
                        <ProviderIcon provider="github" />
                        <span className="font-medium text-slate-200">
                            Sign in with GitHub
                        </span>
                    </button>
                    <button
                        onClick={() => redirectTo('gitlab')}
                        className="ui-button-secondary min-h-12 w-full justify-start px-4 py-3 text-left"
                    >
                        <ProviderIcon provider="gitlab" />
                        <span className="font-medium text-slate-200">
                            Sign in with GitLab
                        </span>
                    </button>
                    <button
                        onClick={() => redirectTo('codeberg')}
                        className="ui-button-secondary min-h-12 w-full justify-start px-4 py-3 text-left"
                    >
                        <ProviderIcon provider="codeberg" />
                        <span className="font-medium text-slate-200">
                            Sign in with Codeberg
                        </span>
                    </button>
                </div>

                <Link
                    href="/"
                    className="mt-4 inline-flex text-sm font-medium text-slate-400 transition hover:text-white"
                >
                    ← Continue without an account
                </Link>
            </div>
        </main>
    )
}

export default function LoginPage() {
    return (
        <Suspense
            fallback={
                <div className="glass-page flex min-h-[70vh] items-center justify-center text-slate-400">
                    Loading…
                </div>
            }
        >
            <LoginContent />
        </Suspense>
    )
}
