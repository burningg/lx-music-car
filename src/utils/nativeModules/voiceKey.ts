import { NativeEventEmitter, NativeModules, Platform } from 'react-native'

export interface VoiceKeyServiceStatus {
  /** The accessibility service is running now. */
  bound: boolean
  /** Listed in the system's allowed accessibility services. */
  allowed: boolean
  /** Put back automatically after the system turns it off (force-stop). */
  wanted: boolean
}
export type VoiceKeyAdbResult = 'READY' | 'NOT_APPROVED' | 'UNREACHABLE' | 'UNSUPPORTED'

interface VoiceKeyModule {
  setEnabled: (enabled: boolean) => void
  getServiceStatus?: () => Promise<VoiceKeyServiceStatus>
  enableServiceOverAdb?: () => Promise<VoiceKeyAdbResult>
  addListener: (eventName: string) => void
  removeListeners: (count: number) => void
}

// Older APKs and non-Android platforms simply do not support hardware voice keys.
const voiceKey = NativeModules.VoiceKeyModule as VoiceKeyModule | undefined
let listenerCount = 0

export const onVoiceKey = (handler: () => void): (() => void) => {
  if (Platform.OS != 'android' || !voiceKey?.setEnabled) return () => {}
  const subscription = new NativeEventEmitter(voiceKey).addListener('voice-key', handler)
  if (++listenerCount == 1) voiceKey.setEnabled(true)
  let removed = false
  return () => {
    if (removed) return
    removed = true
    subscription.remove()
    if (--listenerCount == 0) voiceKey.setEnabled(false)
  }
}

export const getVoiceKeyServiceStatus = async(): Promise<VoiceKeyServiceStatus | null> => {
  if (Platform.OS != 'android' || !voiceKey?.getServiceStatus) return null
  return voiceKey.getServiceStatus()
}

/** May show the car's "Allow debugging?" dialog and wait up to a minute for the driver. */
export const enableVoiceKeyServiceOverAdb = async(): Promise<VoiceKeyAdbResult> => {
  if (Platform.OS != 'android' || !voiceKey?.enableServiceOverAdb) return 'UNSUPPORTED'
  return voiceKey.enableServiceOverAdb()
}
