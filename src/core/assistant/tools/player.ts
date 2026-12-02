import { collectMusic, pause, play, playNext, playPrev, stop, togglePlay } from '@/core/player/player'
import playerState from '@/store/player/state'
import { markPlaybackChanged } from '../session'
import { fail, ok, type AssistantTool } from './types'

/** 当前歌曲（歌名、歌手）。没有歌曲时返回 null */
export const getCurrentSong = (): { name: string, singer: string } | null => {
  const { name, singer } = playerState.musicInfo
  if (name) return { name, singer }
  const info = playerState.playMusicInfo.musicInfo
  if (!info) return null
  const music = 'progress' in info ? info.metadata.musicInfo : info
  return { name: music.name, singer: music.singer }
}

export const playerTools: AssistantTool[] = [
  {
    name: 'playback_control',
    description: '控制播放：播放、暂停、切换播放/暂停、下一首、上一首、停止',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['play', 'pause', 'toggle', 'next', 'prev', 'stop'] },
      },
      required: ['action'],
    },
    async handler({ action }) {
      const hasMusic = !!playerState.playMusicInfo.musicInfo
      switch (action) {
        case 'play':
          if (!hasMusic) return fail('没有可播放的歌曲')
          global.lx.isPlayedStop &&= false
          play()
          markPlaybackChanged()
          return ok('已播放')
        case 'pause':
          await pause()
          markPlaybackChanged()
          return ok('已暂停')
        case 'toggle':
          if (!hasMusic) return fail('没有可播放的歌曲')
          togglePlay()
          markPlaybackChanged()
          return ok('已切换播放状态')
        case 'next':
          if (!hasMusic) return fail('没有可播放的歌曲')
          await playNext()
          markPlaybackChanged()
          return ok('已切到下一首')
        case 'prev':
          if (!hasMusic) return fail('没有可播放的歌曲')
          await playPrev()
          markPlaybackChanged()
          return ok('已切到上一首')
        case 'stop':
          await stop()
          markPlaybackChanged()
          return ok('已停止播放')
        default:
          return fail('未知操作')
      }
    },
  },
  {
    name: 'get_now_playing',
    description: '获取当前正在播放的歌曲名和歌手',
    parameters: { type: 'object', properties: {} },
    async handler() {
      const song = getCurrentSong()
      if (!song) return ok('当前没有在播放')
      return ok(`${song.name} - ${song.singer}`, { name: song.name, singer: song.singer, playing: playerState.isPlay })
    },
  },
  {
    name: 'collect_current',
    description: '把当前播放的歌曲加入我的收藏',
    parameters: { type: 'object', properties: {} },
    async handler() {
      const song = getCurrentSong()
      if (!song) return fail('当前没有在播放')
      collectMusic()
      return ok(`已收藏 ${song.name}`)
    },
  },
]
