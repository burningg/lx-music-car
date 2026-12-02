import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { onVoiceKey } from '@/utils/nativeModules/voiceKey'

/**
 * 助手开启并配置完成后，方向盘语音键在所有页面都唤起助手。
 * enabled 为 false 时不订阅，原生层不会拦截语音键，行为与没有助手时完全一致。
 */
export default (enabled: boolean, onPress: () => void) => {
  const onPressRef = useRef(onPress)
  onPressRef.current = onPress
  useEffect(() => {
    if (Platform.OS != 'android' || !enabled) return
    let removeVoiceKey: (() => void) | undefined
    const update = () => {
      if (AppState.currentState == 'active') {
        removeVoiceKey ??= onVoiceKey(() => {
          // 事件可能在切后台时排队，送达时再确认一次
          if (AppState.currentState == 'active') onPressRef.current()
        })
      } else {
        removeVoiceKey?.()
        removeVoiceKey = undefined
      }
    }
    const appState = AppState.addEventListener('change', update)
    update()
    return () => {
      appState.remove()
      removeVoiceKey?.()
    }
  }, [enabled])
}
