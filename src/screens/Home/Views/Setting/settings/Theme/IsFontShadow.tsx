import { memo } from 'react'

import CheckBoxItem from '../../components/CheckBoxItem'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'

export default memo(() => {
  const t = useI18n()
  const isFontShadow = useSettingValue('theme.fontShadow')
  const setIsFontShadow = (isFontShadow: boolean) => {
    updateSetting({ 'theme.fontShadow': isFontShadow })
  }

  return (
    <CheckBoxItem check={isFontShadow} label={t('setting_basic_theme_font_shadow')} onChange={setIsFontShadow} />
  )
})
