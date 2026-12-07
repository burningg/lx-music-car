import { memo } from 'react'
import Section from '../../components/Section'
import Group from '../../components/Group'
import IsEnable from './IsEnable'
import Connection from './Connection'
import { useI18n } from '@/lang'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_assistant')} desc={t('setting_assistant_desc')}>
      <Group>
        <IsEnable />
      </Group>
      <Group title={t('car_setting_group_ai_service')}>
        <Connection />
      </Group>
    </Section>
  )
})
