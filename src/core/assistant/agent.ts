import { type Message } from '@/lang'
import { AssistantError, chatCompletion, isAssistantReady, type ChatMessage } from './client'
import { matchQuickIntent } from './quickIntent'
import { SESSION_IDLE_TIMEOUT, clearSession, setRunSignal } from './session'
import { executeTool, getToolDefinitions } from './tools'
import { getCurrentPageLabel } from './tools/navigation'
import { getMyPlaylistNames } from './tools/mylist'
import { getCurrentSong } from './tools/player'
import playerState from '@/store/player/state'

/** 单次对话里最多执行几轮工具调用 */
const MAX_TOOL_ROUNDS = 5
/** 保留最近几轮对话，用于“播放第二首”这类追问 */
const MAX_HISTORY_TURNS = 6
const MAX_PLAYLIST_NAMES = 30
const MAX_REPLY_LENGTH = 80

// 一轮 = 用户一句话 + 之间的工具调用 + 助手最终回复
let history: ChatMessage[][] = []
let lastActiveAt = 0
let currentRun = 0
let currentController: AbortController | null = null
const touch = () => { lastActiveAt = Date.now() }

const buildSystemPrompt = () => {
  const song = getCurrentSong()
  const playing = song ? `${song.name} - ${song.singer}（${playerState.isPlay ? '播放中' : '已暂停'}）` : '无'
  const names = getMyPlaylistNames().slice(0, MAX_PLAYLIST_NAMES).map(name => name.slice(0, 20)).join('、') || '无'
  return [
    '你是车载音乐播放器的语音助手，用户正在开车。',
    '回复必须极短：不超过 20 个字，纯文本，不用表情、序号或列表，因为回复会被朗读。用与用户相同的语言回复。',
    '规则：',
    '1. 所有操作必须通过工具完成，不能没调用工具就说已完成。工具返回失败时如实说明原因。',
    '2. “这首”“第二个”等指代，按最近一次工具返回的结果理解，序号从 1 开始。',
    '3. 用户想听某首歌或某位歌手时，调用 search_music 且 autoplay=true；只想看搜索结果时不设 autoplay。',
    '4. 歌单名交给工具去匹配，不要自己猜 id。工具返回多个候选时，念出候选名字让用户选。',
    '5. 用户要播放的歌单在下方“我的歌单”里（或说“我的/收藏的 XX 歌单”）时用 play_my_playlist；否则是在线歌单，调用 search_songlist 且 autoplay=true。',
    '6. 用户说“收藏这首/这首歌”用 collect_current；说“收藏歌单/这个歌单”用 collect_songlist。',
    '7. 与音乐播放和应用操作无关的请求，简短说明你只能控制音乐播放。',
    '8. 语音识别可能有错别字，按发音相近的常见歌名、歌手理解。',
    '9. 用户要从某个歌单挑歌建新歌单（如“把当前歌单最经典的 50 首建个新歌单”）时，先调用 list_playlist_songs，再按你对歌曲的了解选出序号，调用 create_my_playlist 并传 song_indexes。歌不够时有多少选多少。',
    '当前状态：',
    `- 当前页面：${getCurrentPageLabel()}`,
    `- 正在播放：${playing}`,
    `- 我的歌单：${names}`,
  ].join('\n')
}

const t = (key: keyof Message) => global.i18n.t(key)

/** 把底层错误翻译成一句可朗读的本地化提示 */
export const describeError = (err: unknown): string => {
  if (err instanceof AssistantError) {
    switch (err.code) {
      case 'config': return t('assistant_error_config')
      case 'network':
      case 'timeout': return t('assistant_error_network')
      case 'http':
        return err.status == 401 || err.status == 403 ? t('assistant_error_auth') : t('assistant_error_service')
      default: return t('assistant_error_service')
    }
  }
  return t('assistant_error_unknown')
}

/** 写入历史的工具结果最长多少字符，超出时只保留结果说明 */
const MAX_HISTORY_TOOL_CONTENT = 1000
/** 歌单歌曲列表这类大结果只在本轮有用，留在历史里会让之后每次请求都带上几百首歌 */
const compactTurn = (turn: ChatMessage[]): ChatMessage[] => turn.map(msg => {
  if (msg.role != 'tool' || msg.content.length <= MAX_HISTORY_TOOL_CONTENT) return msg
  let summary = msg.content.slice(0, MAX_HISTORY_TOOL_CONTENT)
  try {
    const { ok, message } = JSON.parse(msg.content)
    summary = JSON.stringify({ ok, message })
  } catch {}
  return { ...msg, content: summary }
})
const trimHistory = () => {
  if (history.length > MAX_HISTORY_TURNS) history = history.slice(-MAX_HISTORY_TURNS)
}

/**
 * 处理一句用户指令，返回要呈现给用户的回复。
 * 先走本地快捷指令（不联网）；没匹配上再交给模型，模型可调用工具，最多 MAX_TOOL_ROUNDS 轮。
 * 返回 null 表示这次请求已被新的请求取代，不需要再回复。
 */
export const runAssistant = async(userText: string): Promise<string | null> => {
  const text = userText.trim()
  if (!text) return null
  cancelAssistant()
  const runId = currentRun
  const controller = currentController = new AbortController()
  setRunSignal(controller.signal)
  const now = Date.now()
  if (now - lastActiveAt > SESSION_IDLE_TIMEOUT) {
    history = []
    clearSession()
  }
  touch()

  const quick = matchQuickIntent(text)
  if (quick) {
    const result = await executeTool(quick.tool, quick.args)
    touch()
    return runId == currentRun ? result.message : null
  }

  // 识别期间用户可能关掉了助手：关闭后不能再带着 API Key 请求模型
  if (!isAssistantReady()) return t('assistant_error_config')

  const turn: ChatMessage[] = [{ role: 'user', content: text }]
  try {
    const tools = getToolDefinitions()
    let lastToolMessage = ''
    // 多一次不带工具的请求：用满工具轮数后强制模型给出文字结论
    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const messages: ChatMessage[] = [{ role: 'system', content: buildSystemPrompt() }, ...history.flat(), ...turn]
      const result = await chatCompletion(messages, round < MAX_TOOL_ROUNDS ? tools : undefined, controller.signal)
      if (runId != currentRun) return null

      if (!result.toolCalls.length) {
        const reply = (result.content ?? '').trim().slice(0, MAX_REPLY_LENGTH) || lastToolMessage || t('assistant_error_unknown')
        turn.push({ role: 'assistant', content: reply })
        history.push(compactTurn(turn))
        trimHistory()
        touch()
        return reply
      }

      turn.push({ role: 'assistant', content: result.content, tool_calls: result.toolCalls })
      for (const call of result.toolCalls) {
        const toolResult = await executeTool(call.function.name, call.function.arguments)
        if (runId != currentRun) return null
        lastToolMessage = toolResult.message
        turn.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(toolResult) })
      }
    }
    return lastToolMessage || t('assistant_error_unknown')
  } catch (err) {
    if (runId != currentRun) return null
    console.log('[assistant] run failed:', err instanceof Error ? err.message : err)
    return describeError(err)
  } finally {
    if (currentController === controller) currentController = null
  }
}

/** 让正在进行的指令失效：中止模型请求，之后返回的结果和工具调用都会被丢弃 */
export const cancelAssistant = () => {
  ++currentRun
  currentController?.abort()
  currentController = null
}

/** 清空对话上下文（例如关闭助手、更换 Key 时） */
export const resetConversation = () => {
  history = []
  lastActiveAt = 0
  clearSession()
}

