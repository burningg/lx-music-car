import settingState from '@/store/setting/state'

export interface ChatToolCall {
  id: string
  type: 'function'
  function: {
    name: string
    arguments: string
  }
}

export type ChatMessage =
  | { role: 'system', content: string }
  | { role: 'user', content: string }
  | { role: 'assistant', content: string | null, tool_calls?: ChatToolCall[] }
  | { role: 'tool', tool_call_id: string, content: string }

export interface ToolDefinition {
  type: 'function'
  function: {
    name: string
    description: string
    parameters: Record<string, unknown>
  }
}

export interface ChatResult {
  content: string | null
  toolCalls: ChatToolCall[]
}


export type AssistantErrorCode = 'config' | 'network' | 'timeout' | 'http' | 'format'

/** 带错误类别的异常，界面层按类别显示本地化文案，避免把原始英文报错直接展示给用户 */
export class AssistantError extends Error {
  code: AssistantErrorCode
  status?: number
  constructor(code: AssistantErrorCode, message: string, status?: number) {
    super(message)
    this.name = 'AssistantError'
    this.code = code
    this.status = status
  }
}

// 从几百首歌里挑选时模型要读的内容较多，留足时间
const REQUEST_TIMEOUT = 25000

const getConfig = () => {
  const setting = settingState.setting
  const apiKey = (setting['assistant.apiKey'] || '').trim()
  const baseUrl = (setting['assistant.baseUrl'] || '').trim().replace(/\/+$/, '')
  const model = (setting['assistant.model'] || '').trim() || 'deepseek-chat'
  if (!apiKey || !baseUrl) throw new AssistantError('config', 'AI service is not configured')
  return { apiKey, baseUrl, model }
}

type ReadySetting = Pick<LX.AppSetting, 'assistant.enable' | 'assistant.apiKey' | 'assistant.baseUrl'>
/** 是否已开启并配置完成；界面层传入订阅到的设置值，其他地方读当前设置 */
export const isAssistantReady = (setting: ReadySetting = settingState.setting) => {
  return !!setting['assistant.enable'] && !!(setting['assistant.apiKey'] || '').trim() && !!(setting['assistant.baseUrl'] || '').trim()
}

/** signal 用于在请求被新指令取代时中止，避免旧请求继续消耗流量和 token */
export const chatCompletion = async(messages: ChatMessage[], tools?: ToolDefinition[], signal?: AbortSignal): Promise<ChatResult> => {
  const { apiKey, baseUrl, model } = getConfig()
  const controller = new AbortController()
  const timer = setTimeout(() => { controller.abort() }, REQUEST_TIMEOUT)
  const abort = () => { controller.abort() }
  if (signal?.aborted) abort()
  else signal?.addEventListener('abort', abort)
  try {
    const body: Record<string, unknown> = {
      model,
      messages,
      stream: false,
      temperature: 0.3,
    }
    if (tools?.length) {
      body.tools = tools
      body.tool_choice = 'auto'
    }
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!resp.ok) {
      let detail = ''
      try { detail = (await resp.text()).slice(0, 200) } catch {}
      throw new AssistantError('http', `AI service request failed (${resp.status}) ${detail}`.trim(), resp.status)
    }
    const json = await resp.json()
    const message = json?.choices?.[0]?.message
    if (!message) throw new AssistantError('format', 'Unexpected AI service response')
    return {
      content: typeof message.content === 'string' ? message.content : null,
      toolCalls: Array.isArray(message.tool_calls) ? message.tool_calls : [],
    }
  } catch (err: any) {
    if (err instanceof AssistantError) throw err
    if (err?.name === 'AbortError') throw new AssistantError('timeout', 'AI service request timed out')
    // RN 的 fetch 在断网、DNS 失败时抛 TypeError('Network request failed')
    if (err instanceof TypeError) throw new AssistantError('network', err.message)
    throw new AssistantError('format', String(err?.message ?? 'Unknown error'))
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

/** 测试连接：发送一条最简请求，成功返回 true，失败抛出错误 */
export const testConnection = async() => {
  await chatCompletion([{ role: 'user', content: '回复OK' }])
  return true
}
