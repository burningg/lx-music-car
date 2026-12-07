import { memo } from 'react'
import Section from '../../components/Section'
import Group from '../../components/Group'
import IsShowHotSearch from './IsShowHotSearch'
import IsShowHistorySearch from './IsShowHistorySearch'
import VoiceKeyService from './VoiceKeyService'
import { useI18n } from '@/lang'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_search')} desc={t('car_setting_search_desc')}>
      <Group title={t('car_setting_group_search_page')}>
        <IsShowHotSearch />
        <IsShowHistorySearch />
      </Group>
      <VoiceKeyService />
    </Section>
  )
})
