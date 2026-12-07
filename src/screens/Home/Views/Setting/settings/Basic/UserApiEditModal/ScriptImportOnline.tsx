import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import InputDialog from '@/components/car/InputDialog'
import { toast } from '@/utils/tools'
import { useI18n } from '@/lang'
import { httpFetch } from '@/utils/request'
import { importUserApi } from '@/core/userApi'
import { log } from '@/utils/log'

export interface ScriptImportOnlineType {
  show: () => void
}

const MAX_SCRIPT_SIZE = 9_000_000

export default forwardRef<ScriptImportOnlineType, {}>((props, ref) => {
  const t = useI18n()
  const [visible, setVisible] = useState(false)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  // 每次导入一个 id，取消或重新打开后丢弃旧请求的结果
  const requestIdRef = useRef(0)
  const cancelHttpRef = useRef<(() => void) | null>(null)

  useImperativeHandle(ref, () => ({
    show() {
      requestIdRef.current++
      setUrl('')
      setError('')
      setLoading(false)
      setVisible(true)
    },
  }))

  const handleChangeText = (text: string) => {
    setUrl(text)
    if (error) setError('')
  }

  const handleCancel = () => {
    requestIdRef.current++
    cancelHttpRef.current?.()
    cancelHttpRef.current = null
    setLoading(false)
    setVisible(false)
  }

  const handleImport = async() => {
    const target = url.trim()
    if (!/^https?:\/\//i.test(target)) {
      setError(t('user_api_btn_import_online_input_invalid'))
      return
    }
    const requestId = ++requestIdRef.current
    const isStale = () => requestId != requestIdRef.current
    setError('')
    setLoading(true)
    try {
      const request = httpFetch(target)
      cancelHttpRef.current = () => { request.cancelHttp() }
      const script = await request.promise.then(resp => resp.body) as unknown
      if (isStale()) return
      if (typeof script != 'string' || !script.length) throw new Error('Empty script')
      if (script.length > MAX_SCRIPT_SIZE) throw new Error('Too large script')
      await importUserApi(script)
      if (isStale()) return
      setVisible(false)
      toast(t('user_api_import_success_tip'))
    } catch (err: any) {
      if (isStale()) return
      log.error(err?.stack ?? err)
      // 错误直接显示在弹窗里，不会被 Modal 盖住，也方便改链接重试
      setError(t('user_api_import_failed_tip', { message: err?.message ?? String(err) }))
    } finally {
      if (!isStale()) {
        cancelHttpRef.current = null
        setLoading(false)
      }
    }
  }

  return (
    <InputDialog
      visible={visible}
      title={t('user_api_btn_import_online')}
      description={t('user_api_btn_import_online_input_desc')}
      icon="lucide-download"
      value={url}
      onChangeText={handleChangeText}
      placeholder="https://"
      keyboardType="url"
      error={error}
      loading={loading}
      cancelText={t('cancel')}
      confirmText={loading ? t('user_api_btn_import_online_input_loading') : t('user_api_btn_import_online_input_confirm')}
      onCancel={handleCancel}
      onConfirm={() => { void handleImport() }}
    />
  )
})
