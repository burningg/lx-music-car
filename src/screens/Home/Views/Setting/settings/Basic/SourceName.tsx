import { memo, useMemo } from 'react'
import ChoiceRow from '../../components/ChoiceRow'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'

type SourceNameType = LX.AppSetting['common.sourceNameType']

export default memo(() => {
  const t = useI18n()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const items = useMemo(() => [
    { id: 'real', label: t('setting_basic_sourcename_real') },
    { id: 'alias', label: t('setting_basic_sourcename_alias') },
  ] as const, [t])

  return (
    <ChoiceRow<SourceNameType>
      title={t('setting_basic_sourcename')}
      items={items}
      activeId={sourceNameType}
      onChange={(type) => { updateSetting({ 'common.sourceNameType': type }) }}
    />
  )
})
