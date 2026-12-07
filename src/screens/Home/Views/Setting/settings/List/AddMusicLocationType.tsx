import { memo, useMemo } from 'react'
import ChoiceRow from '../../components/ChoiceRow'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const t = useI18n()
  const addMusicLocationType = useSettingValue('list.addMusicLocationType')
  const items = useMemo(() => [
    { id: 'top', label: t('setting_list_add_music_location_type_top') },
    { id: 'bottom', label: t('setting_list_add_music_location_type_bottom') },
  ] as const, [t])

  return (
    <ChoiceRow<LX.AddMusicLocationType>
      title={t('setting_list_add_music_location_type')}
      items={items}
      activeId={addMusicLocationType}
      onChange={(type) => { updateSetting({ 'list.addMusicLocationType': type }) }}
    />
  )
})
