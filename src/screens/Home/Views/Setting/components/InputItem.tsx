import { memo, useState, useEffect, useRef } from 'react'

import { StyleSheet, View, Keyboard } from 'react-native'
import type { InputType, InputProps } from '@/components/common/Input'
import Input from '@/components/common/Input'
import { useTheme } from '@/store/theme/hook'
import { CarText } from '@/components/car'
import { px, sp } from '@/utils/pixelRatio'
import useWindowSize from '@/utils/hooks/useWindowSize'

type FocusEvent = Parameters<NonNullable<InputProps['onFocus']>>[0]
type BlurEvent = Parameters<NonNullable<InputProps['onBlur']>>[0]

export interface InputItemProps extends InputProps {
  value: string
  label: string
  /** 标题下方的说明 */
  desc?: string
  /** 输入框右侧的附加控件，如「历史地址」按钮 */
  extra?: React.ReactNode
  onChanged: (text: string, callback: (vlaue: string) => void) => void
}

export default memo(({ value, label, desc, extra, onChanged, onFocus, onBlur, editable, style, ...props }: InputItemProps) => {
  const [text, setText] = useState(value)
  const [focused, setFocused] = useState(false)
  const textRef = useRef(value)
  const isMountRef = useRef(false)
  const inputRef = useRef<InputType>(null)
  const theme = useTheme()
  useWindowSize()
  const saveValue = () => {
    onChanged?.(text, (value: string) => {
      if (!isMountRef.current) return
      const newValue = String(value)
      setText(newValue)
      textRef.current = newValue
    })
  }
  useEffect(() => {
    isMountRef.current = true
    return () => {
      isMountRef.current = false
    }
  }, [])
  useEffect(() => {
    const handleKeyboardDidHide = () => {
      if (!inputRef.current?.isFocused()) return
      onChanged?.(textRef.current, value => {
        if (!isMountRef.current) return
        const newValue = String(value)
        setText(newValue)
        textRef.current = newValue
      })
    }
    const keyboardDidHide = Keyboard.addListener('keyboardDidHide', handleKeyboardDidHide)

    return () => {
      keyboardDidHide.remove()
    }
  }, [onChanged])
  useEffect(() => {
    if (value != text) {
      const newValue = String(value)
      setText(newValue)
      textRef.current = newValue
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  const handleSetSelectMode = (text: string) => {
    setText(text)
    textRef.current = text
  }
  const handleFocus = (event: FocusEvent) => {
    setFocused(true)
    onFocus?.(event)
  }
  const handleBlur = (event: BlurEvent) => {
    setFocused(false)
    saveValue()
    onBlur?.(event)
  }
  const disabled = editable === false
  const styles = getStyles()

  return (
    <View style={[styles.container, { borderTopColor: theme.hairline }]}>
      <View style={styles.label}>
        <CarText size={20} weight="500">{label}</CarText>
        {desc ? <CarText size={15} lineHeight={1.45} color={theme['text-2']}>{desc}</CarText> : null}
      </View>
      <View style={styles.inputRow}>
        <Input
          {...props}
          value={text}
          ref={inputRef}
          editable={editable}
          onChangeText={handleSetSelectMode}
          size={17}
          placeholderTextColor={theme['text-3']}
          selectionColor={theme.accent}
          style={StyleSheet.flatten([
            styles.input,
            {
              color: theme['text-1'],
              fontSize: sp(17),
              backgroundColor: theme.glass,
              borderColor: focused ? theme.accent : theme.hairline,
              opacity: disabled ? 0.5 : 1,
            },
            style,
          ])}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        {extra}
      </View>
    </View>
  )
})

// 卡片里的输入行：标题在左，输入框固定宽度在右，与 SettingRow 同样的内边距和分隔线
// px() 依赖运行时的车机缩放，样式必须在渲染时计算
const getStyles = () => ({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(24),
    minHeight: px(91),
    paddingVertical: px(18),
    paddingHorizontal: px(28),
    borderTopWidth: 1,
  },
  label: {
    flex: 1,
    gap: px(4),
  },
  inputRow: {
    width: px(600),
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(12),
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    height: px(56),
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: px(18),
    paddingRight: px(18),
    borderRadius: px(14),
    borderWidth: 1,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
} as const)
