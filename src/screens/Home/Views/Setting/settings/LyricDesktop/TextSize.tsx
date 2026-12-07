import { memo } from 'react'
import SliderItem from '../../components/SliderItem'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { setDesktopLyricTextSize } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const t = useI18n()
  const fontSize = useSettingValue('desktopLyric.style.fontSize')
  const handleChange = async(value: number) => setDesktopLyricTextSize(value).then(() => {
    updateSetting({ 'desktopLyric.style.fontSize': value })
  })

  return (
    <SliderItem
      title={t('setting_lyric_desktop_text_size')}
      value={fontSize}
      min={100}
      max={500}
      step={2}
      buttonStep={10}
      onChange={handleChange}
    />
  )
})
