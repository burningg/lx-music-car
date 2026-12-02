import { runAssistant } from './agent'
import { presentReply } from './reply'
import { resetPlaybackChanged } from './session'

export { isAssistantReady, testConnection } from './client'
export { describeError } from './agent'
export { isPlaybackChanged } from './session'
export { stopReply } from './reply'
export { resetConversation } from './agent'

/**
 * 处理一句语音指令并把回复呈现给用户（Toast + 语音播报）。
 * Promise 在播报结束后才完成。
 */
export const handleVoiceCommand = async(text: string): Promise<void> => {
  resetPlaybackChanged()
  const reply = await runAssistant(text)
  if (reply) await presentReply(reply)
}
