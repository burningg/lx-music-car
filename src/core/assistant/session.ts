import type { ListInfoItem as SonglistInfo } from '@/store/search/songlist/state'

/** 对话空闲多久后清空上下文与引用结果 */
export const SESSION_IDLE_TIMEOUT = 2 * 60 * 1000

interface MusicResults {
  list: LX.Music.MusicInfoOnline[]
  time: number
}
interface SonglistResults {
  list: SonglistInfo[]
  time: number
}

let musicResults: MusicResults | null = null
let songlistResults: SonglistResults | null = null
// 工具每改变一次播放状态（暂停、切歌、播放新内容）加一。
// 用计数而不是布尔值：被打断的旧指令和新指令先后读写时互不覆盖，最坏情况只是少恢复一次音乐。
let playbackChangeCount = 0

const isFresh = (time: number) => Date.now() - time <= SESSION_IDLE_TIMEOUT

export const setMusicResults = (list: LX.Music.MusicInfoOnline[]) => {
  musicResults = { list, time: Date.now() }
}
export const setSonglistResults = (list: SonglistInfo[]) => {
  songlistResults = { list, time: Date.now() }
}

/** 序号从 1 开始，与返回给模型的序号一致 */
export const getMusicResult = (index: number): LX.Music.MusicInfoOnline | null => {
  if (!musicResults || !isFresh(musicResults.time)) return null
  return musicResults.list[index - 1] ?? null
}
export const getSonglistResult = (index: number): SonglistInfo | null => {
  if (!songlistResults || !isFresh(songlistResults.time)) return null
  return songlistResults.list[index - 1] ?? null
}
interface PlaylistSongs {
  listId: string
  list: LX.Music.MusicInfo[]
  time: number
}
// 最近一次读给模型的歌单歌曲，模型按序号挑歌时从这里取，避免歌单之后变动导致对不上
let playlistSongs: PlaylistSongs | null = null
export const setPlaylistSongs = (listId: string, list: LX.Music.MusicInfo[]) => {
  playlistSongs = { listId, list, time: Date.now() }
}
export const getPlaylistSongs = (): PlaylistSongs | null => {
  if (!playlistSongs || !isFresh(playlistSongs.time)) return null
  return playlistSongs
}
export const hasMusicResults = () => !!musicResults && isFresh(musicResults.time) && musicResults.list.length > 0

// 当前指令的中止信号。工具在异步操作（搜索、拉歌单）之后、改变播放之前检查它，
// 被新指令打断的旧指令不会在新一轮录音时开始播放。
let runSignal: AbortSignal | null = null
export const setRunSignal = (signal: AbortSignal) => {
  runSignal = signal
}
export const isRunCancelled = () => runSignal?.aborted ?? false
export const CANCELLED_MESSAGE = '已取消'

export const markPlaybackChanged = () => {
  playbackChangeCount++
}
export const getPlaybackChangeCount = () => playbackChangeCount

export const clearSession = () => {
  musicResults = null
  songlistResults = null
  playlistSongs = null
}
