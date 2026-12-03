const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
    validateGameInput,
    validateGameUrl,
    GAME_IFRAME_SANDBOX,
} = require('../../../../lib/luma/games.ts')
const valid = {
    title: ' Game ',
    description: 'Description',
    instructions: 'Use arrows',
    category: 'arcade',
    play_url: 'https://games.example.dev/play',
    status: 'published',
}

test('valid full input trims text and normalizes optional URLs', () => {
    const result = validateGameInput(valid, 'https://store.example.dev')
    assert.equal(result.success, true)
    assert.equal(result.data.title, 'Game')
    assert.equal(result.data.cover_url, null)
    assert.equal(result.data.status, 'published')
})
test('rejects local, IP, reserved, credentialed and same-origin URLs', () => {
    for (const url of [
        'http://games.dev',
        'https://localhost',
        'https://127.0.0.1',
        'https://2130706433',
        'https://0x7f000001',
        'https://[::1]',
        'https://192.168.0.1',
        'https://foo.local',
        'https://a.home.arpa',
        'https://example.com',
        'https://127.0.0.1.nip.io',
        'https://user:pass@games.dev',
        'https://games.dev:8443',
        'https://games.dev\\@evil.dev',
        'https://store.example.dev/play',
    ]) {
        assert.equal(
            validateGameUrl(url, 'https://store.example.dev'),
            null,
            url
        )
    }
})
test('rejects read-only fields, malformed IDs, missing fields and invalid enums', () => {
    for (const extra of [
        { developer_id: 'other' },
        { created_at: 'now' },
        { id: 'bad' },
        { status: 'approved' },
        { category: 'shooter' },
        { title: ' ' },
        { instructions: '' },
        { cover_url: 'http://games.dev' },
        { title: 'a'.repeat(121) },
    ]) {
        assert.equal(validateGameInput({ ...valid, ...extra }).success, false)
    }
    for (const input of [null, [], 'game', {}])
        assert.equal(validateGameInput(input).success, false)
})
test('accepts draft updates and keeps sandbox opaque-origin', () => {
    assert.equal(
        validateGameInput({
            ...valid,
            id: '12345678-1234-1234-1234-123456789abc',
            status: 'draft',
        }).success,
        true
    )
    assert.equal(GAME_IFRAME_SANDBOX.includes('allow-same-origin'), false)
})

test('mobile and desktop need a download link to publish, not to save a draft', () => {
    for (const platform of ['mobile', 'desktop']) {
        const input = { ...valid, platform, play_url: null }
        const draft = validateGameInput({ ...input, status: 'draft' })
        assert.equal(draft.success, true)
        assert.equal(draft.data.download_url, null)

        const missing = validateGameInput(input)
        assert.equal(missing.success, false)
        assert.ok(missing.errors.download_url)

        const download_url = 'https://downloads.games.dev/releases'
        const published = validateGameInput({ ...input, download_url })
        assert.equal(published.success, true)
        assert.equal(published.data.platform, platform)
        assert.equal(published.data.play_url, null)
        assert.equal(published.data.download_url, download_url)
        assert.equal(
            validateGameInput({
                ...input,
                download_url: 'http://downloads.games.dev',
            }).success,
            false
        )
        assert.equal(
            validateGameInput({ ...valid, platform, download_url }).success,
            false
        )
    }
})

test('browser is the legacy default and cannot use a download link', () => {
    assert.equal(validateGameInput(valid).data.platform, 'browser')
    assert.equal(validateGameInput({ ...valid, play_url: null }).success, false)
    assert.equal(
        validateGameInput({
            ...valid,
            download_url: 'https://downloads.games.dev',
        }).success,
        false
    )
    assert.equal(
        validateGameInput({ ...valid, platform: 'console' }).success,
        false
    )
})
