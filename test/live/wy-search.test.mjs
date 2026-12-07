// Live tests for 小芸音乐 (wy) song search against the real NetEase API.
// Needs network access. Run with: npm run test:live
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { default: musicSearch } = await import('../../src/utils/musicSdk/wy/musicSearch.js')

const assertMusicInfo = item => {
  assert.equal(item.source, 'wy')
  assert.ok(item.songmid, 'songmid')
  assert.equal(typeof item.name, 'string')
  assert.ok(item.name.length > 0, 'name')
  assert.equal(typeof item.singer, 'string')
  assert.equal(typeof item.albumName, 'string')
  assert.match(item.interval, /^\d{2}:\d{2}$|^--\/--$/)
  assert.ok(Array.isArray(item.types) && item.types.length > 0, `types of ${item.name}`)
}

describe('wy musicSearch.search (live API)', { timeout: 60_000 }, () => {
  for (const keyword of ['周杰伦', '晴天', '陈奕迅 十年', 'hello']) {
    it(`returns parsed songs for "${keyword}"`, async() => {
      const result = await musicSearch.search(keyword, 1)
      assert.equal(result.source, 'wy')
      assert.ok(result.total > 0, 'total')
      assert.ok(result.list.length > 0, 'list is empty')
      result.list.forEach(assertMusicInfo)
    })
  }

  it('returns page 2 with songs not on page 1', async() => {
    const page1 = await musicSearch.search('周杰伦', 1)
    const page2 = await musicSearch.search('周杰伦', 2)
    assert.ok(page2.list.length > 0)
    const ids = new Set(page1.list.map(m => m.songmid))
    assert.ok(page2.list.some(m => !ids.has(m.songmid)))
  })

  // Known issue: the app asks for 30 per page and sets offset = 30 * (page - 1),
  // but the API returns at most 20, so each page skips 10 songs.
  it('returns as many songs per page as requested', { todo: 'API caps page size at 20; paging skips songs' }, async() => {
    const result = await musicSearch.search('周杰伦', 1)
    assert.equal(result.list.length, result.limit)
  })
})
