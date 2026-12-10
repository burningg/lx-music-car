import { memo, useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { CarText, SettingRow } from '@/components/car'
import SliderControl from '@/components/car/SliderControl'
import { px } from '@/utils/pixelRatio'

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

// 设计稿 Player Settings / Slider：64 触控的 −/+ 按钮夹着滑轨，当前值显示在标题下方
export default memo(({ title, value, min, max, step, buttonStep = step, format = String, onChange }: SliderItemProps) => {
  const theme = useTheme()
  const [dragging, setDragging] = useState<number | null>(null)
  const [pending, setPending] = useState<number | null>(null)
  const current = dragging ?? pending ?? value

  const commit = (next: number) => {
    if (next == value) {
      setPending(null)
      return
    }
    setPending(next)
    void Promise.resolve(onChange(next)).finally(() => {
      setPending(null)
    })
  }

  return (
    <SettingRow
      title={title}
      desc={<CarText size={17} weight="600" num color={theme.accent}>{format(current)}</CarText>}
      right={
        <View style={{ width: px(600), flexDirection: 'row', alignItems: 'center' }}>
          <SliderControl
            label={title}
            value={pending ?? value}
            min={min}
            max={max}
            step={step}
            buttonStep={buttonStep}
            buttonRadius={16}
            formatValue={format}
            onDraft={setDragging}
            onComplete={commit}
          />
        </View>
      }
    />
  )
})
