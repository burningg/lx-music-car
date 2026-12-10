import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import InputDialog from '@/components/car/InputDialog'
import { toast } from '@/utils/tools'
import { mkdir } from '@/utils/fs'
import { useI18n } from '@/lang'
import type { PathItem } from './ListItem'
const filterFileName = /[\\/:*?#"<>|]/

export interface NewFolderType {
  show: (path: string) => void
}
export default forwardRef<NewFolderType, { onRefreshDir: (dir: string) => Promise<PathItem[]> }>(({ onRefreshDir }, ref) => {
  const t = useI18n()
  const [visible, setVisible] = useState(false)
  const [name, setName] = useState('')
  const pathRef = useRef<string>('')

  useImperativeHandle(ref, () => ({
    show(path) {
      pathRef.current = path
      setName('')
      setVisible(true)
    },
  }))

  const handleConfirm = () => {
    const text = name.trim()
    if (!text) return
    if (filterFileName.test(text)) {
      toast(t('create_new_folder_error_tip'), 'long')
      return
    }
    setVisible(false)
    const dir = pathRef.current
    mkdir(`${dir}/${text}`).then(() => {
      void onRefreshDir(dir).then((list) => {
        const target = list.find(item => item.name == text)
        if (target) void onRefreshDir(target.path)
      })
    }).catch((err: any) => {
      toast('Create failed: ' + (err.message as string))
    })
  }

  return (
    <InputDialog
      visible={visible}
      title={t('create_new_folder')}
      icon="lucide-folder-plus"
      value={name}
      onChangeText={setName}
      placeholder={t('create_new_folder_tip')}
      cancelText={t('cancel')}
      confirmText={t('confirm')}
      onCancel={() => { setVisible(false) }}
      onConfirm={handleConfirm}
    />
  )
})
