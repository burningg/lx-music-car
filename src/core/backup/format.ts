import defaultSetting from '@/config/defaultSetting'
import { LIST_IDS } from '@/config/constant'

export const APP_BACKUP_TYPE = 'lx-music-car-backup'
export const APP_BACKUP_VERSION = 1

export interface AppBackup {
  type: typeof APP_BACKUP_TYPE
  version: typeof APP_BACKUP_VERSION
  appVersion: string
  createdAt: string
  data: {
    setting: LX.AppSetting
    fontSize: number
    themes: LX.Theme[]
    userApis: Array<{ info: LX.UserApi.UserApiInfo, script: string }>
    lists: {
      defaultList: LX.Music.MusicInfo[]
      loveList: LX.Music.MusicInfo[]
      userList: LX.List.UserListInfoFull[]
    }
    dislikeRules: string
  }
}

export interface ParsedAppBackup {
  backup: AppBackup
  /** 格式不正确、恢复时会被跳过或改用默认值的条目数 */
  skipped: number
}

/** 不是本应用的备份，或备份版本比当前应用新 */
export class BackupFormatError extends Error {}

const invalid = (): never => { throw new BackupFormatError('Invalid or unsupported LX Music Car backup') }
const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const isString = (value: unknown): value is string => typeof value === 'string'
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const onlineSources = ['kw', 'kg', 'tx', 'wy', 'mg']
const reservedListIds: string[] = [LIST_IDS.DEFAULT, LIST_IDS.LOVE, LIST_IDS.TEMP, LIST_IDS.DOWNLOAD]

// 枚举和数值范围：不合法时改用默认值，而不是拒绝整份备份
const settingOptions: Partial<Record<keyof LX.AppSetting, string[]>> = {
  'common.langId': ['zh_cn', 'zh_tw', 'en_us'],
  'common.sourceNameType': ['alias', 'real'],
  'common.shareType': ['system', 'clipboard'],
  'common.drawerLayoutPosition': ['left', 'right'],
  'player.togglePlayMethod': ['listLoop', 'random', 'list', 'singleLoop', 'none'],
  'player.playQuality': ['128k', '320k', 'flac', 'flac24bit', '192k', 'ape', 'wav'],
  'playDetail.style.align': ['left', 'center', 'right'],
  'desktopLyric.textPosition.x': ['left', 'center', 'right'],
  'desktopLyric.textPosition.y': ['top', 'center', 'bottom'],
  'list.addMusicLocationType': ['top', 'bottom'],
}
const settingRanges: Partial<Record<keyof LX.AppSetting, (value: number) => boolean>> = {
  'player.volume': v => v >= 0 && v <= 1,
  'player.playbackRate': v => v > 0 && v <= 10,
  'desktopLyric.width': v => v > 0 && v <= 100,
  'desktopLyric.maxLineNum': v => v >= 1,
  'desktopLyric.style.opacity': v => v >= 0 && v <= 100,
  'desktopLyric.style.fontSize': v => v > 0,
  'playDetail.horizontal.style.lrcFontSize': v => v > 0,
}
// 缓存大小单位为 MB
const MAX_CACHE_SIZE_MB = 100 * 1024

const isValidSettingValue = (key: keyof LX.AppSetting, value: unknown) => {
  if (typeof value !== typeof defaultSetting[key]) return false
  if (typeof value === 'number') return Number.isFinite(value) && (settingRanges[key]?.(value) ?? true)
  if (typeof value === 'string') {
    const options = settingOptions[key]
    if (options && !options.includes(value)) return false
    if (key == 'player.cacheSize' && value && (!/^\d+$/.test(value) || Number(value) > MAX_CACHE_SIZE_MB)) return false
  }
  return true
}

/**
 * 校验并整理备份内容。只有外层结构不对（不是本应用备份、版本更新）才整体拒绝；
 * 其中个别格式不对的设置、歌曲、歌单、主题和音源会被跳过并计入 skipped，其余照常恢复。
 * 只读取已知的设置项，不会把导入对象当成任意存储键写入。
 */
