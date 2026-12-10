import { useCallback, useEffect, useRef } from 'react'
import SpeechRecognitionModal, { type PrepareSpeechRecognition, type SpeechRecognitionModalType } from '@/components/SpeechRecognitionModal'
import { NAV_RAIL_WIDTH } from '@/components/car'
import { cancelAssistant, handleVoiceCommand, isAssistantReady, stopReply } from '@/core/assistant'
import { pauseForVoice } from '@/core/player/voicePause'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import useWindowSize from '@/utils/hooks/useWindowSize'
import useVoiceKey from '@/utils/hooks/useVoiceKey'
import { px } from '@/utils/pixelRatio'
import { toast } from '@/utils/tools'

// 一次语音交互。识别前暂停的音乐，要等助手处理完才决定要不要恢复。
interface VoiceSession {
  restore?: () => Promise<void>
  /** 识别阶段已结束（麦克风已释放） */
  recognitionEnded: boolean
  /** 助手已处理完；没识别到内容时与 recognitionEnded 同时成立 */
  finished: boolean
  received: boolean
  /** 这次指令改变了播放状态，不能再恢复识别前的歌曲 */
  playbackChanged: boolean
}

const settleSession = (session: VoiceSession) => {
  if (!session.recognitionEnded || !session.finished || !session.restore) return
  const restore = session.restore
  session.restore = undefined
  if (session.playbackChanged) return
  void restore().catch((err: Error) => { console.log('[assistant] restore playback failed:', err.message) })
}

/**
 * 全局唯一的助手入口：持有语音识别弹窗，响应方向盘语音键和导航栏助手按钮。
 * 弹窗是原生 Dialog，挂在主页上即可覆盖在播放页等所有压栈页面之上。
 */
export default () => {
  const t = useI18n()
  const { width, height } = useWindowSize()
  // 订阅这几项设置，配置变化时重新判断是否接管语音键
  const enable = useSettingValue('assistant.enable')
  const apiKey = useSettingValue('assistant.apiKey')
  const baseUrl = useSettingValue('assistant.baseUrl')
  const ready = isAssistantReady({ 'assistant.enable': enable, 'assistant.apiKey': apiKey, 'assistant.baseUrl': baseUrl })
  const speechRef = useRef<SpeechRecognitionModalType>(null)
  const isRecognizingRef = useRef(false)
  const sessionRef = useRef<VoiceSession | null>(null)
  /** 上一次会话被新会话打断时还没恢复的音乐，交给新会话处理 */
  const inheritedRestoreRef = useRef<VoiceSession['restore']>()

  const prepare = useCallback<PrepareSpeechRecognition>(async(isCurrent) => {
    const session: VoiceSession = { recognitionEnded: false, finished: false, received: false, playbackChanged: false }
    sessionRef.current = session
    const restore = await pauseForVoice(isCurrent)
    // 音乐已被上一次会话暂停时 pauseForVoice 不会再暂停，沿用上一次会话的恢复操作
    session.restore = restore ?? inheritedRestoreRef.current
    inheritedRestoreRef.current = undefined
    return async() => {
      session.recognitionEnded = true
      // 没识别到内容（取消、超时）时没有后续处理，立刻恢复音乐
      if (!session.received) session.finished = true
      settleSession(session)
    }
  }, [])

  const handleResult = useCallback((text: string) => {
    const session = sessionRef.current
    if (session) session.received = true
    toast(t('assistant_heard', { text }))
    void handleVoiceCommand(text).then(({ playbackChanged }) => {
      if (session) session.playbackChanged = playbackChanged
    }).catch((err: Error) => {
      console.log('[assistant] command failed:', err.message)
    }).finally(() => {
      if (!session) return
      session.finished = true
      settleSession(session)
    })
  }, [t])

  const trigger = useCallback(() => {
    if (!isAssistantReady()) {
      toast(t('assistant_error_config'), 'long')
      return
    }
    if (isRecognizingRef.current) {
      speechRef.current?.cancel()
      return
    }
    // 打断上一次还在处理或播报的指令：它的结果作废，它暂停的音乐交给新会话决定是否恢复
    cancelAssistant()
    stopReply()
    const prev = sessionRef.current
    if (prev?.restore) {
      const prevRestore = prev.restore
      prev.restore = undefined
      // 旧指令在被打断前已改变播放状态时不恢复
      inheritedRestoreRef.current = async() => { if (!prev.playbackChanged) await prevRestore() }
    }
    void speechRef.current?.start(prepare).finally(() => {
      // 权限被拒、识别不可用等情况下 prepare 没有执行，接手的恢复操作在这里补上
      const restore = inheritedRestoreRef.current
      if (!restore) return
      inheritedRestoreRef.current = undefined
      void restore().catch((err: Error) => { console.log('[assistant] restore playback failed:', err.message) })
    })
  }, [prepare, t])

  useVoiceKey(() => ready, trigger, [ready])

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
