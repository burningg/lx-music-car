import { memo, useState } from 'react'
import Section from '../../components/Section'
import Group from '../../components/Group'
import IsEnable from './IsEnable'
import History from './History'
import { useI18n } from '@/lang'

export default memo(() => {
  const t = useI18n()
  const [host, setHost] = useState('')
  return (
    <Section title={t('setting_sync')} desc={t('car_setting_sync_desc')}>
      <Group title={t('car_setting_group_connection')}>
        <IsEnable host={host} setHost={setHost} hostExtra={<History setHost={setHost} />} />
      </Group>
    </Section>
  )
})
