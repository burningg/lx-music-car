import { memo } from 'react'
import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { SettingRow } from '@/components/car'
import type { SettingRowProps } from '@/components/car/SettingRow'

// 卡片里的一行：SettingRow 加顶部分隔线（Group 会藏住第一条）
export default memo((props: SettingRowProps) => {
  const theme = useTheme()
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: theme.hairline }}>
      <SettingRow {...props} />
    </View>
  )
})
