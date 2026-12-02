import { NativeModules, Platform } from 'react-native'

interface TextToSpeechModule {
  isAvailable: () => Promise<boolean>
  speak: (text: string, language: string) => Promise<boolean>
  stop: () => void
}

// Optional so older installed APKs and non-Android builds fall back to other feedback.
const textToSpeech = NativeModules.TextToSpeechModule as TextToSpeechModule | undefined

export const isTextToSpeechAvailable = async(): Promise<boolean> => {
  return Platform.OS == 'android' && !!textToSpeech?.speak && await textToSpeech.isAvailable().catch(() => false)
}

/** 朗读文本。返回 false 表示引擎不可用或语言包缺失，调用方应改用其它反馈方式。 */
export const speakText = async(text: string, language: string): Promise<boolean> => {
  if (Platform.OS != 'android' || !textToSpeech?.speak) return false
  try {
    return await textToSpeech.speak(text, language)
  } catch {
    return false
  }
}

export const stopSpeaking = () => {
  if (Platform.OS == 'android') textToSpeech?.stop?.()
}
