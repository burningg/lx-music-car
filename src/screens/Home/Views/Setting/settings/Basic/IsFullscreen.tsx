import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { memo } from 'react'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const t = useI18n()
  const val = useSettingValue('common.fullscreen')
  const update = (fullscreen: boolean) => {
    updateSetting({ 'common.fullscreen': fullscreen })
  }

  return (
    <CheckBoxItem
      check={val}
      label={t('setting_basic_fullscreen')}
      helpDesc={t('setting_basic_fullscreen_tip')}
      onChange={update} />
  )
})
