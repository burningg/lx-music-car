// Live tests for 小芸音乐 (wy) playlist detail against the real NetEase API.
// Needs network access. Run with: npm run test:live
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { default: songList } = await import('../../src/utils/musicSdk/wy/songList.js')

describe('wy songList.getListDetail (live API)', { timeout: 60_000 }, () => {
  // 周杰伦-Jay 『网易云精选』, the playlist that showed "加载失败" in the app.
  it('loads every song of playlist 6792103822', async() => {
    const result = await songList.getListDetail('6792103822', 1)
    assert.equal(result.source, 'wy')
    assert.ok(result.info.name.includes('周杰伦'))
    assert.ok(result.total > 100, `total ${result.total}`)
    assert.equal(result.list.length, result.total)
    for (const item of result.list) {
      assert.equal(item.source, 'wy')
      assert.ok(item.songmid)
      assert.ok(item.name)
      assert.ok(item.types.length > 0, `types of ${item.name}`)
    }
  })

  it('loads a playlist found through playlist search', async() => {
    const { list } = await songList.search('周杰伦', 1, 5)
    assert.ok(list.length > 0)
    const result = await songList.getListDetail(list[0].id, 1)
    assert.ok(result.list.length > 0)
  })
})
