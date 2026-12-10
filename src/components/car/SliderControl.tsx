import { useEffect, useRef, useState } from 'react'
import { PanResponder, Pressable, View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { px as defaultPx } from '@/utils/pixelRatio'
import CarIcon from './CarIcon'

export interface SliderControlProps {
  /** 无障碍朗读用的名称 */
  label: string
  value: number
  min: number
  max: number
  step: number
  /** 点击 −/+ 的步长，默认等于 step */
  buttonStep?: number
  /** −/+ 按钮圆角，默认圆形 */
  buttonRadius?: number
  /** 无障碍朗读的数值格式 */
  formatValue?: (value: number) => string
  /** 设计稿尺寸换算；密集的播放设置抽屉传入不取整的换算，避免累积溢出 */
  px?: (size: number) => number
  /** 拖动中的值（未提交），null 表示没有在拖动 */
  onDraft?: (value: number | null) => void
  onValueChange?: (value: number) => void
  /** 松手或点击 −/+ 时提交 */
  onComplete: (value: number) => void
}

export const normalizeSliderValue = (value: number, min: number, max: number, step: number) => (
  Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step))
)

/** 设计稿滑杆：64 触控的 −/+ 按钮夹着 6px 轨道和 28px 滑块 */
export default (props: SliderControlProps) => {
  const theme = useTheme()
  const t = useI18n()
  const px = props.px ?? defaultPx
  const [draft, setDraft] = useState<number | null>(null)
  const railWidth = useRef(0)
  const drag = useRef({ active: false, startX: 0, value: props.value })
  const latest = useRef(props)
  latest.current = props
  const current = draft ?? props.value
  const buttonStep = props.buttonStep ?? props.step
  const pxRef = useRef(px)
  pxRef.current = px

  const updateDraft = (value: number | null) => {
    setDraft(value)
    latest.current.onDraft?.(value)
  }
  const change = (value: number, complete = false) => {
    const { min, max, step, onValueChange, onComplete } = latest.current
    value = normalizeSliderValue(value, min, max, step)
    drag.current.value = value
    updateDraft(complete ? null : value)
    onValueChange?.(value)
    if (complete) onComplete(value)
  }
  const changeAt = (x: number) => {
    const { min, max } = latest.current
    const thumb = pxRef.current(28)
    const width = railWidth.current - thumb
    if (width <= 0) return
    change(min + (x - thumb / 2) / width * (max - min))
  }
  const completeDrag = () => {
    if (!drag.current.active) return
    drag.current.active = false
    updateDraft(null)
    latest.current.onComplete(drag.current.value)
  }
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: event => {
      drag.current.active = true
      drag.current.startX = event.nativeEvent.locationX
      drag.current.value = latest.current.value
      changeAt(drag.current.startX)
    },
    onPanResponderMove: (_, gesture) => { changeAt(drag.current.startX + gesture.dx) },
    onPanResponderRelease: completeDrag,
    onPanResponderTerminate: completeDrag,
    onPanResponderTerminationRequest: () => false,
  })).current

  // 返回键/旋转等中断拖动时，也保存最后一次已经生效的值
  useEffect(() => () => {
    if (drag.current.active) latest.current.onComplete(drag.current.value)
  }, [])

  const adjust = (offset: number) => { change(current + offset, true) }
  const progress = Math.min(1, Math.max(0, (current - props.min) / (props.max - props.min)))
  const radius = props.buttonRadius ?? 32
  const renderButton = (icon: string, offset: number, disabled: boolean, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${a11y} ${props.label}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => { adjust(offset) }}
      style={({ pressed }) => ({ width: px(64), height: px(64), borderRadius: px(radius), alignItems: 'center', justifyContent: 'center', backgroundColor: theme.glass, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 })}
    >
      <CarIcon name={icon} size={26} color={theme['text-2']} />
    </Pressable>
  )

  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: px(20) }}>
      {renderButton('lucide-minus', -buttonStep, current <= props.min, t('play_detail_setting_decrease'))}
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={props.label}
        accessibilityValue={{ min: props.min, max: props.max, now: current, text: props.formatValue?.(current) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName == 'increment') adjust(buttonStep)
          else if (nativeEvent.actionName == 'decrement') adjust(-buttonStep)
        }}
        style={{ flex: 1, height: px(64), justifyContent: 'center', paddingHorizontal: px(14) }}
        onLayout={({ nativeEvent }) => { railWidth.current = nativeEvent.layout.width }}
        {...responder.panHandlers}
      >
        <View pointerEvents="none" style={{ height: px(6), borderRadius: px(3), backgroundColor: theme['player-settings-track'] }}>
          <View style={{ height: '100%', width: `${progress * 100}%`, borderRadius: px(3), backgroundColor: theme.accent }} />
          <View style={{ position: 'absolute', left: `${progress * 100}%`, top: -px(11), marginLeft: -px(14), width: px(28), height: px(28), borderRadius: px(14), backgroundColor: theme.accent, elevation: 4, shadowColor: theme['shadow-soft'], shadowOpacity: 1, shadowRadius: px(8), shadowOffset: { width: 0, height: px(2) } }} />
        </View>
      </View>
      {renderButton('lucide-plus', buttonStep, current >= props.max, t('play_detail_setting_increase'))}
    </View>
  )
}
