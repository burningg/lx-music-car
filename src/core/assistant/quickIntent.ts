import { hasMusicResults } from './session'

export interface QuickIntent {
  tool: string
  args: Record<string, unknown>
}

const CN_DIGITS: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }

const parseIndex = (text: string): number => {
  if (/^\d+$/.test(text)) return parseInt(text, 10)
  if (text == '十') return 10
  if (text.length == 2 && text[0] == '十') return 10 + (CN_DIGITS[text[1]] ?? NaN)
  if (text.length == 1) return CN_DIGITS[text] ?? NaN
  return NaN
}

/** 去掉标点空白和开头的客套话，语音识别结果常带这些 */
const normalize = (text: string) => text
  .toLowerCase()
  .replace(/[\s\p{P}\p{S}]/gu, '')
  .replace(/^(请你?|麻烦(你)?|帮我|给我|我要|我想要?|能不能|可以)+/, '')
  .replace(/(一下子|一下|吧|啊|呀|哦)$/, '')

const PLAYBACK: Array<[RegExp, string]> = [
  [/^(下一首|下一曲|下首|切歌|换歌|换一首|换首歌|播放下一首|切到下一首|next)(歌|歌曲)?$/, 'next'],
  [/^(上一首|上一曲|上首|播放上一首|切到上一首|previous|prev)(歌|歌曲)?$/, 'prev'],
  [/^(暂停|暂停播放|停|停下|停一停|别放了|不放了|pause)$/, 'pause'],
  [/^(继续|继续播放|播放|开始播放|播放音乐|放歌|放音乐|恢复播放|play|resume)$/, 'play'],
  [/^(停止|停止播放|关闭音乐|stop)$/, 'stop'],
]

const MENUS: Array<[RegExp, string]> = [
  [/^(打开|进入|去|切换到|跳到|回到)?(搜索|搜索页|搜索页面|搜歌)$/, 'search'],
  [/^(打开|进入|去|切换到|跳到|回到)?(歌单|歌单广场|歌单页|歌单页面)$/, 'songlist'],
  [/^(打开|进入|去|切换到|跳到|回到)?(排行榜|排行|榜单|排行榜页)$/, 'leaderboard'],
  [/^(打开|进入|去|切换到|跳到|回到)?(我的列表|我的音乐|我的收藏|收藏页|我的歌单|列表页)$/, 'my_list'],
  [/^(打开|进入|去|切换到|跳到|回到)?(设置|设置页|设置页面)$/, 'setting'],
  [/^(打开|进入|去|切换到|跳到|回到)?(正在播放|播放页|播放页面|播放详情|歌词页|歌词)$/, 'now_playing'],
]

/**
 * 本地快捷指令：只匹配整句，零延迟、不联网。
 * 没有匹配上的一律交给模型，避免把“播放周杰伦”这类需要理解的句子误判。
 */
export const matchQuickIntent = (rawText: string): QuickIntent | null => {
  const text = normalize(rawText)
  if (!text) return null

  for (const [rxp, action] of PLAYBACK) {
    if (rxp.test(text)) return { tool: 'playback_control', args: { action } }
  }
  for (const [rxp, menu] of MENUS) {
    if (rxp.test(text)) return { tool: 'switch_menu', args: { menu } }
  }
  if (/^(收藏|收藏这首|收藏这首歌|收藏当前歌曲|加入收藏|加到收藏)$/.test(text)) return { tool: 'collect_current', args: {} }
  if (/^收藏(这个|该|当前)?歌单$/.test(text)) return { tool: 'collect_songlist', args: {} }

  // “播放第二首 / 第3个”只在刚搜索过歌曲时才有指代对象
  const ordinal = /^(播放|放|选|选择)?第([0-9一二两三四五六七八九十]{1,3})(首|个|条)?(歌)?$/.exec(text)
  if (ordinal && hasMusicResults()) {
    const index = parseIndex(ordinal[2])
    if (index >= 1) return { tool: 'play_search_result', args: { index } }
  }
  return null
}
