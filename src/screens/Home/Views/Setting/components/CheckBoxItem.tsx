import { memo } from 'react'
import { View } from 'react-native'
import { type CheckBoxProps } from '@/components/common/CheckBox'
import { useTheme } from '@/store/theme/hook'
import { IconButton, Toggle } from '@/components/car'
import { tipDialog } from '@/utils/tools'
import { px } from '@/utils/pixelRatio'
import Row from './Row'

export interface CheckBoxItemProps extends CheckBoxProps {
  /** 标题下方的简短说明；较长的说明放 helpDesc，点信息按钮查看 */
  desc?: string
}

// 设置里的开关项统一渲染为 Setting Row + Toggle，接口保持 CheckBox 的写法
export default memo(({ check, label, desc, onChange, disabled, helpTitle, helpDesc }: CheckBoxItemProps) => {
  const theme = useTheme()
  const hasHelp = !!(helpTitle ?? helpDesc)
  const handleShowHelp = () => {
    void tipDialog({ title: helpTitle ?? label ?? '', message: helpDesc, btnText: global.i18n.t('understand') })
  }

  return (
    <Row
      title={label ?? ''}
      desc={desc}
      disabled={disabled}
      onPress={() => { onChange(!check) }}
      right={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: px(12) }}>
          {hasHelp ? <IconButton icon="lucide-info" iconSize={22} size={48} touchSize={56} color={theme['text-3']} onPress={handleShowHelp} /> : null}
          <Toggle value={check} disabled={disabled} onChange={onChange} />
        </View>
      }
    />
  )
})
