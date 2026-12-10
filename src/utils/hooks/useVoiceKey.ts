import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { onVoiceKey } from '@/utils/nativeModules/voiceKey'

/**
 * 在 shouldHandle() 为真时订阅方向盘语音键。
 * 应用切换前后台、主页 tab 变化、页面压栈出栈时都会重新判断；事件送达时再确认一次，
 * 因为切后台或打开新页面期间事件可能已经排队。
 * 不订阅时原生层不拦截语音键，系统的默认行为保持不变。
 */
export default (shouldHandle: () => boolean, onPress: () => void, deps: readonly unknown[] = []) => {
  const onPressRef = useRef(onPress)
  onPressRef.current = onPress
  const shouldHandleRef = useRef(shouldHandle)
  shouldHandleRef.current = shouldHandle

  useEffect(() => {
    if (Platform.OS != 'android') return
    let disposed = false
    let removeVoiceKey: (() => void) | undefined
    const isActive = () => !disposed && AppState.currentState == 'active' && shouldHandleRef.current()
    const update = () => {
      if (isActive()) {
        removeVoiceKey ??= onVoiceKey(() => {
          if (isActive()) onPressRef.current()
        })
      } else {
        removeVoiceKey?.()
        removeVoiceKey = undefined
      }
    }
    global.state_event.on('navActiveIdUpdated', update)
    global.state_event.on('componentIdsUpdated', update)
    const appState = AppState.addEventListener('change', update)
    update()
    return () => {
      disposed = true
      removeVoiceKey?.()
      appState.remove()
      global.state_event.off('navActiveIdUpdated', update)
      global.state_event.off('componentIdsUpdated', update)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
