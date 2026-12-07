import { memo, type ReactNode } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { px } from '@/utils/pixelRatio'
import CarText from './CarText'
import Toggle from './Toggle'

export interface SettingRowProps {
  title: string
  /** 标题下方的说明；传节点时可放状态标签等 */
  desc?: ReactNode
  /** 右侧控件；传 toggle 时自动渲染开关 */
  right?: ReactNode
  toggle?: { value: boolean, onChange: (value: boolean) => void }
  disabled?: boolean
  onPress?: () => void
}

// 设计稿 Setting Row：内边距 18/28，间距 24，圆角 18
export default memo(({ title, desc, right, toggle, disabled, onPress }: SettingRowProps) => {
  const theme = useTheme()
  const handlePress = toggle ? () => { toggle.onChange(!toggle.value) } : onPress

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={disabled ?? !handlePress}
      onPress={handlePress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: px(24),
        paddingVertical: px(18),
        paddingHorizontal: px(28),
        borderRadius: px(18),
        minHeight: px(91),
      }}
    >
      <View style={{ flex: 1, gap: px(4), opacity: disabled ? 0.5 : 1 }}>
        <CarText size={20} weight="500">{title}</CarText>
        {
          desc == null || desc === ''
            ? null
            : typeof desc == 'string'
              ? <CarText size={15} lineHeight={1.45} color={theme['text-2']}>{desc}</CarText>
              : desc
        }
      </View>
      {toggle ? <Toggle value={toggle.value} disabled={disabled} onChange={toggle.onChange} /> : right}
    </TouchableOpacity>
  )
})
