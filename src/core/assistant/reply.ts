import { AccessibilityInfo } from 'react-native'
import { speakText, stopSpeaking } from '@/utils/nativeModules/textToSpeech'
import { toast } from '@/utils/tools'

/** 朗读最长等待时间，避免系统引擎异常时一直卡住后续流程 */
const SPEAK_TIMEOUT = 12000

const getSpeechLanguage = (text: string) => {
  // 回复语言跟随用户的提问，不一定等于界面语言：含汉字按中文读，否则按英文读
  if (/[\u4e00-\u9fff]/.test(text)) return global.i18n?.locale == 'zh_tw' ? 'zh-TW' : 'zh-CN'
  return 'en-US'
}

/**
 * 把助手的回复呈现给用户：Toast 显示 + 语音播报。
 * 开了读屏（TalkBack）时交给读屏播报，避免两个声音叠在一起；否则用系统 TTS。
 * 系统 TTS 不可用（旧版 APK、没装引擎、缺语言包）时退回读屏播报接口。
 * 返回时播报已结束（或超时），调用方据此决定何时恢复音乐。
 */
export const presentReply = async(text: string): Promise<void> => {
  const message = text.trim()
  if (!message) return
  toast(message, 'long')
  let screenReader = false
  try {
    screenReader = await AccessibilityInfo.isScreenReaderEnabled()
  } catch {}
  if (screenReader) {
    AccessibilityInfo.announceForAccessibility(message)
    return
  }
  const spoken = await Promise.race([
    speakText(message, getSpeechLanguage(message)),
    new Promise<boolean>(resolve => setTimeout(() => { resolve(true) }, SPEAK_TIMEOUT)),
  ])
  if (!spoken) AccessibilityInfo.announceForAccessibility(message)
}

export const stopReply = () => {
  stopSpeaking()
}
