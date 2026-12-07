import { memo, useMemo } from 'react'
import Section from '../components/Section'
import Group from '../components/Group'
import Row from '../components/Row'
import Button from '../components/Button'
import { sizeFormate } from '@/utils'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { useVersionDownloadProgressUpdated, useVersionInfo } from '@/store/version/hook'
import { CarText } from '@/components/car'
import { showModal } from '@/core/version'

const currentVer = process.versions.app

// 版本弹窗文案带有 emoji 和结尾冒号，设置页里只取纯文字
const EMOJI_RXP = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{231A}-\u{23FF}]|\u{FE0F}/gu
const plain = (text: string) => text.replace(EMOJI_RXP, '').replace(/[~～]+$/, '').trim()
const label = (text: string) => text.replace(/[:：]\s*$/, '').trim()

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const versionInfo = useVersionInfo()
  const progress = useVersionDownloadProgressUpdated()
  const hasUpdate = !versionInfo.isLatest && !versionInfo.isUnknown && !!versionInfo.newVersion?.version

  const status = useMemo<{ title: string, tip: string }>(() => {
    if (versionInfo.isLatest) return { title: t('version_title_latest'), tip: t('version_tip_latest') }
    if (versionInfo.isUnknown) return { title: t('version_title_unknown'), tip: t('version_tip_unknown') }
    switch (versionInfo.status) {
      case 'downloading':
        return {
          title: t('version_title_new'),
          tip: t('version_btn_downloading', {
            total: sizeFormate(progress.total),
            current: sizeFormate(progress.current),
            progress: progress.total ? (progress.current / progress.total * 100).toFixed(2) : '0',
          }),
        }
      case 'downloaded': return { title: t('version_title_update'), tip: t('version_tip_downloaded') }
      case 'checking': return { title: t('version_title_checking'), tip: '' }
      case 'error': return { title: t('version_title_failed'), tip: t('version_tip_failed') }
      default: return { title: t('version_title_new'), tip: '' }
    }
  }, [t, versionInfo, progress])

  return (
    <Section title={t('setting_version')} desc={t('car_setting_version_desc')}>
      <Group>
        <Row
          title={plain(status.title)}
          desc={status.tip ? plain(status.tip) : undefined}
          right={<Button variant="primary" onPress={showModal}>{plain(t('setting_version_show_ver_modal'))}</Button>}
        />
        <Row
          title={label(t('version_label_current_ver'))}
          right={<CarText size={18} num color={theme['text-2']}>{currentVer}</CarText>}
        />
        <Row
          title={label(t('version_label_latest_ver'))}
          right={<CarText size={18} num weight={hasUpdate ? '600' : '400'} color={hasUpdate ? theme.accent : theme['text-2']}>{versionInfo.newVersion?.version ?? '—'}</CarText>}
        />
      </Group>
    </Section>
  )
})
