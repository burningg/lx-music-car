import { memo, useEffect, useState } from 'react'
import { View, AppState } from 'react-native'
import { screenkeepAwake, screenUnkeepAwake } from '@/utils/nativeModules/utils'
import { AmbientBackground, CarShell } from '@/components/car'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'
import PageContent from '@/components/PageContent'
import commonState, { type InitState as CommonState } from '@/store/common/state'
import { px } from '@/utils/pixelRatio'
import useWindowSize from '@/utils/hooks/useWindowSize'

import Cover from './Cover'
import Meta from './Meta'
import ProgressRow from './ProgressRow'
import Transport from './Transport'
import Secondary from './Secondary'
import Lyric from './Lyric'
import LyricHeader from './LyricHeader'
import Queue from './Queue'

// SPRSH：1920×1080，464px 信息栏（lAYoo：432px 封面 + 歌曲信息，底部对齐），104px 栏距；歌词区增加右侧和底部留白。
export default memo(({ componentId }: { componentId: string }) => {
  useWindowSize()
  const [lyricsVisible, setLyricsVisible] = useState(true)
  const [queueVisible, setQueueVisible] = useState(false)
  useEffect(() => {
    setComponentId(COMPONENT_IDS.playDetail, componentId)
    screenkeepAwake()
    const appstateListener = AppState.addEventListener('change', (state) => {
      switch (state) {
        case 'active':
          if (!commonState.componentIds.comment) screenkeepAwake()
          break
        case 'background':
          screenUnkeepAwake()
          break
      }
    })

    const handleComponentIdsChange = (ids: CommonState['componentIds']) => {
      if (ids.comment) screenUnkeepAwake()
      else if (AppState.currentState == 'active') screenkeepAwake()
    }

    global.state_event.on('componentIdsUpdated', handleComponentIdsChange)

    return () => {
      global.state_event.off('componentIdsUpdated', handleComponentIdsChange)
      appstateListener.remove()
      screenUnkeepAwake()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleLyrics = () => {
    setLyricsVisible(!lyricsVisible)
  }

  return (
    <PageContent>
      <CarShell componentId={componentId} activeId="now" background={<AmbientBackground />}>
        <View style={{ flex: 1, paddingTop: px(48), paddingHorizontal: px(72), paddingBottom: px(44), gap: px(32) }}>
          <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', alignItems: 'center', justifyContent: lyricsVisible ? 'flex-start' : 'center', gap: px(104) }}>
            <View style={{ width: px(464), flexShrink: 0, alignSelf: 'stretch', justifyContent: 'flex-end', paddingBottom: px(4), gap: px(24) }}>
              <Cover componentId={componentId} />
              <Meta componentId={componentId} />
            </View>
            {lyricsVisible ? (
              <View style={{
                flex: 1,
                minWidth: 0,
                // 64px 标题 + 40px 间距 + 485.2px 六行正文 + 56px 底部留白。
                height: px(645.2),
                maxHeight: '100%',
                gap: px(40),
                paddingBottom: px(56),
              }}>
                <LyricHeader />
                <View style={{ flex: 1, minHeight: 0, paddingRight: px(64) }}>
                  <Lyric />
                </View>
              </View>
            ) : null}
          </View>
          <View style={{ gap: px(20) }}>
            <ProgressRow />
            <View style={{ height: px(112), flexDirection: 'row', alignItems: 'center', gap: px(16) }}>
              {/* a8QV2：设计稿的音频输出区域为空，与右侧等分宽度，使播放组严格居中。 */}
              <View style={{ flex: 1, minWidth: 0, height: px(88) }} />
              <Transport />
              <Secondary lyricsVisible={lyricsVisible} onToggleLyrics={toggleLyrics} onQueue={() => { setQueueVisible(true) }} />
            </View>
          </View>
        </View>
        {queueVisible ? <Queue onClose={() => { setQueueVisible(false) }} /> : null}
      </CarShell>
    </PageContent>
  )
})
