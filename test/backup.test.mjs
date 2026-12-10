// App backup: parsing (src/core/backup/format.ts) and the restore transaction
// (src/core/backup/storage.ts) against an in-memory device.
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { env, resetMemoryEnv } from './support/stubs/memoryEnv.mjs'

const format = await import('../src/core/backup/format.ts')
const { storageDataPrefix: keys } = await import('../src/config/constant.ts')
const { default: defaults } = await import('../src/config/defaultSetting.ts')
const storage = await import('../src/plugins/storage.ts')
const storageUrl = new URL('../src/core/backup/storage.ts', import.meta.url).href
let boot = 0
// Each import is a fresh module instance, like a new app launch.
const newBoot = async() => import(`${storageUrl}?boot=${++boot}`)

const json = value => JSON.parse(JSON.stringify(value))
const music = {
  id: 'kw_123',
  name: '测试歌曲',
  singer: '歌手',
  source: 'kw',
  interval: '03:20',
  meta: { songId: '123', albumName: '专辑', qualitys: [{ type: '128k', size: null }], _qualitys: { '128k': { size: null } } },
}
const apiInfo = { id: 'user_api_test', name: '我的音源', description: '音源说明', author: 'author', homepage: '', version: '1.0', allowShowUpdateAlert: true }
const theme = {
  id: 'custom_test',
  name: '自定义主题',
  isDark: true,
  isCustom: true,
  config: {
    themeColors: { 'c-primary': '#123456', 'c-850': '#ffffff', 'c-450': '#cccccc' },
    extInfo: { 'c-app-background': '#000000', 'c-main-background': '#000000', 'bg-image': '', 'bg-image-position': 'center', 'bg-image-size': 'cover', 'c-badge-primary': '#fff', 'c-badge-secondary': '#ccc', 'c-badge-tertiary': '#aaa' },
  },
}
const backup = () => json({
  type: format.APP_BACKUP_TYPE,
  version: 1,
  appVersion: '1.0.0',
  createdAt: '2026-11-14T08:00:00.001Z',
  data: {
    setting: { ...defaults, 'common.apiSource': apiInfo.id, 'player.volume': 0.57, 'sync.enable': true, 'common.isAgreePact': true },
    fontSize: 1.2,
    themes: [theme],
    userApis: [{ info: apiInfo, script: '// 音源脚本\nconsole.log("source");' }],
    lists: { defaultList: [music], loveList: [music], userList: [{ id: 'list_road', name: '路上听', locationUpdateTime: null, list: [music] }] },
    dislikeRules: '不喜欢的歌@不喜欢的歌手',
  },
})

describe('parseAppBackup', () => {
  it('round-trips a valid backup without skipping anything', () => {
    const data = backup()
    const { backup: parsed, skipped } = format.parseAppBackup(data)
    assert.equal(skipped, 0)
    assert.deepEqual(json(parsed), data)
  })

  it('fills missing settings with defaults and never imports unknown keys', () => {
    const data = backup()
    delete data.data.setting['player.isEnableAudioOffload']
    data.data.setting[keys.syncAuthKey] = { secret: 'injection' }
    const { backup: parsed } = format.parseAppBackup(data)
    assert.equal(parsed.data.setting['player.isEnableAudioOffload'], defaults['player.isEnableAudioOffload'])
    assert.equal(Object.hasOwn(parsed.data.setting, keys.syncAuthKey), false)
  })

  for (const [name, mutate] of [
    ['another product', b => { b.type = 'allData_v2' }],
    ['a newer backup version', b => { b.version = 2 }],
    ['a non-numeric version', b => { b.version = '1' }],
    ['missing data', b => { delete b.data }],
  ]) {
    it(`rejects ${name}`, () => {
      const data = backup()
      mutate(data)
      assert.throws(() => format.parseAppBackup(data), format.BackupFormatError)
    })
  }

  for (const [name, mutate, check] of [
    ['a wrong setting type', b => { b.data.setting['player.volume'] = 'loud' }, p => p.data.setting['player.volume'] == defaults['player.volume']],
    ['an out-of-range setting', b => { b.data.setting['player.playbackRate'] = 0 }, p => p.data.setting['player.playbackRate'] == defaults['player.playbackRate']],
    ['an unknown enum value', b => { b.data.setting['player.playQuality'] = '999k' }, p => p.data.setting['player.playQuality'] == defaults['player.playQuality']],
    ['a bad cache size', b => { b.data.setting['player.cacheSize'] = 'Infinity' }, p => p.data.setting['player.cacheSize'] == defaults['player.cacheSize']],
    ['a bad font size', b => { b.data.fontSize = 0 }, p => p.data.fontSize == 1],
    ['a broken song', b => { b.data.lists.defaultList.push({ id: 'x', name: 'x', meta: null }) }, p => p.data.lists.defaultList.length == 1],
    ['a song from an unknown source', b => { b.data.lists.loveList.push({ ...music, id: 'zz_1', source: 'zz' }) }, p => p.data.lists.loveList.length == 1],
    ['a duplicate song', b => { b.data.lists.loveList.push(music) }, p => p.data.lists.loveList.length == 1],
    ['a broken theme', b => { b.data.themes.push({ ...theme, id: 'broken', config: { themeColors: {}, extInfo: null } }) }, p => p.data.themes.length == 1],
    ['a source without a script', b => { b.data.userApis.push({ info: { ...apiInfo, id: 'user_api_2' }, script: ' ' }) }, p => p.data.userApis.length == 1],
    ['a reserved list id', b => { b.data.lists.userList.push({ id: 'default', name: 'x', list: [] }) }, p => p.data.lists.userList.length == 1],
    ['a duplicate list id', b => { b.data.lists.userList.push(b.data.lists.userList[0]) }, p => p.data.lists.userList.length == 1],
  ]) {
    it(`skips ${name} and keeps the rest`, () => {
      const data = backup()
      mutate(data)
      const { backup: parsed, skipped } = format.parseAppBackup(data)
      assert.equal(skipped, 1)
      assert.ok(check(parsed))
      assert.equal(parsed.data.lists.userList[0].list.length, 1, 'unrelated lists are kept')
    })
  }

  it('falls back to the default source when the selected custom source is not in the backup', () => {
    const data = backup()
    data.data.userApis = []
    const { backup: parsed, skipped } = format.parseAppBackup(data)
    assert.equal(skipped, 1)
    assert.equal(parsed.data.setting['common.apiSource'], defaults['common.apiSource'])
  })

  it('normalizes optional song fields that old or synced lists may lack', () => {
    const data = backup()
    const legacy = { ...music, id: 'kw_2', singer: undefined, interval: 200, meta: { songId: '2' } }
    data.data.lists.defaultList.push(legacy)
    const { backup: parsed, skipped } = format.parseAppBackup(json(data))
    assert.equal(skipped, 0)
    const song = parsed.data.lists.defaultList[1]
    assert.equal(song.singer, '')
    assert.equal(song.interval, null)
    assert.equal(song.meta.albumName, '')
    assert.deepEqual(song.meta.qualitys, [])
    assert.deepEqual(song.meta._qualitys, {})
  })
})

