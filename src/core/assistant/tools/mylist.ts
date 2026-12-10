import { getListMusics, mergeLists, setActiveList } from '@/core/list'
import { playList } from '@/core/player/player'
import listState from '@/store/list/state'
import { similar } from '@/utils/common'
import { CANCELLED_MESSAGE, isRunCancelled, markPlaybackChanged } from '../session'
import { switchNav } from './navigation'
import { fail, ok, type AssistantTool, type ToolResult } from './types'

type ListInfo = typeof listState.allList[number]

// 内置列表的口语别名
const ALIASES: Record<string, string[]> = {
  love: ['收藏', '我的收藏', '喜欢', '我喜欢', '红心'],
  default: ['试听', '试听列表'],
}

/** 去掉空白、标点和口语里的“歌单/列表/的”等字眼，只比较名字本身 */
const normalize = (text: string) => text
  .toLowerCase()
  .replace(/[\s\p{P}\p{S}]/gu, '')
  .replace(/(歌单|列表|播放列表|我的|的)/g, '')

const FUZZY_THRESHOLD = 0.6

/** 所有“我的列表”名称，用于 system prompt */
export const getMyPlaylistNames = () => listState.allList.map(l => l.name)

/**
 * 在本地匹配歌单，不让模型猜 id。
 * 顺序：完全相同 → 包含 → 编辑距离相似（容忍语音识别的个别错字）。
 */
export const findPlaylist = (name: string): { match?: ListInfo, candidates: ListInfo[] } => {
  const query = normalize(name)
  const rawQuery = name.trim().toLowerCase()
  if (!query && !rawQuery) return { candidates: [] }
  const lists = listState.allList
  const keysOf = (list: ListInfo) => [list.name, ...(ALIASES[list.id] ?? [])].map(normalize).filter(Boolean)

  const exact = lists.filter(list => list.name.toLowerCase() == rawQuery || keysOf(list).includes(query))
  if (exact.length == 1) return { match: exact[0], candidates: exact }
  if (exact.length > 1) return { candidates: exact }

  const contains = lists.filter(list => keysOf(list).some(key => key.includes(query) || (key.length >= 2 && query.includes(key))))
  if (contains.length == 1) return { match: contains[0], candidates: contains }
  if (contains.length > 1) return { candidates: contains }

  const scored = lists
    .map(list => ({ list, score: Math.max(0, ...keysOf(list).map(key => similar(query, key))) }))
    .filter(item => item.score >= FUZZY_THRESHOLD)
    .sort((a, b) => b.score - a.score)
  if (!scored.length) return { candidates: [] }
  // 第一名明显领先才直接采用，否则交给模型向用户确认
  if (scored.length == 1 || scored[0].score - scored[1].score >= 0.15) return { match: scored[0].list, candidates: [scored[0].list] }
  return { candidates: scored.slice(0, 3).map(item => item.list) }
}

const resolvePlaylist = (name: unknown): { list: ListInfo } | { error: ToolResult } => {
  const text = String(name ?? '').trim()
  if (!text) return { error: fail('歌单名为空') }
  const { match, candidates } = findPlaylist(text)
  if (match) return { list: match }
  if (!candidates.length) return { error: fail(`没有找到歌单“${text}”`, { names: getMyPlaylistNames().slice(0, 5) }) }
  return { error: fail('匹配到多个歌单，请让用户选择其中一个', { candidates: candidates.map(l => l.name) }) }
}

const MAX_LIST_NAME_LENGTH = 100

/** 语音里没法弹确认框，重名时自动加序号，避免之后按名字找歌单时出现歧义 */
const getUniqueListName = (name: string) => {
  const exists = (n: string) => listState.allList.some(l => l.name == n)
  if (!exists(name)) return name
  let i = 2
  while (exists(`${name}${i}`)) i++
  return `${name}${i}`
}

export const mylistTools: AssistantTool[] = [
  {
    name: 'list_my_playlists',
    description: '列出“我的列表”里的全部歌单（试听列表、我的收藏和自建歌单）及歌曲数',
    parameters: { type: 'object', properties: {} },
    async handler() {
      const lists = listState.allList
      const counts = await Promise.all(lists.map(async l => (await getListMusics(l.id)).length))
      const summary = lists.map((l, i) => `${l.name}(${counts[i]}首)`).join('、')
      return ok(`共 ${lists.length} 个：${summary}`)
    },
  },
  {
    name: 'switch_my_playlist',
    description: '打开“我的列表”页并切换到指定歌单（不播放）。name 为用户说的歌单名，不要自己猜 id',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '歌单名称，可以是口语化的部分名称' },
      },
      required: ['name'],
    },
    async handler({ name }) {
      const resolved = resolvePlaylist(name)
      if ('error' in resolved) return resolved.error
      if (!await switchNav('nav_love')) return fail('页面未就绪')
      setActiveList(resolved.list.id)
      return ok(`已切换到歌单 ${resolved.list.name}`)
    },
  },
  {
    name: 'play_my_playlist',
    description: '播放“我的列表”里的指定歌单。shuffle=true 时从随机位置开始',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '歌单名称，可以是口语化的部分名称' },
        shuffle: { type: 'boolean' },
      },
      required: ['name'],
    },
    async handler({ name, shuffle }) {
      const resolved = resolvePlaylist(name)
      if ('error' in resolved) return resolved.error
      const { list } = resolved
      const musics = await getListMusics(list.id)
      if (!musics.length) return fail(`歌单 ${list.name} 是空的`)
      if (isRunCancelled()) return fail(CANCELLED_MESSAGE)
      await playList(list.id, shuffle ? Math.floor(Math.random() * musics.length) : 0)
      markPlaybackChanged()
      return ok(`正在播放歌单 ${list.name}`)
    },
  },
  {
    name: 'merge_my_playlists',
    description: '把“我的列表”里的两个或更多歌单合并成一个新歌单，原歌单保持不变。歌曲按 names 的顺序排列，重复的歌只保留一首。names 按用户说的顺序传歌单名，不要自己猜 id',
    parameters: {
      type: 'object',
      properties: {
        names: {
          type: 'array',
          items: { type: 'string' },
          minItems: 2,
          description: '要合并的歌单名称，可以是口语化的部分名称',
        },
        new_name: { type: 'string', description: '新歌单名称，用户没说时不传' },
      },
      required: ['names'],
    },
    async handler({ names, new_name: newName }) {
      if (!Array.isArray(names)) return fail('请提供要合并的歌单名')
      const lists: ListInfo[] = []
      for (const name of names) {
        const resolved = resolvePlaylist(name)
        if ('error' in resolved) return resolved.error
        if (!lists.includes(resolved.list)) lists.push(resolved.list)
      }
      if (lists.length < 2) return fail('至少需要两个不同的歌单才能合并')

      const name = String(newName ?? '').trim().slice(0, MAX_LIST_NAME_LENGTH) || global.i18n.t('list_merge_default_name')
      const listName = getUniqueListName(name)
      const { id, count } = await mergeLists(lists.map(l => l.id), listName)
      if (await switchNav('nav_love')) setActiveList(id)
      return ok(`已把 ${lists.map(l => l.name).join('、')} 合并为歌单 ${listName}，共 ${count} 首`)
    },
  },
]