export const parseAppBackup = (value: unknown): ParsedAppBackup => {
  if (!isObject(value) || value.type !== APP_BACKUP_TYPE) return invalid()
  // 旧版本向后兼容；新版本的格式无法预知，不尝试解析
  if (!isNumber(value.version) || value.version < 1 || value.version > APP_BACKUP_VERSION) return invalid()
  const data = value.data
  if (!isObject(data)) return invalid()

  let skipped = 0
  const keep = (ok: boolean) => {
    if (!ok) skipped++
    return ok
  }
  /** 字段合法时取原值，否则计入 skipped 并使用默认值 */
  const pick = <T>(valid: boolean, value: unknown, defaultValue: T): T => keep(valid) ? value as T : defaultValue

  // 设置：缺失项用默认值，以便升级后旧备份仍可用
  const rawSetting = pick<Record<string, unknown>>(isObject(data.setting), data.setting, {})
  const setting = { ...defaultSetting }
  for (const key of Object.keys(defaultSetting) as Array<keyof LX.AppSetting>) {
    if (key == 'version' || !Object.prototype.hasOwnProperty.call(rawSetting, key)) continue
    const target = rawSetting[key]
    if (keep(isValidSettingValue(key, target))) Object.assign(setting, { [key]: target })
  }

  const fontSize = pick(isNumber(data.fontSize) && data.fontSize > 0 && data.fontSize <= 5, data.fontSize, 1)
  const dislikeRules = pick(isString(data.dislikeRules), data.dislikeRules, '')

  const themeIds = new Set<string>()
  const themes = (Array.isArray(data.themes) ? data.themes : []).filter((theme: unknown): theme is LX.Theme => {
    if (!isObject(theme) || !isString(theme.id) || !theme.id || themeIds.has(theme.id) || !isString(theme.name)) return keep(false)
    if (typeof theme.isDark !== 'boolean' || typeof theme.isCustom !== 'boolean' || !isObject(theme.config)) return keep(false)
    const { themeColors, extInfo } = theme.config
    if (!isObject(themeColors) || !Object.values(themeColors).every(isString) || !isObject(extInfo) || !Object.values(extInfo).every(isString)) return keep(false)
    // 主题渲染直接读取这些键，缺失会导致界面颜色异常
    if (!['c-primary', 'c-850', 'c-450'].every(key => isString(themeColors[key]))) return keep(false)
    if (!['c-app-background', 'c-main-background', 'bg-image', 'bg-image-position', 'bg-image-size', 'c-badge-primary', 'c-badge-secondary', 'c-badge-tertiary'].every(key => isString(extInfo[key]))) return keep(false)
    themeIds.add(theme.id)
    return true
  })

  const apiIds = new Set<string>()
  const userApis: AppBackup['data']['userApis'] = []
  for (const entry of Array.isArray(data.userApis) ? data.userApis : []) {
    const info = isObject(entry) ? entry.info : null
    if (!isObject(entry) || !isObject(info) || !isString(entry.script) || !entry.script.trim() ||
      !isString(info.id) || !info.id.startsWith('user_api') || apiIds.has(info.id) || !isString(info.name)) {
      skipped++
      continue
    }
    apiIds.add(info.id)
    userApis.push({
      info: {
        id: info.id,
        name: info.name,
        description: isString(info.description) ? info.description : '',
        author: isString(info.author) ? info.author : '',
        homepage: isString(info.homepage) ? info.homepage : '',
        version: isString(info.version) ? info.version : '',
        allowShowUpdateAlert: typeof info.allowShowUpdateAlert === 'boolean' ? info.allowShowUpdateAlert : true,
      },
      script: entry.script,
    })
  }
  // 当前音源指向的自定义音源不在备份里时退回默认音源
  if (setting['common.apiSource'].startsWith('user_api') && !keep(apiIds.has(setting['common.apiSource']))) {
    setting['common.apiSource'] = defaultSetting['common.apiSource']
  }

  const parseMusicList = (list: unknown): LX.Music.MusicInfo[] => {
    if (!Array.isArray(list)) {
      skipped++
      return []
    }
    const ids = new Set<string>()
    const result: LX.Music.MusicInfo[] = []
    for (const music of list) {
      if (!isObject(music) || !isString(music.id) || !music.id || ids.has(music.id) || !isString(music.name) || !isObject(music.meta)) {
        skipped++
        continue
      }
      const meta = music.meta
      if (music.source == 'local' ? !isString(meta.filePath) : !onlineSources.includes(music.source as string)) {
        skipped++
        continue
      }
      ids.add(music.id)
      // 补齐老数据、同步数据里可能缺失的非关键字段，播放时由各平台接口按需重新获取
      const fixedMeta: Record<string, unknown> = { ...meta, albumName: isString(meta.albumName) ? meta.albumName : '' }
      if (music.source != 'local') {
        if (!Array.isArray(meta.qualitys)) fixedMeta.qualitys = []
        if (!isObject(meta._qualitys)) fixedMeta._qualitys = {}
      }
      result.push({
        ...music,
        singer: isString(music.singer) ? music.singer : '',
        interval: isString(music.interval) ? music.interval : null,
        meta: fixedMeta,
      } as unknown as LX.Music.MusicInfo)
    }
    return result
  }

  const lists = pick<Record<string, unknown>>(isObject(data.lists), data.lists, {})
  const listIds = new Set(reservedListIds)
  const userList: LX.List.UserListInfoFull[] = []
  for (const list of Array.isArray(lists.userList) ? lists.userList : []) {
    if (!isObject(list) || !isString(list.id) || !list.id || listIds.has(list.id) || !isString(list.name)) {
      skipped++
      continue
    }
    listIds.add(list.id)
    const source = onlineSources.includes(list.source as string) ? list.source as LX.OnlineSource : undefined
    userList.push({
      id: list.id,
      name: list.name,
      source,
      sourceListId: source && isString(list.sourceListId) ? list.sourceListId : undefined,
      locationUpdateTime: isNumber(list.locationUpdateTime) ? list.locationUpdateTime : null,
      list: parseMusicList(list.list),
    })
  }

  return {
    backup: {
      type: APP_BACKUP_TYPE,
      version: APP_BACKUP_VERSION,
      appVersion: isString(value.appVersion) ? value.appVersion : '',
      createdAt: isString(value.createdAt) && Number.isFinite(Date.parse(value.createdAt)) ? value.createdAt : new Date(0).toISOString(),
      data: {
        setting,
        fontSize,
        themes,
        userApis,
        lists: { defaultList: parseMusicList(lists.defaultList), loveList: parseMusicList(lists.loveList), userList },
        dislikeRules,
      },
    },
    skipped,
  }
}

export const getBackupFileName = (date = new Date()) => `lx-music-car-backup-${date.toISOString().replace(/[:.]/g, '-')}.lxmc`

export const isAppPrivateBackupPath = (path: string) => {
  let decoded = path
  try { decoded = decodeURIComponent(path) } catch {}
  return /(?:^|[/:])Android\/(?:data|obb)(?:\/|$)/i.test(decoded) || /(?:^|\/)data\/(?:user(?:_de)?\/\d+|data)\//i.test(decoded)
}
