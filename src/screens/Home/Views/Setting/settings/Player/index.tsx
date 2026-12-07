import { memo } from 'react'
import Section from '../../components/Section'
import Group from '../../components/Group'
import IsSavePlayTime from './IsSavePlayTime'
import PlayHighQuality from './PlayHighQuality'
import IsHandleAudioFocus from './IsHandleAudioFocus'
import IsEnableAudioOffload from './IsEnableAudioOffload'
import IsAutoCleanPlayedList from './IsAutoCleanPlayedList'
import IsShowBluetoothLyric from './IsShowBluetoothLyric'
import IsShowBluetoothFullLyric from './IsShowBluetoothFullLyric'
import IsShowNotificationImage from './IsShowNotificationImage'
import IsShowLyricTranslation from './IsShowLyricTranslation'
import IsShowLyricRoma from './IsShowLyricRoma'
import IsS2T from './IsS2T'
import MaxCache from './MaxCache'
import { useI18n } from '@/lang'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_player')} desc={t('car_setting_player_desc')}>
      <Group title={t('car_setting_group_playback')}>
        <PlayHighQuality />
        <IsSavePlayTime />
        <IsAutoCleanPlayedList />
        <IsHandleAudioFocus />
        <IsEnableAudioOffload />
        <MaxCache />
      </Group>
      <Group title={t('car_setting_group_lyric')}>
        <IsShowLyricTranslation />
        <IsShowLyricRoma />
        <IsS2T />
      </Group>
      <Group title={t('car_setting_group_device')}>
        <IsShowBluetoothLyric />
        <IsShowBluetoothFullLyric />
        <IsShowNotificationImage />
      </Group>
    </Section>
  )
})