describe('app restore transaction', () => {
  const pendingPath = '/data/user/0/cn.toside.music.car/files/app-restore.pending.json'
  const rollbackPath = '/data/user/0/cn.toside.music.car/files/app-restore.rollback.json'
  const snapshot = () => [...env.raw.entries()].sort(([a], [b]) => a.localeCompare(b))
  const seed = async() => {
    await storage.saveDataMultiple([
      [keys.setting, { ...defaults, 'player.volume': 0.2, 'common.isAgreePact': false }],
      [keys.fontSize, 0.8],
      [keys.userList, [{ id: 'old_list', name: 'old', locationUpdateTime: null }]],
      [keys.list + 'old_list', [music]],
      [keys.userApi, [{ ...apiInfo, id: 'user_api_old' }]],
      [keys.userApi + 'user_api_old', 'x'],
      [keys.syncAuthKey, { secret: 'not part of a backup' }],
    ])
  }
  const stage = async(restore, data = backup()) => restore.stageAppRestore(format.parseAppBackup(data).backup)

  beforeEach(resetMemoryEnv)

  it('only stages on import; the next launch replaces the library and keeps unrelated data', async() => {
    await seed()
    const before = snapshot()
    await stage(await newBoot())
    assert.deepEqual(snapshot(), before)
    assert.ok(env.files.has(pendingPath))

    const restore = await newBoot()
    await restore.applyPendingAppRestore()
    const setting = await storage.getData(keys.setting)
    assert.equal(setting['player.volume'], 0.57)
    assert.equal(setting['common.isAgreePact'], false, 'the agreement is never imported')
    assert.equal(setting['sync.enable'], false, 'never reconnect to an old sync server automatically')
    assert.equal(await storage.getData(keys.list + 'old_list'), null)
    assert.equal(await storage.getData(keys.userApi + 'user_api_old'), null)
    assert.deepEqual(json(await storage.getData(keys.syncAuthKey)), { secret: 'not part of a backup' })
    assert.equal(env.files.size, 0)
    assert.equal(restore.takeAppRestoreResult(), 'restored')
  })

  it('rolls back the whole previous snapshot when a storage write fails', async() => {
    await seed()
    const before = snapshot()
    await stage(await newBoot())
    env.fail.storageWrites = 1
    const restore = await newBoot()
    await restore.applyPendingAppRestore()
    assert.deepEqual(snapshot(), before)
    assert.equal(env.files.size, 0)
    assert.equal(restore.takeAppRestoreResult(), 'rolledBack')
  })

  it('keeps the recovery journal when rollback fails and recovers on the next launch', async() => {
    await seed()
    const before = snapshot()
    await stage(await newBoot())
    env.fail.storageWrites = 2
    await assert.rejects((await newBoot()).applyPendingAppRestore(), /Disk full/)
    assert.ok(env.files.has(rollbackPath))

    const nextBoot = await newBoot()
    await nextBoot.applyPendingAppRestore()
    assert.deepEqual(snapshot(), before)
    assert.equal(env.files.size, 0)
    assert.equal(nextBoot.takeAppRestoreResult(), 'rolledBack')
  })

  it('reports a silent rename failure instead of claiming the restore was staged', async() => {
    await seed()
    env.fail.move = true
    await assert.rejects(stage(await newBoot()), /commit/)
    assert.equal(env.files.size, 0)
  })

  it('refuses a second staged restore instead of replacing the first', async() => {
    const restore = await newBoot()
    await stage(restore)
    const pending = env.files.get(pendingPath)
    await assert.rejects(stage(restore), /already pending/)
    assert.equal(env.files.get(pendingPath), pending)
  })
})
