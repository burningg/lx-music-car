// Offline tests for 小芸音乐 (wy) playlist detail: src/utils/musicSdk/wy/songList.js getListDetail.
// fetch is mocked.
import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createDecipheriv } from 'node:crypto'

const { default: songList } = await import('../src/utils/musicSdk/wy/songList.js')

const song = id => ({ id, name: `song ${id}`, ar: [{ id: 1, name: '周杰伦' }], al: { id: 9, name: 'Jay', picUrl: 'http://p1/x.jpg' }, dt: 269000, h: { size: 10 * 1024 * 1024 }, l: { size: 4 * 1024 * 1024 } })
const privilege = id => ({ id, maxbr: 320000, maxBrLevel: 'exhigh' })
const playlistBody = ({ trackIds, tracks }) => ({
  code: 200,
  playlist: {
    name: '周杰伦-Jay 『网易云精选』',
    coverImgUrl: 'http://p1/cover.jpg',
    description: 'desc',
    playCount: 35479000,
    creator: { nickname: 'someone' },
    trackIds: trackIds.map(id => ({ id })),
    tracks: tracks.map(song),
  },
  privileges: tracks.map(privilege),
})

const realFetch = globalThis.fetch
let calls
// Each handler gets (url, options) and returns [status, body].
const mockFetch = handler => {
  calls = []
  globalThis.fetch = async(url, options) => {
    calls.push({ url, options })
    const [status, body] = handler(url, options, calls.length)
    return new Response(typeof body == 'string' ? body : JSON.stringify(body), { status })
  }
}

const decodeEapiForm = body => {
  const params = new URLSearchParams(body).get('params')
  const decipher = createDecipheriv('aes-128-ecb', 'e82ckenh8dichen8', null)
  const plain = Buffer.concat([decipher.update(Buffer.from(params, 'hex')), decipher.final()]).toString('utf8')
  const [url, text] = plain.split('-36cd479b6b5-')
  return { url, data: JSON.parse(text) }
}

describe('wy songList.getListDetail', () => {
  beforeEach(() => { songList.cookie = 'MUSIC_U=' })
  afterEach(() => { globalThis.fetch = realFetch })

  it('requests /api/v3/playlist/detail through eapi, not the dead linux/forward endpoint', async() => {
    mockFetch(() => [200, playlistBody({ trackIds: [1, 2], tracks: [1, 2] })])
    await songList.getListDetail('6792103822', 1)

    assert.equal(calls.length, 1)
    assert.equal(calls[0].url, 'http://interface.music.163.com/eapi/batch')
    assert.equal(calls[0].options.headers.cookie, 'MUSIC_U=')
    const sent = decodeEapiForm(calls[0].options.body)
    assert.equal(sent.url, '/api/v3/playlist/detail')
    assert.deepEqual(sent.data, { id: '6792103822', n: 100000, s: 8 })
  })

  it('maps the playlist and its songs when all tracks are included', async() => {
    mockFetch(() => [200, playlistBody({ trackIds: [1, 2], tracks: [1, 2] })])
    const result = await songList.getListDetail('6792103822', 1)

    assert.equal(result.source, 'wy')
    assert.equal(result.total, 2)
    assert.deepEqual(result.info, {
      play_count: '3547.9万',
      name: '周杰伦-Jay 『网易云精选』',
      img: 'http://p1/cover.jpg',
      desc: 'desc',
      author: 'someone',
    })
    assert.deepEqual(result.list.map(m => [m.songmid, m.name, m.singer, m.interval]), [
      [1, 'song 1', '周杰伦', '04:29'],
      [2, 'song 2', '周杰伦', '04:29'],
    ])
    assert.deepEqual(result.list[0].types.map(t => t.type), ['128k', '320k'])
  })

  it('fetches the remaining songs from song/detail when the playlist only includes some tracks', async() => {
    // Like the real API: 143 trackIds but only the first 10 tracks inline.
    const ids = Array.from({ length: 143 }, (_, i) => i + 1)
    mockFetch(url => url.includes('/weapi/v3/song/detail')
      ? [200, { code: 200, songs: ids.map(song), privileges: ids.map(privilege) }]
      : [200, playlistBody({ trackIds: ids, tracks: ids.slice(0, 10) })])
    const result = await songList.getListDetail('6792103822', 1)

    assert.deepEqual(calls.map(c => c.url), ['http://interface.music.163.com/eapi/batch', 'https://music.163.com/weapi/v3/song/detail'])
    assert.equal(result.total, 143)
    assert.equal(result.list.length, 143)
  })

  it('accepts a playlist share link and a link with a MUSIC_U token', async() => {
    mockFetch(() => [200, playlistBody({ trackIds: [1], tracks: [1] })])
    await songList.getListDetail('https://music.163.com/#/playlist?id=6792103822###abc', 1)
    assert.equal(decodeEapiForm(calls[0].options.body).data.id, '6792103822')
    assert.equal(calls[0].options.headers.cookie, 'MUSIC_U=abc')
  })

  it('retries on a 502 and succeeds on the next attempt', async() => {
    mockFetch((url, options, n) => n == 1 ? [502, '<html>502 Bad Gateway</html>'] : [200, playlistBody({ trackIds: [1], tracks: [1] })])
    const result = await songList.getListDetail('6792103822', 1)
    assert.equal(calls.length, 2)
    assert.equal(result.list.length, 1)
  })

  it('rejects with "try max num" after 3 failed attempts', async() => {
    mockFetch(() => [502, '<html>502 Bad Gateway</html>'])
    await assert.rejects(songList.getListDetail('6792103822', 1), { message: 'try max num' })
    assert.equal(calls.length, 3)
  })
})
