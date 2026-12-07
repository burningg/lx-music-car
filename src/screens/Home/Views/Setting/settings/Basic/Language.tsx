import { memo, useMemo } from 'react'
import ChoiceRow from '../../components/ChoiceRow'
import type { I18n } from '@/lang'
import { useI18n, langList } from '@/lang'
import { setLanguage } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'

type Locale = I18n['locale']

export default memo(() => {
  const t = useI18n()
  const activeLangId = useSettingValue('common.langId')
  const items = useMemo(() => langList.map(({ locale, name }) => ({ id: locale, label: name })), [])

  return (
    <ChoiceRow<Locale>
      title={t('setting_basic_lang')}
      items={items}
      activeId={activeLangId ?? global.i18n.locale}
      onChange={(id) => { setLanguage(id) }}
    />
  )
})
