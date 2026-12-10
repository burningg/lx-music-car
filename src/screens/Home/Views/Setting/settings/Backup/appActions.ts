import { exitApp } from '@/core/common'
import { createAppBackup } from '@/core/backup/export'
import { getBackupFileName, isAppPrivateBackupPath, parseAppBackup } from '@/core/backup/format'
import { stageAppRestore } from '@/core/backup/storage'
import settingState from '@/store/setting/state'
import { confirmDialog, handleReadFile, handleSaveFile, tipDialog, toast } from '@/utils/tools'

export class BackupLocationError extends Error {}

export const handleExportAppBackup = async(path: string) => {
  if (isAppPrivateBackupPath(path)) throw new BackupLocationError('Choose a public Documents or Download folder')
  // 本机配置了 AI API Key 时，让用户决定是否写入备份（备份文件未加密）
  const includeAssistantApiKey = !!settingState.setting['assistant.apiKey'] && await confirmDialog({
    title: global.i18n.t('setting_backup_app_api_key_title'),
    message: global.i18n.t('setting_backup_app_api_key_message'),
    cancelButtonText: global.i18n.t('setting_backup_app_api_key_exclude'),
    confirmButtonText: global.i18n.t('setting_backup_app_api_key_include'),
    bgClose: false,
  })
  toast(global.i18n.t('setting_backup_app_exporting'))
  const backup = await createAppBackup({ includeAssistantApiKey })
  const filePath = `${path.replace(/\/$/, '')}/${getBackupFileName()}`
  await handleSaveFile(filePath, backup)
  await tipDialog({ message: global.i18n.t('setting_backup_app_exported', { path: filePath }) })
}

export const handleImportAppBackup = async(path: string) => {
  toast(global.i18n.t('setting_backup_app_reading'))
  const { backup, skipped } = parseAppBackup(await handleReadFile(path))
  const { lists, userApis, setting } = backup.data
  let message = global.i18n.t('setting_backup_app_confirm', {
    date: new Date(backup.createdAt).toLocaleString(),
    lists: lists.userList.length + 2,
    sources: userApis.length,
    apiKey: global.i18n.t(setting['assistant.apiKey'] ? 'setting_backup_app_confirm_api_key_included' : 'setting_backup_app_confirm_api_key_excluded'),
  })
  if (skipped) message += '\n\n' + global.i18n.t('setting_backup_app_confirm_skipped', { count: skipped })
  if (!await confirmDialog({
    title: global.i18n.t('setting_backup_app_import'),
    message,
    confirmButtonText: global.i18n.t('setting_backup_app_confirm_button'),
    danger: true,
    bgClose: false,
  })) return false
  await stageAppRestore(backup)
  exitApp('Manual app backup restore')
  return true
}
