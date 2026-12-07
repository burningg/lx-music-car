import { memo, type ReactNode } from 'react'
import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText } from '@/components/car'
import { px } from '@/utils/pixelRatio'

// 卡片内需要在标题下方放内容的一组设置：标题 20/500 + 说明 15，与 SettingRow 同样的内边距与顶部分隔线
export default memo(({ title, desc, right, children }: {
  title: string
  desc?: ReactNode
  /** 标题行右侧，如状态标签 */
  right?: ReactNode
  children?: ReactNode | ReactNode[]
}) => {
  const theme = useTheme()
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: theme.hairline, paddingVertical: px(22), paddingHorizontal: px(28), gap: px(18) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: px(24) }}>
        <View style={{ flex: 1, gap: px(4) }}>
          <CarText size={20} weight="500">{title}</CarText>
          {
            desc == null || desc === ''
              ? null
              : typeof desc == 'string'
                ? <CarText size={15} lineHeight={1.5} color={theme['text-2']}>{desc}</CarText>
                : desc
          }
        </View>
        {right}
      </View>
      {children}
    </View>
  )
})
