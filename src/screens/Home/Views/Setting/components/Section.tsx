import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText } from '@/components/car'
import { px } from '@/utils/pixelRatio'

interface Props {
  title: string
  desc?: string
  /** 一个或多个 Group，也可以放主题色板这类独立区块 */
  children: React.ReactNode | React.ReactNode[]
}

// 设计稿设置页：标题 40/700 + 描述 16，下方按分组排列多张卡片
export default ({ title, desc, children }: Props) => {
  const theme = useTheme()
  return (
    <View style={{ gap: px(40), paddingBottom: px(48) }}>
      <View style={{ gap: px(6) }}>
        <CarText size={40} weight="700">{title}</CarText>
        {desc ? <CarText size={16} lineHeight={1.5} color={theme['text-2']}>{desc}</CarText> : null}
      </View>
      <View style={{ gap: px(36) }}>
        {children}
      </View>
    </View>
  )
}
