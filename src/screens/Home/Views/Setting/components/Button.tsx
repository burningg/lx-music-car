import { memo } from 'react'
import { TouchableOpacity } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText, CarIcon } from '@/components/car'
import { px } from '@/utils/pixelRatio'

export interface ButtonProps {
  /** primary：强调色实底，用于一组操作里的主操作；danger：清理、删除这类操作 */
  variant?: 'default' | 'primary' | 'danger'
  icon?: string
  disabled?: boolean
  onPress?: () => void
  children: React.ReactNode
}

// 设置里的胶囊按钮：高 52，左右 24；排列间距由外层容器的 gap 控制
export default memo(({ variant = 'default', icon, disabled, onPress, children }: ButtonProps) => {
  const theme = useTheme()
  const primary = variant == 'primary'
  const color = primary ? theme['on-primary'] : variant == 'danger' ? theme.accent : theme['text-1']

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: px(52),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: px(10),
        paddingHorizontal: px(24),
        borderRadius: 999,
        borderWidth: primary ? 0 : 1,
        borderColor: theme.hairline,
        backgroundColor: primary ? theme.accent : theme.glass,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {icon ? <CarIcon name={icon} size={20} color={color} /> : null}
      <CarText size={17} weight="500" color={color} numberOfLines={1}>{children}</CarText>
    </TouchableOpacity>
  )
})
