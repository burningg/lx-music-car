import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import { View } from 'react-native'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import CheckBox from '@/components/common/CheckBox'
import Input from '@/components/common/Input'
import Text from '@/components/common/Text'
import { createUserList, getListMusics, overwriteListMusics } from '@/core/list'
import { confirmDialog, createStyle, toast } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import listState from '@/store/list/state'
import { log } from '@/utils/log'

/** 按列表顺序拼接歌曲，同一首歌（相同 id）只保留第一次出现的位置 */
export const mergeMusicLists = (lists: LX.Music.MusicInfo[][]): LX.Music.MusicInfo[] => {
  const ids = new Set<string>()
  const result: LX.Music.MusicInfo[] = []
  for (const list of lists) {
    for (const musicInfo of list) {
      if (ids.has(musicInfo.id)) continue
      ids.add(musicInfo.id)
      result.push(musicInfo)
    }
  }
  return result
}

/** 合并后新建一个列表，原列表保持不变 */
const handleMerge = async(listIds: string[], name: string) => {
  const musics = mergeMusicLists(await Promise.all(listIds.map(async id => getListMusics(id))))
  const id = `userlist_${Date.now()}`
  await createUserList(listState.userList.length, [{ id, name, locationUpdateTime: null }])
  await overwriteListMusics(id, musics)
  return musics.length
}

export interface ListMergeType {
  /** listInfo：打开菜单的那个列表，默认勾选 */
  show: (listInfo?: LX.List.MyListInfo) => void
}

export default forwardRef<ListMergeType, {}>((props, ref) => {
  const theme = useTheme()
  const t = useI18n()
  const alertRef = useRef<ConfirmAlertType>(null)
  const [visible, setVisible] = useState(false)
  const [lists, setLists] = useState<LX.List.MyListInfo[]>([])
  // 勾选顺序就是合并后歌曲的先后顺序
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [name, setName] = useState('')
  const mergingRef = useRef(false)

  const handleShow = (listInfo?: LX.List.MyListInfo) => {
    setLists([...listState.allList])
    setSelectedIds(listInfo ? [listInfo.id] : [])
    setName('')
    requestAnimationFrame(() => {
      alertRef.current?.setVisible(true)
    })
  }

  useImperativeHandle(ref, () => ({
    show(listInfo) {
      if (visible) handleShow(listInfo)
      else {
        setVisible(true)
        requestAnimationFrame(() => {
          handleShow(listInfo)
        })
      }
    },
  }))

  const toggle = (id: string, check: boolean) => {
    setSelectedIds(ids => check
      ? (ids.includes(id) ? ids : [...ids, id])
      : ids.filter(i => i != id))
  }

  const handleConfirm = () => {
    if (mergingRef.current) return
    const ids = selectedIds.filter(id => listState.allList.some(l => l.id == id))
    if (ids.length < 2) {
      toast(t('list_merge_select_tip'))
      return
    }
    let listName = name.trim() || t('list_merge_default_name')
    if (listName.length > 100) listName = listName.substring(0, 100)
    alertRef.current?.setVisible(false)
    void (listState.userList.some(l => l.name == listName) ? confirmDialog({
      message: t('list_duplicate_tip'),
    }) : Promise.resolve(true)).then(async confirmed => {
      if (!confirmed) return
      mergingRef.current = true
      try {
        const num = await handleMerge(ids, listName)
        toast(t('list_merge_success', { name: listName, num }))
      } catch (err: any) {
        log.error(err?.stack ?? err)
        toast(t('list_merge_failed'))
      } finally {
        mergingRef.current = false
      }
    })
  }

  return (
    visible
      ? <ConfirmAlert ref={alertRef} onConfirm={handleConfirm} confirmText={t('list_merge')}>
          <View style={styles.content}>
            <Text style={styles.label}>{t('list_merge_title')}</Text>
            <Input
              placeholder={t('list_merge_default_name')}
              value={name}
              onChangeText={setName}
              style={{ ...styles.input, backgroundColor: theme['c-primary-input-background'] }}
            />
            <Text style={styles.label} size={13} color={theme['c-font-label']}>{t('list_merge_select_tip')}</Text>
            {lists.map(list => {
              const order = selectedIds.indexOf(list.id)
              return (
                <CheckBox
                  key={list.id}
                  check={order > -1}
                  label={order > -1 ? `${order + 1}. ${list.name}` : list.name}
                  onChange={check => { toggle(list.id, check) }}
                  marginBottom={6}
                />
              )
            })}
          </View>
        </ConfirmAlert>
      : null
  )
})

const styles = createStyle({
  content: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
  },
  label: {
    marginTop: 5,
    marginBottom: 8,
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 290,
    borderRadius: 4,
  },
})
