import { useRef, forwardRef, useImperativeHandle, useMemo, useCallback, useEffect } from 'react'
import { View } from 'react-native'
import List, { type ListProps, type ListType, type Status } from './List'
import ListMenu, { type ListMenuType, type SelectInfo } from './ListMenu'
import ListMusicMultiAdd, { type MusicMultiAddModalType as ListAddMultiType } from '@/components/MusicMultiAddModal'
import ListMusicAdd, { type MusicAddModalType as ListMusicAddType } from '@/components/MusicAddModal'
import { MultiSelectBar, type MultiSelectBarAction, type MultiSelectBarType, type SelectMode } from '@/components/car'
import { clearMusicUrl, handleDislikeMusic, handlePlay, handlePlayLater, handleShare, handleShowMusicSourceDetail } from './listAction'
import { createStyle } from '@/utils/tools'
import settingState from '@/store/setting/state'
import { useI18n } from '@/lang'
export interface OnlineListProps {
  trackRowSize?: ListProps['trackRowSize']
  onRefresh: ListProps['onRefresh']
  onLoadMore: ListProps['onLoadMore']
  onPlayList?: ListProps['onPlayList']
  playListOnPress?: ListProps['playListOnPress']
  progressViewOffset?: ListProps['progressViewOffset']
  ListHeaderComponent?: ListProps['ListHeaderComponent']
  contentInsetBottom?: number
}
export interface OnlineListType {
  setList: (list: LX.Music.MusicInfoOnline[], isAppend?: boolean, showSource?: boolean) => void
  setStatus: (val: Status) => void
}
export default forwardRef<OnlineListType, OnlineListProps>(({
  onRefresh,
  onLoadMore,
  onPlayList,
  playListOnPress,
  progressViewOffset,
  ListHeaderComponent,
  contentInsetBottom,
  trackRowSize,
}, ref) => {
  const t = useI18n()
  const listRef = useRef<ListType>(null)
  const multiSelectBarRef = useRef<MultiSelectBarType>(null)
  const listMusicAddRef = useRef<ListMusicAddType>(null)
  const listMusicMultiAddRef = useRef<ListAddMultiType>(null)
  const listMenuRef = useRef<ListMenuType>(null)
  const isMultiSelectRef = useRef(false)
  useImperativeHandle(ref, () => ({
    setList(list, isAppend = false, showSource = false) {
      listRef.current?.setList(list, isAppend, showSource)
      multiSelectBarRef.current?.setIsSelectAll(false)
    },
    setStatus(val) {
      listRef.current?.setStatus(val)
    },
  }))

  // 离开页面时复位多选状态，避免迷你播放条一直隐藏
  useEffect(() => () => {
    if (isMultiSelectRef.current) global.app_event.listMultiSelectChanged(false)
  }, [])

  const hancelMultiSelect = useCallback(() => {
    isMultiSelectRef.current = true
    global.app_event.listMultiSelectChanged(true)
    multiSelectBarRef.current?.show()
    listRef.current?.setIsMultiSelectMode(true)
  }, [])
  const hancelSwitchSelectMode = useCallback((mode: SelectMode) => {
    multiSelectBarRef.current?.setSwitchMode(mode)
    listRef.current?.setSelectMode(mode)
  }, [])
  const hancelExitSelect = useCallback(() => {
    if (!isMultiSelectRef.current) return
    isMultiSelectRef.current = false
    global.app_event.listMultiSelectChanged(false)
    multiSelectBarRef.current?.exitSelectMode()
    listRef.current?.setIsMultiSelectMode(false)
  }, [])
  const showMenu = (musicInfo: LX.Music.MusicInfoOnline, index: number) => {
    listMenuRef.current?.show({
      musicInfo,
      index,
      single: false,
      selectedList: listRef.current!.getSelectedList(),
    })
  }
  const handleAddMusic = (info: SelectInfo) => {
    if (info.selectedList.length) {
      listMusicMultiAddRef.current?.show({ selectedList: info.selectedList, listId: '', isMove: false })
    } else {
      listMusicAddRef.current?.show({ musicInfo: info.musicInfo, listId: '', isMove: false })
    }
  }

  const bulkActions = useMemo<MultiSelectBarAction[]>(() => {
    const getSelected = () => listRef.current?.getSelectedList() ?? []
    return [
      {
        icon: 'lucide-list-start',
        label: t('play_later'),
        onPress() {
          const selected = getSelected()
          if (!selected.length) return
          handlePlayLater(selected[0], selected, hancelExitSelect)
        },
      },
      {
        icon: 'lucide-folder-plus',
        label: t('add_to'),
        onPress() {
          const selected = getSelected()
          if (!selected.length) return
          listMusicMultiAddRef.current?.show({ selectedList: selected, listId: '', isMove: false })
        },
      },
      { icon: 'lucide-x', label: t('list_select_cancel'), onPress: hancelExitSelect },
    ]
  }, [t, hancelExitSelect])

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }}>
        <List
          ref={listRef}
          onShowMenu={showMenu}
          onMuiltSelectMode={hancelMultiSelect}
          onSelectAll={isAll => multiSelectBarRef.current?.setIsSelectAll(isAll)}
          onRefresh={onRefresh}
          onLoadMore={onLoadMore}
          onPlayList={onPlayList}
          playListOnPress={playListOnPress}
          progressViewOffset={progressViewOffset}
          ListHeaderComponent={ListHeaderComponent}
          trackRowSize={trackRowSize}
          contentInsetBottom={contentInsetBottom}
        />
        <MultiSelectBar
          ref={multiSelectBarRef}
          onSwitchMode={hancelSwitchSelectMode}
          onSelectAll={isAll => listRef.current?.selectAll(isAll)}
          actions={bulkActions}
        />
      </View>
      <ListMusicAdd ref={listMusicAddRef} onAdded={hancelExitSelect} />
      <ListMusicMultiAdd ref={listMusicMultiAddRef} onAdded={hancelExitSelect} />
      <ListMenu
        ref={listMenuRef}
        onPlay={info => {
          if ((playListOnPress ?? settingState.setting['list.isClickPlayList']) && onPlayList != null) {
            onPlayList(info.index)
          } else {
            handlePlay(info.musicInfo)
          }
        }}
        onPlayLater={info => { hancelExitSelect(); handlePlayLater(info.musicInfo, info.selectedList, hancelExitSelect) }}
        onCopyName={info => { handleShare(info.musicInfo) }}
        onAdd={handleAddMusic}
        onMusicSourceDetail={info => { void handleShowMusicSourceDetail(info.musicInfo) }}
        onRemoveCache={info => { void clearMusicUrl(info.musicInfo) }}
        onDislikeMusic={info => { void handleDislikeMusic(info.musicInfo) }}
      />
    </View>
  )
})
const styles = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
})
