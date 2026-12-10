import { version } from '../../../package.json'
import { getListMusics } from '@/core/list'
import settingState from '@/store/setting/state'
import listState from '@/store/list/state'
import commonState from '@/store/common/state'
import { state as userApiState } from '@/store/userApi'
import { getDislikeListRules, getUserApiScript, getUserTheme } from '@/utils/data'
import { APP_BACKUP_TYPE, APP_BACKUP_VERSION, type AppBackup } from './format'

/**
 * 导出时不做导入校验：本机现有数据即使有个别不规范的条目（老版本、同步来的歌曲）也要能完整导出，
 * 由导入端决定跳过哪些。
 */
export const createAppBackup = async({ includeAssistantApiKey = false }: { includeAssistantApiKey?: boolean } = {}): Promise<AppBackup> => {
  // Settings may still be waiting for a throttled disk write. Snapshot live values.
  const setting = { ...settingState.setting }
  // API Key 是个人凭据，只有用户在导出时明确同意才写入备份文件
  if (!includeAssistantApiKey) setting['assistant.apiKey'] = ''
  const fontSize = commonState.fontSize
  const userList = listState.userList.map(info => ({ ...info }))
  const apis = userApiState.list.map(info => ({ ...info }))
  const [defaultList, loveList, userLists, userApis, themes, dislikeRules] = await Promise.all([
    getListMusics(listState.defaultList.id),
    getListMusics(listState.loveList.id),
    Promise.all(userList.map(async(info) => ({ ...info, list: await getListMusics(info.id) }))),
    Promise.all(apis.map(async(info) => ({ info, script: await getUserApiScript(info.id) }))),
    getUserTheme(),
    getDislikeListRules(),
  ])
  return {
    type: APP_BACKUP_TYPE,
    version: APP_BACKUP_VERSION,
    appVersion: version,
    createdAt: new Date().toISOString(),
    data: { setting, fontSize, themes, userApis, lists: { defaultList, loveList, userList: userLists }, dislikeRules },
  }
}
