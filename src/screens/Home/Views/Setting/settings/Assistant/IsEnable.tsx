import { memo } from 'react'
import { updateSetting } from '@/core/common'
import { resetConversation } from '@/core/assistant'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const t = useI18n()
  const enable = useSettingValue('assistant.enable')
  const handleChange = (enable: boolean) => {
    updateSetting({ 'assistant.enable': enable })
    if (!enable) resetConversation()
  }
  return (
    <CheckBoxItem
      check={enable}
      onChange={handleChange}
      label={t('setting_assistant_enable')}
      helpTitle={t('setting_assistant_enable')}
      helpDesc={t('setting_assistant_enable_tip')}
    />
  )
})
