import { memo, useState } from 'react'
import { Keyboard, View } from 'react-native'
import { describeError, resetConversation, testConnection } from '@/core/assistant'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { toast } from '@/utils/tools'
import { px } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'
import InputItem, { type InputItemProps } from '../../components/InputItem'
import Button from '../../components/Button'

type OnChanged = InputItemProps['onChanged']

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const baseUrl = useSettingValue('assistant.baseUrl')
  const apiKey = useSettingValue('assistant.apiKey')
  const model = useSettingValue('assistant.model')
  const [testing, setTesting] = useState(false)

  const handleBaseUrl: OnChanged = (value, callback) => {
    const url = value.trim().replace(/\/+$/, '')
    callback(url)
    if (url == baseUrl) return
    updateSetting({ 'assistant.baseUrl': url })
    resetConversation()
  }
  const handleApiKey: OnChanged = (value, callback) => {
    const key = value.trim()
    callback(key)
    if (key == apiKey) return
    updateSetting({ 'assistant.apiKey': key })
    resetConversation()
  }
  const handleModel: OnChanged = (value, callback) => {
    const name = value.trim()
    callback(name)
    if (name == model) return
    updateSetting({ 'assistant.model': name })
  }

  const handleTest = async() => {
    if (testing) return
    setTesting(true)
    try {
      // 收起键盘会让正在编辑的输入框失焦并保存，确保测试用的是屏幕上看到的值
      Keyboard.dismiss()
      await new Promise(resolve => setTimeout(resolve, 150))
      await testConnection()
      toast(t('setting_assistant_test_success'))
    } catch (err) {
      toast(t('setting_assistant_test_fail', { msg: describeError(err) }), 'long')
    } finally {
      setTesting(false)
    }
  }

  return (
    <View style={{ borderTopWidth: 1, borderTopColor: theme.hairline, paddingVertical: px(18), paddingHorizontal: px(28) }}>
      <InputItem value={baseUrl} label={t('setting_assistant_base_url')} onChanged={handleBaseUrl} inputMode="url" autoCapitalize="none" autoCorrect={false} placeholder="https://api.deepseek.com" />
      <InputItem value={apiKey} label={t('setting_assistant_api_key')} onChanged={handleApiKey} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="sk-..." />
      <InputItem value={model} label={t('setting_assistant_model')} onChanged={handleModel} autoCapitalize="none" autoCorrect={false} placeholder="deepseek-chat" />
      <View style={{ flexDirection: 'row', marginTop: px(8) }}>
        <Button disabled={testing} onPress={() => { void handleTest() }}>{t(testing ? 'setting_assistant_testing' : 'setting_assistant_test')}</Button>
      </View>
    </View>
  )
})
