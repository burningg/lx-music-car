import { memo, useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText, IconButton } from '@/components/car'
import { px } from '@/utils/pixelRatio'
import Slider from './Slider'
import Row from './Row'

export interface SliderItemProps {
  title: string
  value: number
  min: number
  max: number
  step: number
  /** 点击 −/+ 时的步长，默认与 step 相同 */
  buttonStep?: number
  /** 数值显示格式，默认原样输出 */
  format?: (value: number) => string
  /** 返回 Promise 时，完成前保持显示新值，避免回跳 */
  onChange: (value: number) => Promise<unknown> | undefined
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

// 设计稿 Player Settings / Slider：64 触控的 −/+ 按钮夹着滑轨，当前值显示在标题下方
export default memo(({ title, value, min, max, step, buttonStep = step, format = String, onChange }: SliderItemProps) => {
  const theme = useTheme()
  const [draft, setDraft] = useState<number | null>(null)
  const current = draft ?? value

  const commit = (next: number) => {
    next = clamp(next, min, max)
    if (next == value) {
      setDraft(null)
      return
    }
    setDraft(next)
    void Promise.resolve(onChange(next)).finally(() => {
      setDraft(null)
    })
  }

  return (
    <Row
      title={title}
      desc={<CarText size={17} weight="600" num color={theme.accent}>{format(current)}</CarText>}
      right={
        <View style={{ width: px(600), flexDirection: 'row', alignItems: 'center', gap: px(16) }}>
          <IconButton
            icon="lucide-minus"
            iconSize={24}
            size={64}
            radius={16}
            color={theme['text-2']}
            background={theme.glass}
            disabled={current <= min}
            onPress={() => { commit(current - buttonStep) }}
          />
          <Slider
            minimumValue={min}
            maximumValue={max}
            step={step}
            value={value}
            onValueChange={setDraft}
            onSlidingComplete={commit}
          />
          <IconButton
            icon="lucide-plus"
            iconSize={24}
            size={64}
            radius={16}
            color={theme['text-2']}
            background={theme.glass}
            disabled={current >= max}
            onPress={() => { commit(current + buttonStep) }}
          />
        </View>
      }
    />
  )
})
