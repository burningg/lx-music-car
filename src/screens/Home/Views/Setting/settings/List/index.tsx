import { memo } from 'react'
import Section from '../../components/Section'
import Group from '../../components/Group'
import AddMusicLocationType from './AddMusicLocationType'
import IsClickPlayList from './IsClickPlayList'
import IsShowAlbumName from './IsShowAlbumName'
import IsShowInterval from './IsShowInterval'
import { useI18n } from '@/lang'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_list')} desc={t('car_setting_list_desc')}>
      <Group title={t('car_setting_group_display')}>
        <IsShowAlbumName />
        <IsShowInterval />
      </Group>
      <Group title={t('car_setting_group_action')}>
        <IsClickPlayList />
        <AddMusicLocationType />
      </Group>
    </Section>
  )
})
