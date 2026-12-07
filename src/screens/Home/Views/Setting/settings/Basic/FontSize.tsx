import { memo } from 'react'
import ChoiceRow from '../../components/ChoiceRow'
import { useI18n } from '@/lang'
import { setFontSize } from '@/core/common'
import { useFontSize } from '@/store/common/hook'

// 未包含的旧字号仍然保留；只有用户主动点选时才写入新值。
const SIZES = [1, 1.1, 1.3] as const

export default memo(() => {
  const t = useI18n()
  const size = useFontSize()
  const custom = !SIZES.some(value => value == size)
  const items = [
    { id: '1', label: t('setting_basic_font_size_100') },
    { id: '1.1', label: t('setting_basic_font_size_110') },
    { id: '1.3', label: t('car_font_size_extra_large') },
  ]

  return (
    <ChoiceRow
      title={t('car_font_size')}
      desc={`${t('car_font_size_desc')}${custom ? ` · ${Math.round(size * 100)}%` : ''}`}
      items={items}
      activeId={String(size)}
      onChange={value => { setFontSize(Number(value)) }}
    />
  )
})
