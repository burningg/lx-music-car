import { memo, useCallback, useEffect, useState } from 'react'
import { AppState, Platform, View } from 'react-native'
import SubTitle from '../../components/SubTitle'
import Button from '../../components/Button'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { toast } from '@/utils/tools'
import { px } from '@/utils/pixelRatio'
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

  const statusText = status == null
    ? ''
    : status.bound
      ? t('setting_search_voice_key_status_on')
      : status.allowed
        ? t('setting_search_voice_key_status_starting')
        : t('setting_search_voice_key_status_off')

  return (
    <SubTitle title={t('setting_search_voice_key')}>
      <View style={{ gap: px(6) }}>
        {statusText ? <Text>{statusText}</Text> : null}
        <Text size={13}>{t('setting_search_voice_key_tip')}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Button disabled={enabling} onPress={handleEnable}>{t(enabling ? 'setting_search_voice_key_adb_enabling' : 'setting_search_voice_key_adb_btn')}</Button>
      </View>
    </SubTitle>
  )
})
