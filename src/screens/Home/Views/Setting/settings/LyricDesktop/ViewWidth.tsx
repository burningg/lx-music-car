import { memo } from 'react'
import SliderItem from '../../components/SliderItem'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { setDesktopLyricWidth } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

const formatPercent = (value: number) => `${value}%`

export default memo(() => {
  const t = useI18n()
  const width = useSettingValue('desktopLyric.width')
  const handleChange = async(value: number) => setDesktopLyricWidth(value).then(() => {
    updateSetting({ 'desktopLyric.width': value })
  })

  return (
    <SliderItem
      title={t('setting_lyric_desktop_view_width')}
      value={width}
      min={10}
      max={100}
      step={1}
      buttonStep={5}
      format={formatPercent}
      onChange={handleChange}
    />
  )
})
