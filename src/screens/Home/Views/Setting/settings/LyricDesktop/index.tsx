import { memo } from 'react'
import Section from '../../components/Section'
import Group from '../../components/Group'
import IsShowLyric from './IsShowLyric'
import IsLockLyric from './IsLockLyric'
import IsShowToggleAnima from './IsShowToggleAnima'
import IsSingleLine from './IsSingleLine'
import TextSize from './TextSize'
import ViewWidth from './ViewWidth'
import MaxLineNum from './MaxLineNum'
import TextOpacity from './TextOpacity'
import TextPositionX from './TextPositionX'
import TextPositionY from './TextPositionY'
import Theme from './Theme'
import { useI18n } from '@/lang'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_lyric_desktop')} desc={t('car_setting_lyric_desktop_desc')}>
      <Group title={t('car_setting_group_display')}>
        <IsShowLyric />
        <IsLockLyric />
        <IsShowToggleAnima />
        <IsSingleLine />
      </Group>
      <Group title={t('car_setting_group_style')}>
        <Theme />
        <TextSize />
        <TextOpacity />
      </Group>
      <Group title={t('car_setting_group_layout')}>
        <ViewWidth />
        <MaxLineNum />
        <TextPositionX />
        <TextPositionY />
      </Group>
    </Section>
  )
})
