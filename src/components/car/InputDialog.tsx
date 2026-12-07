import { memo, useRef, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, TextInput, TouchableOpacity, View, type KeyboardTypeOptions } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { px, sp } from '@/utils/pixelRatio'
import useKeyboard from '@/utils/hooks/useKeyboard'
import useWindowSize from '@/utils/hooks/useWindowSize'
import CarIcon from './CarIcon'
import CarText from './CarText'
import OverlayHost from './OverlayHost'

const DANGER = '#FF5A5F'

export interface InputDialogProps {
  visible: boolean
  title: string
  /** 标题下方的说明 */
  description?: string
  icon?: string
  value: string
  onChangeText: (text: string) => void
  placeholder?: string
  /** 错误信息，显示在输入框下方，不会被弹窗遮住 */
  error?: string
  /** 确认中：确认按钮显示加载并禁用 */
  loading?: boolean
  cancelText: string
  confirmText: string
  keyboardType?: KeyboardTypeOptions
  onCancel: () => void
  onConfirm: () => void
}

// 车机输入框弹窗：与 ConfirmDialog 同一套视觉，640 宽居中卡片
export default memo(({
  visible,
  title,
  description,
  icon = 'lucide-download',
  value,
  onChangeText,
  placeholder,
  error,
  loading = false,
  cancelText,
  confirmText,
  keyboardType,
  onCancel,
  onConfirm,
}: InputDialogProps) => {
  useWindowSize()
  const theme = useTheme()
  const { keyboardShown, keyboardHeight } = useKeyboard()
  const inputRef = useRef<TextInput>(null)
  const [focused, setFocused] = useState(false)
  const disabledConfirm = loading || !value.trim()

  const handleShow = () => {
    // Modal 内 autoFocus 在 Android 上经常不弹键盘，等动画结束再聚焦
    setTimeout(() => { inputRef.current?.focus() }, 300)
  }
  const handleSubmit = () => {
    if (!disabledConfirm) onConfirm()
  }

  const borderColor = error ? DANGER : focused ? theme.accent : 'transparent'
  const buttonStyle = {
    flex: 1,
    height: px(68),
    borderRadius: px(20),
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      hardwareAccelerated
      onShow={handleShow}
      onRequestClose={onCancel}
    >
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: keyboardShown ? keyboardHeight : 0 }}>
        {/* 输入中误触背景很常见，不点背景关闭 */}
        <Pressable style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.7)' }} />
        <View style={{
          width: px(640),
          maxWidth: '92%',
          maxHeight: '90%',
          borderRadius: px(32),
          padding: px(40),
          backgroundColor: theme.elevated,
          elevation: 24,
        }}>
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: px(28) }} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: px(20) }}>
              <View style={{ flexShrink: 0, width: px(64), height: px(64), borderRadius: px(20), backgroundColor: theme['accent-soft'], alignItems: 'center', justifyContent: 'center' }}>
                <CarIcon name={icon} size={30} color={theme.accent} />
              </View>
              <View style={{ flex: 1, gap: px(6) }}>
                <CarText size={28} weight="700" numberOfLines={1}>{title}</CarText>
                {description ? <CarText size={17} color={theme['text-2']} numberOfLines={2}>{description}</CarText> : null}
              </View>
            </View>
            <View style={{ gap: px(12) }}>
              <View style={{
                height: px(72),
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: px(20),
                borderWidth: px(2),
                borderColor,
                backgroundColor: theme['glass-strong'],
                paddingLeft: px(22),
                paddingRight: px(8),
              }}>
                <TextInput
                  ref={inputRef}
                  value={value}
                  onChangeText={onChangeText}
                  placeholder={placeholder}
                  placeholderTextColor={theme['text-3']}
                  selectionColor={theme.accent}
                  cursorColor={theme.accent}
                  keyboardType={keyboardType}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  editable={!loading}
                  onFocus={() => { setFocused(true) }}
                  onBlur={() => { setFocused(false) }}
                  onSubmitEditing={handleSubmit}
                  style={{
                    flex: 1,
                    height: '100%',
                    padding: 0,
                    fontSize: sp(20),
                    color: theme['text-1'],
                    includeFontPadding: false,
                  }}
                />
                {value && !loading
                  ? (
                    <TouchableOpacity
                      activeOpacity={0.6}
                      onPress={() => { onChangeText(''); inputRef.current?.focus() }}
                      style={{ width: px(56), height: px(56), alignItems: 'center', justifyContent: 'center' }}
                    >
                      <CarIcon name="lucide-x" size={22} color={theme['text-3']} />
                    </TouchableOpacity>
                    )
                  : null}
              </View>
              {error
                ? (
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: px(10), paddingHorizontal: px(4) }}>
                    <CarIcon name="lucide-info" size={20} color={DANGER} style={{ marginTop: px(2) }} />
                    <CarText size={17} color={DANGER} lineHeight={1.45} selectable style={{ flex: 1 }}>{error}</CarText>
                  </View>
                  )
                : null}
            </View>
          </ScrollView>
          <View style={{ flexDirection: 'row', flexShrink: 0, gap: px(14), marginTop: px(32) }}>
            <TouchableOpacity activeOpacity={0.7} onPress={onCancel} style={{ ...buttonStyle, backgroundColor: theme['glass-strong'] }}>
              <CarText size={20} weight="600">{cancelText}</CarText>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={disabledConfirm}
              onPress={handleSubmit}
              style={{ ...buttonStyle, flexDirection: 'row', gap: px(10), backgroundColor: theme.accent, opacity: disabledConfirm && !loading ? 0.4 : 1 }}
            >
              {loading ? <ActivityIndicator size="small" color={theme['on-primary']} /> : null}
              <CarText size={20} weight="600" color={theme['on-primary']}>{confirmText}</CarText>
            </TouchableOpacity>
          </View>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: px(32), borderWidth: px(1), borderColor: theme['art-stroke'] }} />
        </View>
      </View>
      <OverlayHost />
    </Modal>
  )
})
