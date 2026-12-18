import type { ToolDefinition } from '../client'
import { navigationTools } from './navigation'
import { playerTools } from './player'
import { searchTools } from './search'
import { mylistTools } from './mylist'
import { MAX_DATA_ITEMS, fail, type AssistantTool, type ToolResult } from './types'

// 白名单：只有注册在这里的工具会暴露给模型。删除列表、清空、改设置等破坏性操作一律不提供。
const tools: AssistantTool[] = [
  ...navigationTools,
  ...playerTools,
  ...searchTools,
  ...mylistTools,
]
const toolMap = new Map(tools.map(tool => [tool.name, tool]))

export const getToolDefinitions = (): ToolDefinition[] => tools.map(tool => ({
  type: 'function',
  function: {
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters,
  },
}))

export const executeTool = async(name: string, rawArgs: string | Record<string, any> = {}): Promise<ToolResult> => {
  const tool = toolMap.get(name)
  if (!tool) return fail(`未知工具 ${name}`)
  let args: Record<string, any> = {}
  if (typeof rawArgs == 'string') {
    try {
      const parsed: unknown = rawArgs.trim() ? JSON.parse(rawArgs) : {}
      if (parsed && typeof parsed == 'object' && !Array.isArray(parsed)) args = parsed as Record<string, any>
      else return fail('参数格式错误')
    } catch {
      return fail('参数解析失败')
    }
  } else {
    args = rawArgs
  }
  try {
    const result = await tool.handler(args)
    const maxItems = tool.maxDataItems ?? MAX_DATA_ITEMS
    if (Array.isArray(result.data) && result.data.length > maxItems) {
      return { ...result, data: result.data.slice(0, maxItems) }
    }
    return result
  } catch (err: any) {
    const message = String(err?.message ?? '')
    console.log(`[assistant] tool ${name} failed:`, message)
    return fail(message || '执行失败')
  }
}
