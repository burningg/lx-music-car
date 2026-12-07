import { memo } from 'react'
import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText, CarIcon } from '@/components/car'
import { px } from '@/utils/pixelRatio'

// 卡片行内的提示块：玻璃底 + 信息图标，用于较长的注意事项
export default memo(({ children }: { children: string }) => {
  const theme = useTheme()
  return (
    <View style={{
      flexDirection: 'row',
      gap: px(12),
      paddingVertical: px(14),
      paddingHorizontal: px(18),
      borderRadius: px(14),
      backgroundColor: theme.glass,
    }}>
      <CarIcon name="lucide-info" size={20} color={theme['text-3']} style={{ marginTop: px(2) }} />
      <CarText size={15} lineHeight={1.5} color={theme['text-2']} style={{ flex: 1 }}>{children}</CarText>
    </View>
  )
})
