import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isGameId, validateGameInput } from '@/lib/luma/games'

export const dynamic = 'force-dynamic'
const columns =
    'id,developer_id,title,description,instructions,category,play_url,cover_url,source_url,status,created_at,updated_at'

export async function GET(request: Request) {
    const id = new URL(request.url).searchParams.get('id')
    if (id !== null && !isGameId(id))
        return NextResponse.json({ error: 'Invalid game id.' }, { status: 400 })
    try {
        // Admin bypasses RLS: keep this published filter even for authenticated callers.
        let query = createAdminClient()
            .from('browser_games')
            .select(columns)
            .eq('status', 'published')
        if (id) query = query.eq('id', id)
        const { data, error } = await query
            .order('created_at', { ascending: false })
            .order('id')
            .limit(100)
        if (error) throw error
        return NextResponse.json({ games: data })
    } catch {
        return NextResponse.json(
            { error: 'Unable to load games.' },
            { status: 500 }
        )
    }
}

export async function POST(request: Request) {
    const bearer = /^Bearer\s+(\S+)$/i.exec(
        request.headers.get('authorization') ?? ''
    )
    if (!bearer)
        return NextResponse.json(
            { error: 'Authentication is required.' },
            { status: 401 }
        )
    try {
        const supabase = createAdminClient()
        const { data: auth, error: authError } = await supabase.auth.getUser(
            bearer[1]
        )
        if (authError || !auth.user)
            return NextResponse.json(
                { error: 'Invalid or expired session.' },
                { status: 401 }
            )
        let body: unknown
        try {
            body = await request.json()
        } catch {
            return NextResponse.json(
                { error: 'Invalid JSON.' },
                { status: 400 }
            )
        }
        const result = validateGameInput(body, new URL(request.url).origin)
        if (!result.success)
            return NextResponse.json(
                { error: 'Invalid game input.', errors: result.errors },
                { status: 400 }
            )
        const { id, ...fields } = result.data
        // Never upsert: updates must match both id and verified owner, without changing ownership.
        const query = id
            ? supabase
                  .from('games')
                  .update(fields)
                  .eq('id', id)
                  .eq('developer_id', auth.user.id)
            : supabase
                  .from('games')
                  .insert({ ...fields, developer_id: auth.user.id })
        const { data, error } = await query
            .select(`${columns},platform,download_url`)
            .maybeSingle()
        if (error) throw error
        if (!data)
            return NextResponse.json(
                { error: 'Game not found.' },
                { status: 404 }
            )
        return NextResponse.json({ game: data }, { status: id ? 200 : 201 })
    } catch {
        return NextResponse.json(
            { error: 'Unable to save game.' },
            { status: 500 }
        )
    }
}
