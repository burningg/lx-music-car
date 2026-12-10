import { useImperativeHandle, forwardRef, useState, useRef } from 'react'
import InputDialog from '@/components/car/InputDialog'
import { createUserList, updateUserList } from '@/core/list'
import { confirmDialog } from '@/utils/tools'
import { useI18n } from '@/lang'
import listState from '@/store/list/state'

export interface ListNameEditType {
  showCreate: (position: number) => void
  show: (listInfo: LX.List.UserListInfo) => void
}

const MAX_NAME_LENGTH = 100

export default forwardRef<ListNameEditType, {}>((props, ref) => {
  const t = useI18n()
  const [visible, setVisible] = useState(false)
  const [name, setName] = useState('')
  /** 新建时插入的位置；重命名时为 null */
  const createPositionRef = useRef<number | null>(null)
  const renameListRef = useRef<LX.List.UserListInfo | null>(null)
  const isRename = renameListRef.current != null

  useImperativeHandle(ref, () => ({
    showCreate(position) {
      createPositionRef.current = position
      renameListRef.current = null
      setName('')
      setVisible(true)
    },
    show(listInfo) {
      createPositionRef.current = null
      renameListRef.current = listInfo
      setName(listInfo.name ?? '')
      setVisible(true)
    },
  }))

  const handleConfirm = () => {
    let listName = name.trim()
    if (!listName) return
    if (listName.length > MAX_NAME_LENGTH) listName = listName.substring(0, MAX_NAME_LENGTH)
    setVisible(false)
    const renameList = renameListRef.current
    if (renameList) {
      void updateUserList([{ ...renameList, name: listName }])
      return
    }
    const position = createPositionRef.current ?? 0
    void (listState.userList.some(l => l.name == listName) ? confirmDialog({
      message: t('list_duplicate_tip'),
    }) : Promise.resolve(true)).then(confirmed => {
      if (!confirmed) return
      const now = Date.now()
      void createUserList(position, [{ id: `userlist_${now}`, name: listName, locationUpdateTime: now }])
    })
  }

  return (
    <InputDialog
      visible={visible}
      title={t(isRename ? 'list_rename_title' : 'list_create')}
      icon={isRename ? 'lucide-copy' : 'lucide-plus'}
      value={name}
      onChangeText={setName}
      placeholder={t('list_create_input_placeholder')}
      cancelText={t('cancel')}
      confirmText={t('confirm')}
      onCancel={() => { setVisible(false) }}
      onConfirm={handleConfirm}
    />
  )
})
