'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import type {
    AuthChangeEvent,
    Session,
    User,
    UserResponse,
} from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

export default function AuthNav() {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [profileMenuOpen, setProfileMenuOpen] = useState(false)
    const [showSearch, setShowSearch] = useState(false)
    const [showHelp, setShowHelp] = useState(false)
    const [searchValue, setSearchValue] = useState('')
    const profileMenuRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLDivElement>(null)
    const helpRef = useRef<HTMLDivElement>(null)
    const router = useRouter()
    const pathname = usePathname()
    const supabase = useMemo(() => createClient(), [])
    const isAppsActive = pathname === '/'
    const isDevelopersActive =
        pathname === '/login' || pathname.startsWith('/dashboard')

    function handleSearchSubmit() {
        const trimmed = searchValue.trim()
        if (!trimmed) {
            setShowSearch(false)
            return
        }

        router.push(`/?search=${encodeURIComponent(trimmed)}`)
        setShowSearch(false)
        setSearchValue('')
    }

    useEffect(() => {
        supabase.auth.getUser().then(({ data }: UserResponse) => {
            setUser(data.user ?? null)
            setLoading(false)
        })

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange(
            (_event: AuthChangeEvent, session: Session | null) => {
                setUser(session?.user ?? null)
                setLoading(false)
            }
        )

        return () => subscription.unsubscribe()
    }, [supabase])

    useEffect(() => {
        function handlePointerDown(event: MouseEvent) {
            const target = event.target as Node
            if (!profileMenuRef.current?.contains(target)) {
                setProfileMenuOpen(false)
            }
            if (
                showSearch &&
                searchRef.current &&
                !searchRef.current.contains(target)
            ) {
                setShowSearch(false)
            }
            if (
                showHelp &&
                helpRef.current &&
                !helpRef.current.contains(target)
            ) {
                setShowHelp(false)
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setProfileMenuOpen(false)
                setShowSearch(false)
                setShowHelp(false)
            }
        }

        document.addEventListener('mousedown', handlePointerDown)
        document.addEventListener('keydown', handleEscape)

        return () => {
            document.removeEventListener('mousedown', handlePointerDown)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [showHelp, showSearch])

    async function handleLogout() {
        setProfileMenuOpen(false)
        await supabase.auth.signOut()
        router.push('/login')
        router.refresh()
    }

    const name =
        user?.user_metadata?.full_name ||
        user?.user_metadata?.name ||
        user?.email ||
        'User'
    const avatarUrl =
        user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null
    const initials = String(name)
        .split(' ')
        .map((part: string) => part[0])
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase()

    return (
        <nav className="relative flex w-full items-center justify-between gap-2 sm:gap-4">
            <Link
                href="/"
                className="group flex min-w-0 items-center gap-3"
                aria-label="Luma Store home"
            >
                <Image
                    src="/apple-touch-icon.png"
                    alt="Luma Store"
                    width={40}
                    height={40}
                    priority
                    className="h-9 w-9 shrink-0 object-cover sm:h-10 sm:w-10"
                />
                <div className="min-w-0">
                    <div className="truncate text-[18px] font-semibold tracking-tight text-white transition-colors group-hover:text-indigo-200 sm:text-[22px]">
                        Luma Store
                    </div>
                    <div className="hidden text-[11px] text-slate-500 sm:block"></div>
                </div>
            </Link>

            <Link
                href="/games"
                className="nav-tab md:hidden"
                aria-label="Play browser games"
            >
                Games
            </Link>
            <div className="hidden items-center gap-1 md:flex">
                <Link
                    href="/"
                    aria-current={isAppsActive ? 'page' : undefined}
                    className={`nav-tab ${isAppsActive ? 'active' : ''}`}
                >
                    Apps
                </Link>
                <Link
                    href="/games"
                    aria-current={
                        pathname.startsWith('/games') ? 'page' : undefined
                    }
                    className={`nav-tab ${pathname.startsWith('/games') ? 'active' : 'text-slate-400 hover:text-white'}`}
                >
                    Games
                </Link>
                <Link
                    href="/support"
                    aria-current={pathname === '/support' ? 'page' : undefined}
                    className={`nav-tab ${pathname === '/support' ? 'active' : 'text-slate-400 hover:text-white'}`}
                >
                    Donate
                </Link>
                <Link
                    href="/login?next=/dashboard"
                    aria-current={isDevelopersActive ? 'page' : undefined}
                    className={`nav-tab ${isDevelopersActive ? 'active' : 'text-slate-400 hover:text-white'}`}
                >
                    Developers
                </Link>
            </div>

            <div className="ml-auto flex items-center gap-1.5">
                {showSearch ? (
                    <div
                        ref={searchRef}
                        className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 flex items-center overflow-hidden rounded-2xl border border-white/10 bg-[#111923] shadow-xl shadow-black/30 sm:left-1/2 sm:right-auto sm:top-1/2 sm:w-[42rem] sm:max-w-[70vw] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-full"
                    >
                        <Image
                            src="/search.png"
                            alt="Search"
                            width={16}
                            height={16}
                            className="ml-3 h-4 w-4 shrink-0 object-contain"
                        />
                        <input
                            type="text"
                            value={searchValue}
                            onChange={(event) =>
                                setSearchValue(event.target.value)
                            }
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault()
                                    handleSearchSubmit()
                                }
                            }}
                            onBlur={() =>
                                window.setTimeout(() => {
                                    if (
                                        !searchRef.current?.contains(
                                            document.activeElement
                                        )
                                    ) {
                                        setShowSearch(false)
                                        setSearchValue('')
                                    }
                                }, 80)
                            }
                            placeholder="Search apps"
                            aria-label="Search apps"
                            autoFocus
                            className="w-full border-0 bg-transparent px-3 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none"
                        />
                        <button
                            type="button"
                            aria-label="Close search"
                            onClick={() => {
                                setShowSearch(false)
                                setSearchValue('')
                            }}
                            className="mr-3 text-xl leading-none text-slate-400"
                        >
                            ×
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        aria-label="Discover apps"
                        onClick={() => setShowSearch(true)}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium text-slate-300 transition hover:bg-white/[0.04] hover:text-white sm:h-auto sm:w-auto sm:rounded-lg sm:px-3 sm:py-2"
                    >
                        <Image
                            src="/search.png"
                            alt="Search"
                            width={16}
                            height={16}
                            className="h-4 w-4 shrink-0 object-contain"
                        />
                    </button>
                )}

                <div ref={helpRef} className="relative">
                    <button
                        type="button"
                        aria-label="Help"
                        aria-expanded={showHelp}
                        onClick={() => {
                            setShowHelp((open) => !open)
                            setShowSearch(false)
                            setProfileMenuOpen(false)
                        }}
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/[0.04] hover:text-white sm:h-auto sm:w-auto sm:rounded-lg sm:px-3.5 sm:py-2.5 ${showHelp ? 'bg-white/[0.06] text-white' : ''}`}
                    >
                        <Image
                            src="/helpp.png"
                            alt="Help"
                            width={20}
                            height={20}
                            className="h-[18px] w-[18px] object-contain"
                        />
                    </button>

                    {showHelp && (
                        <section
                            aria-label="Help"
                            className="fixed inset-x-2 top-[4.25rem] z-50 flex max-h-[calc(100dvh-4.75rem)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d131d]/95 shadow-2xl shadow-black/35 backdrop-blur-xl sm:left-1/2 sm:right-auto sm:top-20 sm:w-[min(32rem,calc(100vw-2rem))] sm:-translate-x-1/2 md:absolute md:left-auto md:right-0 md:top-[calc(100%+0.65rem)] md:w-[24rem] md:max-w-[calc(100vw-2rem)] md:max-h-[min(72dvh,42rem)] md:translate-x-0 xl:w-[27rem]"
                        >
                            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-3.5 py-3.5 sm:px-4 sm:py-4">
                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Help
                                    </p>
                                    <p className="mt-1 text-xs leading-5 text-slate-500">
                                        Quick links for using Luma Store.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowHelp(false)}
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg text-slate-400 transition hover:bg-white/[0.05] hover:text-white sm:h-8 sm:w-8"
                                    aria-label="Close help"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3.5 py-4 sm:space-y-5 sm:px-4">
                                <section>
                                    <div className="mb-2">
                                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300">
                                            For users
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Installing, finding and using apps.
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                How do I install an app?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Open an app page and choose the
                                                Android download. Android apps
                                                are provided as APK files. Only
                                                files published by that app's
                                                developer are shown.
                                            </p>
                                        </details>

                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                How do I search for an app?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Use the search icon in the top
                                                bar. You can search by app name,
                                                package name, developer,
                                                category, or description.
                                            </p>
                                        </details>

                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                Can Luma Store track apps
                                                directly from GitHub, GitLab,
                                                Codeberg, other forges, or a
                                                URL?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Luma Store supports
                                                repository-backed Android apps.
                                                Developers can provide a source
                                                repository and release or
                                                download URLs when submitting an
                                                app. This makes it possible to
                                                list FOSS apps that are
                                                distributed directly by their
                                                developers. Automatic tracking
                                                of arbitrary third-party forge
                                                repositories is being expanded
                                                separately; a repository or
                                                direct download URL must
                                                currently be added through the
                                                Luma Store developer submission
                                                flow.
                                            </p>
                                        </details>

                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                What do the download and rating
                                                values mean?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Ratings summarize user feedback
                                                for an app. Download values show
                                                how often releases have been
                                                downloaded through Luma Store
                                                and may be shortened to values
                                                such as 1K+ or 1M+.
                                            </p>
                                        </details>
                                    </div>
                                </section>

                                <section className="border-t border-white/10 pt-4">
                                    <div className="mb-2">
                                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300">
                                            Accounts & privacy
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            What requires a login and what does
                                            not.
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                Do I need an account to use Luma
                                                Store?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                No. Browsing apps, reading app
                                                details and downloading public
                                                releases do not require an
                                                account. A login is only
                                                required for Developer Dashboard
                                                features such as submitting and
                                                managing apps.
                                            </p>
                                        </details>

                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                Why does developer sign-in use
                                                GitHub, GitLab, or Codeberg?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Luma Store supports a direct
                                                email/password account through
                                                Supabase Auth, so a GitHub,
                                                GitLab, or Codeberg account is
                                                not required. External providers
                                                remain optional for workflows
                                                where you prefer them. Browsing
                                                and downloading public apps
                                                still require no account.
                                            </p>
                                        </details>

                                        <Link
                                            href="/privacy"
                                            onClick={() => setShowHelp(false)}
                                            className="flex min-h-10 items-center justify-between rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-3 py-2.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/15 hover:text-white"
                                        >
                                            Read the full privacy policy
                                            <span aria-hidden="true">→</span>
                                        </Link>
                                    </div>
                                </section>

                                <section className="border-t border-white/10 pt-4">
                                    <div className="mb-2">
                                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300">
                                            For developers
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Submissions, updates and developer
                                            settings.
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                How do I submit my app?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Sign in with GitHub, GitLab, or
                                                Codeberg, open the Developer
                                                Dashboard, and complete the
                                                submission form. Android
                                                metadata is read from Fastlane.
                                                For Codeberg repositories, sign
                                                in with Codeberg and grant
                                                repository access so Luma Store
                                                can verify that you own the
                                                public repository or have Write
                                                access to it.
                                            </p>
                                        </details>

                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                Can I upload release files
                                                instead of using links?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Yes. In the submission form,
                                                choose between using download
                                                links or uploading release files
                                                directly. APK files are
                                                supported.
                                            </p>
                                        </details>

                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                How do app updates work?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Open your existing app in the
                                                Developer Dashboard and submit
                                                an update. The update goes
                                                through the normal review flow
                                                before replacing the published
                                                version.
                                            </p>
                                        </details>

                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                How do donations work?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Developers can configure
                                                donation links and crypto wallet
                                                addresses once in Developer
                                                Funding. These support options
                                                are then shown on their
                                                published apps.
                                            </p>
                                        </details>

                                        <details className="group rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <summary className="cursor-pointer list-none break-words text-[13px] font-medium leading-5 text-white sm:text-sm">
                                                What metadata is required?
                                            </summary>
                                            <p className="mt-2 break-words text-[11px] leading-5 text-slate-400 sm:text-xs">
                                                Android submissions use Fastlane
                                                metadata, including title,
                                                descriptions, changelog and
                                                screenshots.
                                            </p>
                                        </details>
                                    </div>
                                </section>
                            </div>
                        </section>
                    )}
                </div>

                {loading ? (
                    <span className="hidden text-sm text-slate-500 sm:inline">
                        Checking login...
                    </span>
                ) : user ? (
                    <div ref={profileMenuRef} className="relative">
                        <button
                            type="button"
                            aria-label="Open profile menu"
                            aria-haspopup="menu"
                            aria-expanded={profileMenuOpen}
                            onClick={() => setProfileMenuOpen((open) => !open)}
                            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.04] text-slate-200 transition hover:border-white/20 hover:bg-white/[0.08]"
                        >
                            {avatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={avatarUrl}
                                    alt=""
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <span className="flex h-full w-full items-center justify-center bg-indigo-500/15 text-xs font-semibold text-indigo-100">
                                    {initials || 'U'}
                                </span>
                            )}
                        </button>

                        {profileMenuOpen && (
                            <div
                                role="menu"
                                className="absolute right-0 top-[calc(100%+0.55rem)] z-50 w-64 overflow-hidden border border-white/10 bg-[#0d131d] p-1.5 shadow-2xl shadow-black/30"
                            >
                                <div className="border-b border-white/10 px-3 py-3">
                                    <p className="truncate text-sm font-semibold text-white">
                                        {name}
                                    </p>
                                    {user.email && user.email !== name && (
                                        <p className="mt-0.5 truncate text-xs text-slate-500">
                                            {user.email}
                                        </p>
                                    )}
                                </div>

                                <div className="py-1.5">
                                    <Link
                                        href="/dashboard"
                                        role="menuitem"
                                        onClick={() =>
                                            setProfileMenuOpen(false)
                                        }
                                        className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
                                    >
                                        <svg
                                            viewBox="0 0 24 24"
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                        >
                                            <rect
                                                x="4"
                                                y="4"
                                                width="6"
                                                height="6"
                                                rx="1.5"
                                            />
                                            <rect
                                                x="14"
                                                y="4"
                                                width="6"
                                                height="6"
                                                rx="1.5"
                                            />
                                            <rect
                                                x="4"
                                                y="14"
                                                width="6"
                                                height="6"
                                                rx="1.5"
                                            />
                                            <rect
                                                x="14"
                                                y="14"
                                                width="6"
                                                height="6"
                                                rx="1.5"
                                            />
                                        </svg>
                                        Dashboard
                                    </Link>

                                    <button
                                        type="button"
                                        role="menuitem"
                                        onClick={handleLogout}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
                                    >
                                        <svg
                                            viewBox="0 0 24 24"
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                d="M10 7V5.75A1.75 1.75 0 0 1 11.75 4h6.5A1.75 1.75 0 0 1 20 5.75v12.5A1.75 1.75 0 0 1 18.25 20h-6.5A1.75 1.75 0 0 1 10 18.25V17"
                                            />
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                d="M14 12H4m0 0 3.5-3.5M4 12l3.5 3.5"
                                            />
                                        </svg>
                                        Logout
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <Link
                        href="/login"
                        aria-label="Sign in"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                            className="h-5 w-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                        >
                            <circle cx="12" cy="8.5" r="3.25" />
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5.5 19c.8-3.2 3.2-5 6.5-5s5.7 1.8 6.5 5"
                            />
                        </svg>
                    </Link>
                )}
            </div>
        </nav>
    )
}
