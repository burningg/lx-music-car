import { memo, useMemo } from 'react'
import ChoiceRow from '../../components/ChoiceRow'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'

type ShareType = LX.AppSetting['common.shareType']

export default memo(() => {
  const t = useI18n()
  const shareType = useSettingValue('common.shareType')
  const items = useMemo(() => [
    { id: 'system', label: t('setting_basic_share_type_system') },
    { id: 'clipboard', label: t('setting_basic_share_type_clipboard') },
  ] as const, [t])

  return (
    <ChoiceRow<ShareType>
      title={t('setting_basic_share_type')}
      items={items}
      activeId={shareType}
      onChange={(type) => { updateSetting({ 'common.shareType': type }) }}
    />
  )
})
