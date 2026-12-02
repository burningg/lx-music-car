import { NativeModules, Platform } from 'react-native'
import { log } from '@/utils/log'

interface TextToSpeechModule {
  isAvailable: () => Promise<boolean>
  speak: (text: string, language: string) => Promise<boolean>
  stop: () => void
  drainLogs?: () => Promise<string[]>
}

// Optional so older installed APKs and non-Android builds fall back to other feedback.
const textToSpeech = NativeModules.TextToSpeechModule as TextToSpeechModule | undefined

export const isTextToSpeechAvailable = async(): Promise<boolean> => {
  return Platform.OS == 'android' && !!textToSpeech?.speak && await textToSpeech.isAvailable().catch(() => false)
}

/** 朗读文本。返回 false 表示引擎不可用或语言包缺失，调用方应改用其它反馈方式。 */
export const speakText = async(text: string, language: string): Promise<boolean> => {
  if (Platform.OS != 'android') return false
  if (!textToSpeech?.speak) {
    log.warn('[tts] native TextToSpeechModule missing: the installed APK predates it, rebuild')
    return false
  }
  try {
    return await textToSpeech.speak(text, language)
  } catch {
    return false
  }
}

/** 取出原生层最近的 TTS 诊断信息（读完即清空）；旧版 APK 没有该方法时返回空数组 */
export const drainSpeechLogs = async(): Promise<string[]> => {
  if (Platform.OS != 'android' || !textToSpeech?.drainLogs) return []
  try {
    return await textToSpeech.drainLogs()
  } catch {
    return []
  }
}

export const stopSpeaking = () => {
  if (Platform.OS == 'android') textToSpeech?.stop?.()
}
