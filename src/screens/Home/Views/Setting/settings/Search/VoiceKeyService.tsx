import { memo, useCallback, useEffect, useState } from 'react'
import { AppState, Platform } from 'react-native'
import Group from '../../components/Group'
import SubTitle from '../../components/SubTitle'
import Button from '../../components/Button'
import ButtonGroup from '../../components/ButtonGroup'
import StatusBadge, { type StatusTone } from '../../components/StatusBadge'
import { useI18n } from '@/lang'
import { toast } from '@/utils/tools'
import { enableVoiceKeyServiceOverAdb, getVoiceKeyServiceStatus, type VoiceKeyServiceStatus } from '@/utils/nativeModules/voiceKey'

export default memo(() => {
  const t = useI18n()
  const [status, setStatus] = useState<VoiceKeyServiceStatus | null>(null)
  const [enabling, setEnabling] = useState(false)

  const refresh = useCallback(() => {
    void getVoiceKeyServiceStatus().then(setStatus).catch(() => {})
  }, [])

  useEffect(() => {
    refresh()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state == 'active') refresh()
    })
    return () => { subscription.remove() }
  }, [refresh])

  if (Platform.OS != 'android') return null

  const handleEnable = () => {
    if (enabling) return
    setEnabling(true)
    toast(t('setting_search_voice_key_adb_asking'), 'long')
    void enableVoiceKeyServiceOverAdb().then((result) => {
      switch (result) {
        case 'READY':
          toast(t('setting_search_voice_key_adb_ok'))
          break
        case 'NOT_APPROVED':
          toast(t('setting_search_voice_key_adb_not_approved'), 'long')
          break
        case 'UNSUPPORTED':
          toast(t('setting_search_voice_key_adb_unsupported'), 'long')
          break
        default:
          toast(t('setting_search_voice_key_adb_unreachable'), 'long')
      }
    }).finally(() => {
      setEnabling(false)
      // The system binds the service shortly after the setting changes.
      setTimeout(refresh, 1500)
    })
  }

  const badge: { tone: StatusTone, label: string } | null = status == null
    ? null
    : status.bound
      ? { tone: 'on', label: t('car_setting_voice_key_on') }
      : status.allowed
        ? { tone: 'pending', label: t('car_setting_voice_key_starting') }
        : { tone: 'off', label: t('car_setting_voice_key_off') }

  return (
    <Group title={t('car_setting_group_voice')}>
      <SubTitle
        title={t('setting_search_voice_key')}
        desc={t('setting_search_voice_key_tip')}
        right={badge ? <StatusBadge tone={badge.tone} label={badge.label} /> : null}
      >
        <ButtonGroup>
          <Button variant="primary" disabled={enabling} onPress={handleEnable}>{t(enabling ? 'setting_search_voice_key_adb_enabling' : 'setting_search_voice_key_adb_btn')}</Button>
        </ButtonGroup>
      </SubTitle>
    </Group>
  )
})
