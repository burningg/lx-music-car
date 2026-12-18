export interface ToolResult {
  ok: boolean
  /** 简短的中文结果说明，直接回传给模型 */
  message: string
  /** 附带数据，注册表会截断到 MAX_DATA_ITEMS 条以节省 token */
  data?: unknown
}

export interface AssistantTool {
  name: string
  description: string
  /** JSON Schema */
  parameters: Record<string, unknown>
  handler: (args: Record<string, any>) => Promise<ToolResult>
  /** data 最多保留多少条，默认 MAX_DATA_ITEMS */
  maxDataItems?: number
}

export const MAX_DATA_ITEMS = 5

export const ok = (message: string, data?: unknown): ToolResult => ({ ok: true, message, data })
export const fail = (message: string, data?: unknown): ToolResult => ({ ok: false, message, data })

/** 模型偶尔会把数字当字符串传回，统一转成整数 */
export const toIndex = (value: unknown): number => {
  const n = typeof value == 'number' ? value : parseInt(String(value ?? ''), 10)
  return Number.isInteger(n) ? n : NaN
}
