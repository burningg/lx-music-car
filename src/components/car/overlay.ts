// 自绘 Toast / 确认框的全局状态：与 React 解耦，方便 utils/tools 直接调用
// 这里不引入任何其他模块，避免与 tools.ts 形成循环依赖

export type ToastDuration = 'short' | 'long'

export interface ToastItem {
  id: number
  message: string
  duration: ToastDuration
}

export interface ConfirmOptions {
  title?: string
  message: string
  cancelButtonText: string
  confirmButtonText: string
  /** 确认按钮使用危险色 */
  danger?: boolean
  /** 只有一个按钮 */
  single?: boolean
  bgClose?: boolean
}

interface ConfirmItem {
  id: number
  options: ConfirmOptions
  resolve: (value: boolean) => void
}

type Listener = () => void

// 每个 OverlayHost 一个监听；RN Modal 是独立窗口，会盖住根视图里的浮层，
// 所以 Modal 内也挂一个 OverlayHost，只让最后挂载（最上层）的那个渲染
const hosts: Listener[] = []

let toast: ToastItem | null = null
let confirm: ConfirmItem | null = null

const emit = () => {
  hosts.forEach(fn => { fn() })
}

/** 当前页面是否挂载了 OverlayHost（未挂载时回退到系统 Alert / ToastAndroid） */
export const hasOverlayHost = () => hosts.length > 0

export const subscribeOverlay = (fn: Listener) => {
  hosts.push(fn)
  emit()
  return () => {
    const index = hosts.indexOf(fn)
    if (index > -1) hosts.splice(index, 1)
    emit()
  }
}

/** 该 OverlayHost 是否位于最上层 */
export const isTopOverlayHost = (fn: Listener) => hosts[hosts.length - 1] === fn

export const getOverlayState = () => ({ toast, confirm })

export const showToast = (message: string, duration: ToastDuration = 'short') => {
  toast = { id: Date.now(), message, duration }
  emit()
}

export const dismissToast = (id: number) => {
  if (toast?.id !== id) return
  toast = null
  emit()
}

export const showConfirm = async(options: ConfirmOptions) => new Promise<boolean>(resolve => {
  if (confirm) confirm.resolve(false)
  confirm = { id: Date.now(), options, resolve }
  emit()
})

export const resolveConfirm = (value: boolean) => {
  const current = confirm
  if (!current) return
  confirm = null
  emit()
  current.resolve(value)
}
