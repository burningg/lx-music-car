import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText } from '@/components/car'
import { px } from '@/utils/pixelRatio'

interface Props {
  /** 卡片上方的分组名 */
  title?: string
  children: React.ReactNode | React.ReactNode[]
}

// 一组设置收在一张圆角 22 的卡片里，行间用 1px 分隔线；分组名与行内文字左对齐
export default ({ title, children }: Props) => {
  const theme = useTheme()
  return (
    <View style={{ gap: px(14) }}>
      {title ? <CarText size={17} weight="600" color={theme['text-2']} style={{ paddingHorizontal: px(34) }}>{title}</CarText> : null}
      <View style={{
        paddingHorizontal: px(6),
        paddingVertical: px(12),
        borderRadius: px(22),
        borderWidth: 1,
        borderColor: theme.hairline,
        backgroundColor: theme.surface,
      }}>
        {/* 每行自带顶部分隔线，内层裁剪并上移 1px 藏住第一条 */}
        <View style={{ overflow: 'hidden' }}>
          <View style={{ marginTop: -1 }}>
            {children}
          </View>
        </View>
      </View>
    </View>
  )
}
