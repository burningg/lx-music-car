import { COMPONENT_IDS, LIST_IDS } from '@/config/constant'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { search as searchMusic } from '@/core/search/music'
import { search as searchSonglist } from '@/core/search/songlist'
import { setSearchText, setSearchType } from '@/core/search/search'
import { getListDetail, getListDetailAll } from '@/core/songlist'
import { handlePlay } from '@/components/OnlineList/listAction'
import { collectSonglist, getCollectedList } from '@/screens/SonglistDetail/listAction'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import listState from '@/store/list/state'
import playerState from '@/store/player/state'
import songlistState from '@/store/songlist/state'
import searchMusicState, { type Source as MusicSource } from '@/store/search/music/state'
import searchSonglistState, { type ListInfoItem as SonglistInfo, type Source as SonglistSource } from '@/store/search/songlist/state'
import { getSearchSetting, saveSearchSetting } from '@/utils/data'
import { CANCELLED_MESSAGE, getMusicResult, getSonglistResult, isRunCancelled, markPlaybackChanged, setMusicResults, setSonglistResults } from '../session'
import { backToHome, switchNav } from './navigation'
import { fail, ok, toIndex, type AssistantTool, type ToolResult } from './types'

const SOURCE_HINT = '音源代码：kw=酷我, kg=酷狗, tx=QQ音乐, wy=网易云, mg=咪咕, all=全部。不确定时不要传'

/** 模型给的音源不在支持列表里时，回落到搜索页当前使用的音源 */
const resolveSource = async<T extends string>(source: unknown, sources: readonly T[]): Promise<T> => {
  if (typeof source == 'string' && (sources as readonly string[]).includes(source)) return source as T
  const current = (await getSearchSetting()).source as string
  if ((sources as readonly string[]).includes(current)) return current as T
  return sources.includes('kw' as T) ? 'kw' as T : sources[0]
}

/** 让搜索页界面跟上：先写入持久化设置和搜索词（页面尚未挂载时靠它们初始化），再发事件（页面已挂载时靠它刷新） */
const syncSearchPage = async(keyword: string, type: 'music' | 'songlist', source: string) => {
  await saveSearchSetting({ type, source: source as LX.OnlineSource | 'all' })
  setSearchType(type)
  setSearchText(keyword)
  if (!await switchNav('nav_search')) throw new Error('页面未就绪')
  global.app_event.assistantSearch(keyword, type, source)
}

const formatMusic = (list: LX.Music.MusicInfoOnline[]) => list.map((m, i) => ({ index: i + 1, name: m.name, singer: m.singer }))

/** 播放在线歌单：先用第一页开始播放，后台补全；shuffle 时等完整列表再从随机位置开始 */
const playOnlineSonglist = async(info: SonglistInfo, shuffle: boolean): Promise<ToolResult> => {
  const listId = `${info.source}__${info.id}`
  const first = await getListDetail(info.id, info.source, 1)
  if (!first.list.length) return fail('歌单是空的')
  let list = first.list
  let startIndex = 0
  if (shuffle) {
    // 随机起点需要完整列表；这是用户明确要求的，多等一会儿
    list = await getListDetailAll(info.source, info.id)
    startIndex = Math.floor(Math.random() * list.length)
  }
  if (isRunCancelled()) return fail(CANCELLED_MESSAGE)
  await setTempList(listId, [...list], { ...info })
  void playList(LIST_IDS.TEMP, startIndex)
  markPlaybackChanged()
  if (!shuffle && first.total > list.length) {
    // 期间用户若切换了队列则不覆盖
    void getListDetailAll(info.source, info.id).then(async(full) => {
      if (full.length && listState.tempListMeta.id == listId) await setTempList(listId, [...full], { ...info })
    }).catch((err: Error) => { console.log('[assistant] load full songlist failed:', err.message) })
  }
  return ok(`正在播放歌单 ${info.name}`)
}

