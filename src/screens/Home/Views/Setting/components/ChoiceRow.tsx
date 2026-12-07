import { memo } from 'react'
import { SegmentTabs } from '@/components/car'
import Row from './Row'

export interface ChoiceRowProps<T extends string> {
  title: string
  desc?: string
  items: ReadonlyArray<{ id: T, label: string }>
  activeId: T
  onChange: (id: T) => void
}

// 2~4 个互斥选项：标题在左，分段切换在右（与「界面字号」一致）
const ChoiceRow = <T extends string>({ title, desc, items, activeId, onChange }: ChoiceRowProps<T>) => {
  return (
    <Row
      title={title}
      desc={desc}
      right={<SegmentTabs compact items={items} activeId={activeId} onChange={onChange} />}
    />
  )
}

export default memo(ChoiceRow) as typeof ChoiceRow
