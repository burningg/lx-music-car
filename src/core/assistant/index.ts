import { runAssistant } from './agent'
import { presentReply } from './reply'
import { getPlaybackChangeCount } from './session'

export { isAssistantReady, testConnection } from './client'
export { cancelAssistant, describeError, resetConversation } from './agent'
export { stopReply } from './reply'

/**
 * 处理一句语音指令并把回复呈现给用户（Toast + 语音播报）。
 * Promise 在播报结束后才完成；playbackChanged 表示这条指令改变了播放状态（暂停、切歌、播放新内容），
 * 此时调用方不应再恢复识别前暂停的歌曲。
 */
export const handleVoiceCommand = async(text: string): Promise<{ playbackChanged: boolean }> => {
  const changeCount = getPlaybackChangeCount()
  const reply = await runAssistant(text)
  const playbackChanged = getPlaybackChangeCount() != changeCount
  if (reply) await presentReply(reply)
  return { playbackChanged }
}
