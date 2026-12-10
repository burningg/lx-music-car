import { useState } from 'react'
import { Pressable, View } from 'react-native'
import CarIcon from '@/components/car/CarIcon'
import SliderControl from '@/components/car/SliderControl'
import SettingsText from '../Text'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { px } from '../scale'

interface SettingSliderProps {
  label: string
  value: number
  minimumValue: number
  maximumValue: number
  step: number
  formatValue?: (value: number) => string
  hint?: string
  hintValue?: number
  onReset?: () => void
  showRange?: boolean
  prominent?: boolean
  onValueChange: (value: number) => void
  onSlidingComplete: (value: number) => void
}

/** 播放设置抽屉里的滑杆：标题、当前值，下方是 SliderControl；声音页使用更宽松的行高。 */
export default (props: SettingSliderProps) => {
  const theme = useTheme()
  const t = useI18n()
  const [draft, setDraft] = useState<number | null>(null)
  const current = draft ?? props.value
  const format = props.formatValue ?? String

  return (
    <View style={{ gap: px(props.prominent ? 8 : 4) }}>
      <View style={{ minHeight: px(props.prominent ? 60 : 40), flexDirection: 'row', alignItems: 'center', gap: px(12) }}>
        <SettingsText size={26} weight="500" lineHeight={1.4} style={{ flex: 1 }}>{props.label}</SettingsText>
        {props.onReset ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('play_detail_setting_playback_rate_reset')}
            onPress={props.onReset}
            style={({ pressed }) => ({ minWidth: px(96), minHeight: px(60), borderRadius: px(16), flexDirection: 'row', gap: px(8), alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
          >
            <CarIcon name="lucide-rotate-ccw" size={20} color={theme['text-2']} />
            <SettingsText size={18} weight="500" color={theme['text-2']}>{t('play_detail_setting_playback_rate_reset')}</SettingsText>
          </Pressable>
        ) : null}
        {props.hint && (props.hintValue == null || current == props.hintValue) ? <SettingsText size={14} color={theme['text-2']}>{props.hint}</SettingsText> : null}
        <SettingsText size={props.prominent ? 40 : 32} weight="600" num lineHeight={1.2}>{format(current)}</SettingsText>
      </View>
      <View style={{ minHeight: px(props.prominent ? 80 : 64), flexDirection: 'row', alignItems: 'center' }}>
        <SliderControl
          label={props.label}
          value={props.value}
          min={props.minimumValue}
          max={props.maximumValue}
          step={props.step}
          px={px}
          formatValue={format}
          onDraft={setDraft}
          onValueChange={props.onValueChange}
          onComplete={props.onSlidingComplete}
        />
      </View>
      {props.showRange ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: px(80) }}>
          <SettingsText size={14} num color={theme['text-2']} lineHeight={1.2}>{format(props.minimumValue)}</SettingsText>
          <SettingsText size={14} num color={theme['text-2']} lineHeight={1.2}>{format(props.maximumValue)}</SettingsText>
        </View>
      ) : null}
    </View>
  )
}
