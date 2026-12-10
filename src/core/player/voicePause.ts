import TrackPlayer, { State } from 'react-native-track-player'
import { isInitialized } from '@/plugins/player'
import playerState from '@/store/player/state'

/**
 * 语音识别前暂停正在播放的音乐。
 * 返回的函数只恢复这次暂停的那首歌；没暂停任何内容（或会话已失效）时返回 undefined。
 * 搜索页语音输入和语音助手共用。
 */
export const pauseForVoice = async(isCurrent: () => boolean): Promise<(() => Promise<void>) | undefined> => {
  if (!isInitialized()) return
  // 读原生状态：界面 store 里的播放事件可能比 pause/play 滞后
  const playbackState = await TrackPlayer.getState()
  if (!isCurrent()) return
  // Buffering 表示 playWhenReady=true；Connecting 在本播放器里是暂停中的缓冲
  if (playbackState != State.Playing && playbackState != State.Buffering) return
  const playback = playerState.playMusicInfo
  await TrackPlayer.pause()

  return async() => {
    // 只恢复本次暂停的歌曲，不恢复已被替换的歌曲或已停止的播放器
    if (!playback || playback !== playerState.playMusicInfo || !isInitialized() || global.lx.isPlayedStop) return
    const playbackState = await TrackPlayer.getState()
    if (playback === playerState.playMusicInfo && isInitialized() && !global.lx.isPlayedStop &&
      (playbackState == State.Paused || playbackState == State.Connecting)) {
      await TrackPlayer.play()
    }
  }
}
