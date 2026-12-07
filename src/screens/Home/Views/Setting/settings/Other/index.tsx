import { memo } from 'react'
import Section from '../../components/Section'
import Group from '../../components/Group'
import ResourceCache from './ResourceCache'
import MetaCache from './MetaCache'
import DislikeList from './DislikeList'
import Log from './Log'
import { useI18n } from '@/lang'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_other')} desc={t('car_setting_other_desc')}>
      <Group title={t('car_setting_group_cache')}>
        <ResourceCache />
        <MetaCache />
      </Group>
      <DislikeList />
      <Log />
    </Section>
  )
})