export const searchTools: AssistantTool[] = [
  {
    name: 'search_music',
    description: '按关键词（歌名、歌手）搜索歌曲，并在搜索页展示结果。返回前 5 条，序号从 1 开始。autoplay=true 时直接播放第 1 首',
    parameters: {
      type: 'object',
      properties: {
        keyword: { type: 'string', description: '搜索关键词，如“周杰伦 晴天”' },
        source: { type: 'string', description: SOURCE_HINT },
        autoplay: { type: 'boolean', description: '用户明确要求播放某首歌时设为 true；只是要搜索或查看时不传' },
      },
      required: ['keyword'],
    },
    async handler({ keyword, source, autoplay }) {
      const text = String(keyword ?? '').trim()
      if (!text) return fail('关键词为空')
      const sourceId = await resolveSource<MusicSource>(source, searchMusicState.sources)
      const list = await searchMusic(text, 1, sourceId)
      if (!list.length) return fail(`没有找到“${text}”`)
      setMusicResults(list)
      await syncSearchPage(text, 'music', sourceId)
      if (autoplay) {
        if (isRunCancelled()) return fail(CANCELLED_MESSAGE)
        handlePlay(list[0])
        markPlaybackChanged()
        return ok(`正在播放 ${list[0].name} - ${list[0].singer}`, formatMusic(list.slice(0, 1)))
      }
      return ok(`找到 ${list.length} 首`, formatMusic(list))
    },
  },
  {
    name: 'play_search_result',
    description: '播放最近一次歌曲搜索结果中的第 index 首（序号从 1 开始）。用户说“播放第二首”“这首”时使用',
    parameters: {
      type: 'object',
      properties: {
        index: { type: 'integer', minimum: 1 },
      },
      required: ['index'],
    },
    async handler({ index }) {
      const n = toIndex(index)
      if (!(n >= 1)) return fail('序号无效')
      const info = getMusicResult(n)
      if (!info) return fail('没有对应的搜索结果，请先搜索')
      handlePlay(info)
      markPlaybackChanged()
      return ok(`正在播放 ${info.name} - ${info.singer}`)
    },
  },
  {
    name: 'search_songlist',
    description: '按关键词（风格、场景、歌手等）搜索在线歌单，并在搜索页展示结果。返回前 5 个，序号从 1 开始。autoplay=true 时直接播放第 1 个歌单',
    parameters: {
      type: 'object',
      properties: {
        keyword: { type: 'string', description: '搜索关键词，如“跑步”“粤语经典”' },
        source: { type: 'string', description: SOURCE_HINT },
        autoplay: { type: 'boolean', description: '用户明确要求播放某类歌单时设为 true；只是要搜索或查看时不传' },
        shuffle: { type: 'boolean', description: 'autoplay 时从随机位置开始' },
      },
      required: ['keyword'],
    },
    async handler({ keyword, source, autoplay, shuffle }) {
      const text = String(keyword ?? '').trim()
      if (!text) return fail('关键词为空')
      const sourceId = await resolveSource<SonglistSource>(source, searchSonglistState.sources)
      const list = await searchSonglist(text, 1, sourceId)
      if (!list.length) return fail(`没有找到歌单“${text}”`)
      setSonglistResults(list)
      await syncSearchPage(text, 'songlist', sourceId)
      if (autoplay) return playOnlineSonglist(list[0], !!shuffle)
      return ok(`找到 ${list.length} 个歌单`, list.map((l, i) => ({ index: i + 1, name: l.name, author: l.author })))
    },
  },
  {
    name: 'open_songlist',
    description: '打开最近一次歌单搜索结果中的第 index 个歌单详情页（序号从 1 开始）',
    parameters: {
      type: 'object',
      properties: {
        index: { type: 'integer', minimum: 1 },
      },
      required: ['index'],
    },
    async handler({ index }) {
      const info = getSonglistResult(toIndex(index))
      if (!info) return fail('没有对应的歌单，请先搜索歌单')
      if (!await backToHome()) return fail('页面未就绪')
      navigations.pushSonglistDetailScreen(commonState.componentIds[COMPONENT_IDS.home]!, info)
      return ok(`已打开歌单 ${info.name}`)
    },
  },
  {
    name: 'play_songlist',
    description: '播放最近一次歌单搜索结果中的第 index 个歌单（序号从 1 开始）。shuffle=true 时从随机位置开始',
    parameters: {
      type: 'object',
      properties: {
        index: { type: 'integer', minimum: 1 },
        shuffle: { type: 'boolean' },
      },
      required: ['index'],
    },
    async handler({ index, shuffle }) {
      const info = getSonglistResult(toIndex(index))
      if (!info) return fail('没有对应的歌单，请先搜索歌单')
      return playOnlineSonglist(info, !!shuffle)
    },
  },
  {
    name: 'collect_songlist',
    description: '把在线歌单收藏到“我的列表”（收藏整个歌单，不是单曲）。传 index 时收藏最近一次歌单搜索结果中的第 index 个；不传时收藏当前打开的歌单详情页，或正在播放的歌单',
    parameters: {
      type: 'object',
      properties: {
        index: { type: 'integer', minimum: 1, description: '歌单搜索结果序号，从 1 开始。用户指的是当前歌单时不传' },
      },
    },
    async handler({ index }) {
      let target: { id: string, source: LX.OnlineSource, name: string } | null = null
      if (index != null) {
        const info = getSonglistResult(toIndex(index))
        if (!info) return fail('没有对应的歌单，请先搜索歌单')
        target = { id: info.id, source: info.source, name: info.name }
      } else if (commonState.componentIds[COMPONENT_IDS.songlistDetail]) {
        const detail = songlistState.listDetailInfo
        if (!detail.id || !detail.info.name) return fail('歌单还在加载，请稍后再试')
        target = { id: detail.id, source: detail.source, name: detail.info.name }
      } else if (playerState.playMusicInfo.listId == LIST_IDS.TEMP && listState.tempListMeta.songlistInfo) {
        const info = listState.tempListMeta.songlistInfo
        target = { id: info.id, source: info.source, name: info.name }
      }
      if (!target) return fail('没有可收藏的歌单，请先搜索或打开歌单')

      const collected = getCollectedList(target.id, target.source)
      if (collected) return ok(`歌单 ${collected.name} 已在我的列表`)
      const list = await getListDetailAll(target.source, target.id)
      if (!list.length) return fail('歌单是空的')
      await collectSonglist(target.id, target.source, target.name, list)
      return ok(`已收藏歌单 ${target.name}`)
    },
  },
]
