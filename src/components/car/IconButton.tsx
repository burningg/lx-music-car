import { forwardRef, memo } from 'react'
/* eslint-disable @typescript-eslint/no-var-requires */
import { Image, TouchableOpacity, type AccessibilityState, type ColorValue, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native'
import { px } from '@/utils/pixelRatio'
import useWindowSize from '@/utils/hooks/useWindowSize'
import CarIcon from './CarIcon'

export interface IconButtonProps {
  icon: string
  /** 图标尺寸 */
  iconSize?: number
  /** 可见按钮的布局尺寸；裸图标可用 touchSize 扩展触控区 */
  size?: number
  /** 圆角设计值，默认圆形 */
  radius?: number
  /** 最小触控尺寸，不参与布局 */
  touchSize?: number
  color?: ColorValue
  /** 圆形底色 */
  background?: ColorValue
  disabled?: boolean
  accessibilityLabel?: string
  accessibilityState?: AccessibilityState
  style?: StyleProp<ViewStyle>
  onPress?: () => void
  onLongPress?: () => void
}

// Android 的 View 圆角背景先 clipPath 再填充，clipPath 不抗锯齿，低 DPI 车机上圆形边缘锯齿明显。
// 圆形底色改用预渲染的抗锯齿白色圆 PNG 着色绘制；View 仍保留 borderRadius，供 elevation 阴影生成轮廓。
const circleSource = require('@/resources/images/circle.png') as ImageSourcePropType

export default memo(forwardRef<TouchableOpacity, IconButtonProps>(({ icon, iconSize = 28, size = 64, radius = size / 2, touchSize = 64, color, background, disabled, accessibilityLabel, accessibilityState, style, onPress, onLongPress }, ref) => {
  useWindowSize()
  const boxSize = px(size)
  const inset = Math.max(0, (px(touchSize) - boxSize) / 2)
  const isCircle = background != null && radius * 2 >= size
  return (
    <TouchableOpacity
      ref={ref}
      activeOpacity={0.6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, ...accessibilityState }}
      hitSlop={{ top: inset, bottom: inset, left: inset, right: inset }}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[{
        width: boxSize,
        height: boxSize,
        borderRadius: px(radius),
        backgroundColor: isCircle ? undefined : background,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
      }, style]}
    >
      {/* Android Image 会把本地图片的原始尺寸（128）写入 width/height，absoluteFill 撑不开，必须显式指定尺寸。 */}
      {isCircle ? <Image source={circleSource} tintColor={background} resizeMode="stretch" fadeDuration={0} style={{ position: 'absolute', left: 0, top: 0, width: boxSize, height: boxSize }} /> : null}
      <CarIcon name={icon} size={iconSize} color={color} />
    </TouchableOpacity>
  )
}))
