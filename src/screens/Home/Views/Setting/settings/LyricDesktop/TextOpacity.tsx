import { memo } from 'react'
import SliderItem from '../../components/SliderItem'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { setDesktopLyricAlpha } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

const formatPercent = (value: number) => `${value}%`

export default memo(() => {
  const t = useI18n()
  const opacity = useSettingValue('desktopLyric.style.opacity')
  const handleChange = async(value: number) => setDesktopLyricAlpha(value).then(() => {
    updateSetting({ 'desktopLyric.style.opacity': value })
  })

  return (
    <SliderItem
      title={t('setting_lyric_desktop_text_opacity')}
      value={opacity}
      min={10}
      max={100}
      step={2}
      buttonStep={10}
      format={formatPercent}
      onChange={handleChange}
    />
  )
})
