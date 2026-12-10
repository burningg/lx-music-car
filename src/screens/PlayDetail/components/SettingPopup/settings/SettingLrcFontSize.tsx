import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import SettingSlider from './SettingSlider'

export default ({ onPreview }: {
  onPreview: (value: number | null) => void
}) => {
  const lrcFontSize = useSettingValue('playDetail.horizontal.style.lrcFontSize')
  const t = useI18n()

  return (
    <SettingSlider
      label={t('play_detail_setting_lrc_font_size')}
      value={lrcFontSize}
      minimumValue={100}
      maximumValue={300}
      step={2}
      onValueChange={onPreview}
      onSlidingComplete={value => {
        updateSetting({ 'playDetail.horizontal.style.lrcFontSize': value })
        onPreview(null)
      }}
    />
  )
}
