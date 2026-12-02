import type { ListInfoItem as SonglistInfo } from '@/store/search/songlist/state'

/** 对话空闲多久后清空上下文与引用结果 */
export const SESSION_IDLE_TIMEOUT = 2 * 60 * 1000

interface MusicResults {
  keyword: string
  list: LX.Music.MusicInfoOnline[]
  time: number
}
interface SonglistResults {
  keyword: string
  list: SonglistInfo[]
  time: number
}

let musicResults: MusicResults | null = null
let songlistResults: SonglistResults | null = null
// 本轮对话中是否改变了播放状态（暂停、切歌、播放新内容）。语音识别前被暂停的歌曲只在未改变时才恢复。
let playbackChanged = false

const isFresh = (time: number) => Date.now() - time <= SESSION_IDLE_TIMEOUT

export const setMusicResults = (keyword: string, list: LX.Music.MusicInfoOnline[]) => {
  musicResults = { keyword, list, time: Date.now() }
}
export const setSonglistResults = (keyword: string, list: SonglistInfo[]) => {
  songlistResults = { keyword, list, time: Date.now() }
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
export const hasMusicResults = () => !!musicResults && isFresh(musicResults.time) && musicResults.list.length > 0

export const markPlaybackChanged = () => {
  playbackChanged = true
}
export const resetPlaybackChanged = () => {
  playbackChanged = false
}
export const isPlaybackChanged = () => playbackChanged

export const clearSession = () => {
  musicResults = null
  songlistResults = null
}
