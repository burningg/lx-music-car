import { memo } from 'react'
import SliderItem from '../../components/SliderItem'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { setDesktopLyricMaxLineNum } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const t = useI18n()
  const maxLineNum = useSettingValue('desktopLyric.maxLineNum')
  const handleChange = async(value: number) => setDesktopLyricMaxLineNum(value).then(() => {
    updateSetting({ 'desktopLyric.maxLineNum': value })
  })

  return (
    <SliderItem
      title={t('setting_lyric_desktop_maxlineNum')}
      value={maxLineNum}
      min={1}
      max={8}
      step={1}
      onChange={handleChange}
    />
  )
})
