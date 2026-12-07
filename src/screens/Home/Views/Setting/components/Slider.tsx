import { memo } from 'react'
import Slider, { type SliderProps } from '@react-native-community/slider'
import { useTheme } from '@/store/theme/hook'
import { px } from '@/utils/pixelRatio'

export type {
  SliderProps,
}

export default memo(({ value, minimumValue, maximumValue, onSlidingStart, onSlidingComplete, onValueChange, step, disabled }: SliderProps) => {
  const theme = useTheme()
  return (
    <Slider
      value={value}
      style={{ flex: 1, height: px(64) }}
      minimumValue={minimumValue}
      maximumValue={maximumValue}
      minimumTrackTintColor={theme.accent}
      maximumTrackTintColor={theme['track-bg']}
      thumbTintColor={theme.accent}
      onSlidingStart={onSlidingStart}
      onSlidingComplete={onSlidingComplete}
      onValueChange={onValueChange}
      step={step}
      disabled={disabled}
    />
  )
})
