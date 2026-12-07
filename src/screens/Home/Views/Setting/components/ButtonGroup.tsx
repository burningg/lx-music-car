import { memo } from 'react'
import { View } from 'react-native'
import { px } from '@/utils/pixelRatio'

// 一排按钮，放在行右侧或说明下方
export default memo(({ children }: { children: React.ReactNode | React.ReactNode[] }) => {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: px(12) }}>
      {children}
    </View>
  )
})
