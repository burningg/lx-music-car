import { memo, useMemo } from 'react'
import ChoiceRow from '../../components/ChoiceRow'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'

type Position = LX.AppSetting['common.drawerLayoutPosition']

export default memo(() => {
  const t = useI18n()
  const drawerLayoutPosition = useSettingValue('common.drawerLayoutPosition')
  const items = useMemo(() => [
    { id: 'left', label: t('setting_basic_drawer_layout_position_left') },
    { id: 'right', label: t('setting_basic_drawer_layout_position_right') },
  ] as const, [t])

  return (
    <ChoiceRow<Position>
      title={t('setting_basic_drawer_layout_position')}
      items={items}
      activeId={drawerLayoutPosition}
      onChange={(position) => { updateSetting({ 'common.drawerLayoutPosition': position }) }}
    />
  )
})
