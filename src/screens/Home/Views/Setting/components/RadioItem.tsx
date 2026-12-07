import { memo, type ReactNode } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText } from '@/components/car'
import { px } from '@/utils/pixelRatio'

// 卡片里的单选行：左侧圆形选中标记，标题 + 说明，右侧可放状态标签
export default memo(({ check, title, desc, right, disabled, onPress }: {
  check: boolean
  title: string
  desc?: string
  right?: ReactNode
  disabled?: boolean
  onPress: () => void
}) => {
  const theme = useTheme()
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: theme.hairline }}>
      <TouchableOpacity
        activeOpacity={0.7}
        accessibilityRole="radio"
        accessibilityState={{ checked: check, disabled }}
        disabled={disabled === true || check}
        onPress={onPress}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: px(20),
          minHeight: px(80),
          paddingVertical: px(16),
          paddingHorizontal: px(28),
          opacity: disabled ? 0.4 : 1,
        }}
      >
        <View style={{
          width: px(26),
          height: px(26),
          borderRadius: px(13),
          borderWidth: px(2),
          borderColor: check ? theme.accent : theme['badge-stroke'],
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {check ? <View style={{ width: px(12), height: px(12), borderRadius: px(6), backgroundColor: theme.accent }} /> : null}
        </View>
        <View style={{ flex: 1, gap: px(4) }}>
          <CarText size={19} weight={check ? '600' : '400'}>{title}</CarText>
          {desc ? <CarText size={15} lineHeight={1.45} color={theme['text-2']}>{desc}</CarText> : null}
        </View>
        {right}
      </TouchableOpacity>
    </View>
  )
})
