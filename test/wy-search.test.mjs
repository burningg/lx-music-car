// Offline tests for 小芸音乐 (wy) song search: src/utils/musicSdk/wy/musicSearch.js.
// fetch is mocked; the response fixture was captured from the real API.
import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createDecipheriv, createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const { default: musicSearch } = await import('../src/utils/musicSdk/wy/musicSearch.js')

const fixture = JSON.parse(readFileSync(new URL('./fixtures/wy-search-song-list-page.json', import.meta.url), 'utf8'))
const clone = value => JSON.parse(JSON.stringify(value))

const realFetch = globalThis.fetch
let calls
const mockFetch = (...bodies) => {
  calls = []
  globalThis.fetch = async(url, options) => {
    calls.push({ url, options })
    const body = bodies[Math.min(calls.length, bodies.length) - 1]
    return new Response(JSON.stringify(body), { status: 200 })
  }
}

// Undo the eapi encryption to read what the app actually sent.
const decodeEapiForm = body => {
  const params = new URLSearchParams(body).get('params')
  const decipher = createDecipheriv('aes-128-ecb', 'e82ckenh8dichen8', null)
  const plain = Buffer.concat([decipher.update(Buffer.from(params, 'hex')), decipher.final()]).toString('utf8')
  const [url, text, digest] = plain.split('-36cd479b6b5-')
  return { url, data: JSON.parse(text), digest, text }
}

describe('wy musicSearch.search', () => {
  beforeEach(() => { musicSearch.total = 0; musicSearch.page = 0; musicSearch.allPage = 1 })
  afterEach(() => { globalThis.fetch = realFetch })

  it('sends a correctly signed eapi request for page 1', async() => {
    mockFetch(fixture)
    await musicSearch.search('晴天', 1)

    assert.equal(calls.length, 1)
    const { url, options } = calls[0]
    assert.equal(url, 'http://interface.music.163.com/eapi/batch')
    assert.equal(options.method, 'post')
    assert.equal(options.headers['Content-Type'], 'application/x-www-form-urlencoded')

    const sent = decodeEapiForm(options.body)
    assert.equal(sent.url, '/api/search/song/list/page')
    assert.equal(sent.digest, createHash('md5').update(`nobody${sent.url}use${sent.text}md5forencrypt`).digest('hex'))
    assert.deepEqual(sent.data, {
      keyword: '晴天', needCorrect: '1', channel: 'typing', offset: 0, scene: 'normal', total: true, limit: 30,
    })
  })

  it('uses offset = limit * (page - 1) and total=false for later pages', async() => {
    mockFetch(fixture)
    await musicSearch.search('晴天', 3)
    const sent = decodeEapiForm(calls[0].options.body)
    assert.equal(sent.data.offset, 60)
    assert.equal(sent.data.total, false)
  })

  it('maps the API response to app music info', async() => {
    mockFetch(fixture)
    const result = await musicSearch.search('晴天', 1)

    assert.equal(result.source, 'wy')
    assert.equal(result.total, 336)
    assert.equal(result.allPage, 12)
    assert.equal(result.limit, 30)
    assert.equal(result.list.length, 3)

    assert.deepEqual(result.list[0], {
      singer: 'RyaVocal',
      name: '晴天 (原唱 周杰伦)',
      albumName: '晴天',
      albumId: 260499608,
      source: 'wy',
      interval: '04:30',
      songmid: 2668397359,
      img: 'http://p2.music.126.net/-NVLOT5vt9I91LRiZV1TCQ==/109951170413587092.jpg',
      lrc: null,
      types: [
        { type: '128k', size: '4.13 MiB' },
        { type: '320k', size: '10.33 MiB' },
        { type: 'flac', size: '20.87 MiB' },
        { type: 'flac24bit', size: '45.00 MiB' },
      ],
      _types: {
        flac24bit: { size: '45.00 MiB' },
        flac: { size: '20.87 MiB' },
        '320k': { size: '10.33 MiB' },
        '128k': { size: '4.13 MiB' },
      },
      typeUrl: {},
    })
  })

  it('derives qualities from privilege.maxbr / maxBrLevel', async() => {
    mockFetch(fixture)
    const { list } = await musicSearch.search('晴天', 1)
    const typesOf = item => item.types.map(t => t.type)
    assert.deepEqual(typesOf(list[0]), ['128k', '320k', 'flac', 'flac24bit']) // hires
    assert.deepEqual(typesOf(list[1]), ['128k', '320k', 'flac']) // lossless, 999000
    assert.deepEqual(typesOf(list[2]), ['128k', '320k']) // exhigh, 320000

    const low = clone(fixture)
    low.data.resources = [low.data.resources[2]]
    low.data.resources[0].baseInfo.simpleSongData.privilege = { maxbr: 128000, maxBrLevel: 'standard' }
    mockFetch(low)
    const { list: lowList } = await musicSearch.search('x', 1)
    assert.deepEqual(typesOf(lowList[0]), ['128k'])
  })

  it('joins multiple singers with 、', async() => {
    const body = clone(fixture)
    body.data.resources[0].baseInfo.simpleSongData.ar = [{ id: 1, name: '周杰伦' }, { id: 2, name: '费玉清' }]
    mockFetch(body)
    const { list } = await musicSearch.search('x', 1)
    assert.equal(list[0].singer, '周杰伦、费玉清')
  })

  it('returns an empty list when there are no results', async() => {
    mockFetch({ code: 200, data: { totalCount: 0, resources: [] } })
    const result = await musicSearch.search('no-such-song', 1)
    assert.deepEqual(result.list, [])
    assert.equal(result.total, 0)
  })

  it('retries when the API answers with a non-200 code', async() => {
    mockFetch({ code: 405, message: '操作频繁' }, fixture)
    const result = await musicSearch.search('晴天', 1)
    assert.equal(calls.length, 2)
    assert.equal(result.list.length, 3)
  })

  it('rejects with "try max num" after 3 failed attempts', async() => {
    mockFetch({ code: 405, message: '操作频繁' })
    await assert.rejects(musicSearch.search('晴天', 1), { message: 'try max num' })
    assert.equal(calls.length, 3)
  })
})
