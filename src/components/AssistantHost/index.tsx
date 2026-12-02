import { useCallback, useEffect, useRef } from 'react'
import SpeechRecognitionModal, { type PrepareSpeechRecognition, type SpeechRecognitionModalType } from '@/components/SpeechRecognitionModal'
import { NAV_RAIL_WIDTH } from '@/components/car'
import { handleVoiceCommand, isAssistantReady, isPlaybackChanged, stopReply } from '@/core/assistant'
import prepareVoiceSearch from '@/screens/Home/Views/Search/HeaderBar/prepareVoiceSearch'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import useWindowSize from '@/utils/hooks/useWindowSize'
import { px } from '@/utils/pixelRatio'
import { toast } from '@/utils/tools'
import useAssistantVoiceKey from './useAssistantVoiceKey'

// 一次语音交互。识别前暂停的音乐，要等助手处理完才决定要不要恢复。
interface VoiceSession {
  restore?: () => Promise<void>
  /** 识别阶段已结束（麦克风已释放） */
  recognitionEnded: boolean
  /** 助手已处理完；没识别到内容时与 recognitionEnded 同时成立 */
  finished: boolean
  received: boolean
}

/**
 * 全局唯一的助手入口：持有语音识别弹窗，响应方向盘语音键和导航栏助手按钮。
 * 弹窗是原生 Dialog，挂在主页上即可覆盖在播放页等所有压栈页面之上。
 */
export default () => {
  const t = useI18n()
  const { width, height } = useWindowSize()
  const enable = useSettingValue('assistant.enable')
  const apiKey = useSettingValue('assistant.apiKey')
  const baseUrl = useSettingValue('assistant.baseUrl')
  const ready = enable && !!apiKey.trim() && !!baseUrl.trim()
  const speechRef = useRef<SpeechRecognitionModalType>(null)
  const isRecognizingRef = useRef(false)
  const sessionRef = useRef<VoiceSession | null>(null)

  const settleSession = useCallback((session: VoiceSession) => {
    if (!session.recognitionEnded || !session.finished || !session.restore) return
    const restore = session.restore
    session.restore = undefined
    // 助手已经暂停/切歌/播放了新内容，就不能再把识别前的歌曲恢复出来
    if (isPlaybackChanged()) return
    void restore().catch((err: Error) => { console.log('[assistant] restore playback failed:', err.message) })
  }, [])

  const prepare = useCallback<PrepareSpeechRecognition>(async(isCurrent) => {
    const session: VoiceSession = { recognitionEnded: false, finished: false, received: false }
    sessionRef.current = session
    const restore = await prepareVoiceSearch(isCurrent)
    session.restore = restore ? async() => { await restore() } : undefined
    return async() => {
      session.recognitionEnded = true
      // 没识别到内容（取消、超时）时没有后续处理，立刻恢复音乐
      if (!session.received) session.finished = true
      settleSession(session)
    }
  }, [settleSession])

  const handleResult = useCallback((text: string) => {
    const session = sessionRef.current
    if (session) session.received = true
    toast(t('assistant_heard', { text }))
    void handleVoiceCommand(text).catch((err: Error) => {
      console.log('[assistant] command failed:', err.message)
    }).finally(() => {
      if (!session) return
      session.finished = true
      settleSession(session)
    })
  }, [settleSession, t])

  const trigger = useCallback(() => {
    if (!isAssistantReady()) {
      toast(t('assistant_error_config'), 'long')
      return
    }
    if (isRecognizingRef.current) {
      speechRef.current?.cancel()
      return
    }
    stopReply()
    void speechRef.current?.start(prepare)
  }, [prepare, t])

  useAssistantVoiceKey(ready, trigger)

  useEffect(() => {
    global.app_event.on('assistantTrigger', trigger)
    return () => {
      global.app_event.off('assistantTrigger', trigger)
    }
  }, [trigger])

  const handleRecognizingChange = useCallback((isRecognizing: boolean) => {
    isRecognizingRef.current = isRecognizing
  }, [])

  return (
    <SpeechRecognitionModal
      ref={speechRef}
      onResult={handleResult}
      onRecognizingChange={handleRecognizingChange}
      prompt={t('assistant_listening_prompt')}
      hint={t('assistant_listening_hint')}
      contentInsetLeft={width > height ? px(NAV_RAIL_WIDTH) : 0}
    />
  )
}
