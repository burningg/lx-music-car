import { createList, setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { getListDetail, getListDetailAll } from '@/core/songlist'
import { LIST_IDS } from '@/config/constant'
import listState from '@/store/list/state'
import syncSourceList from '@/core/syncSourceList'
import { confirmDialog, toMD5, toast } from '@/utils/tools'
import { type ListInfoItem, type Source } from '@/store/songlist/state'

const getListId = (id: string, source: LX.OnlineSource) => `${source}__${id}`

export const handlePlay = async(id: string, source: Source, list?: LX.Music.MusicInfoOnline[], index = 0, info?: ListInfoItem) => {
  const listId = getListId(id, source)
  const songlistInfo = info ? { ...info, id, source } : undefined
  let isPlayingList = false
  // console.log(list)
  if (!list?.length) list = (await getListDetail(id, source, 1)).list
  if (list?.length) {
    await setTempList(listId, [...list], songlistInfo)
    void playList(LIST_IDS.TEMP, index)
    isPlayingList = true
  }
  const fullList = await getListDetailAll(source, id)
  if (!fullList.length) return
  if (isPlayingList) {
    if (listState.tempListMeta.id == listId) {
      await setTempList(listId, [...fullList], songlistInfo)
    }
  } else {
    await setTempList(listId, [...fullList], songlistInfo)
    void playList(LIST_IDS.TEMP, index)
  }
}

/** 已收藏到“我的列表”的同一在线歌单 */
export const getCollectedList = (id: string, source: Source) => listState.userList.find(l => l.source == source && l.sourceListId == id)

/** 把在线歌单保存为“我的列表”里的歌单，不做重复检查和提示。list 不传时拉取完整歌单 */
export const collectSonglist = async(id: string, source: Source, name: string, list?: LX.Music.MusicInfoOnline[]) => {
  list ??= await getListDetailAll(source, id)
  await createList({
    name,
    id: `${source}_${toMD5(getListId(id, source))}`,
    list,
    source,
    sourceListId: id,
  })
  return list
}

export const handleCollect = async(id: string, source: Source, name: string) => {
  const targetList = getCollectedList(id, source)
  if (targetList) {
    const confirm = await confirmDialog({
      message: global.i18n.t('duplicate_list_tip', { name: targetList.name }),
      cancelButtonText: global.i18n.t('list_import_part_button_cancel'),
      confirmButtonText: global.i18n.t('confirm_button_text'),
    })
    if (!confirm) return
    void syncSourceList(targetList)
    return
  }

  await collectSonglist(id, source, name)
  toast(global.i18n.t('collect_success'))
}
