import { memo } from 'react'
import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText } from '@/components/car'
import { px } from '@/utils/pixelRatio'

export type StatusTone = 'on' | 'pending' | 'off' | 'error'

const ERROR_COLOR = '#FF5A5F'

// 圆点 + 文字的状态标签，用于同步、音源、语音键等连接状态；放在纵向容器里时由外层控制不被拉伸
export default memo(({ tone, label }: { tone: StatusTone, label: string }) => {
  const theme = useTheme()
  const dot = tone == 'on'
    ? theme.accent
    : tone == 'error'
      ? ERROR_COLOR
      : tone == 'pending' ? theme['text-2'] : theme['text-3']

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: px(8),
      paddingVertical: px(5),
      paddingHorizontal: px(12),
      borderRadius: 999,
      backgroundColor: tone == 'on' ? theme['accent-soft'] : theme.glass,
    }}>
      <View style={{ width: px(8), height: px(8), borderRadius: px(4), backgroundColor: dot }} />
      <CarText size={14} weight="500" color={tone == 'on' ? theme.accent : theme['text-2']} numberOfLines={1}>{label}</CarText>
    </View>
  )
})
