import { memo, useState, useEffect, useRef } from 'react'

import { StyleSheet, View, Keyboard } from 'react-native'
import type { InputType, InputProps } from '@/components/common/Input'
import Input from '@/components/common/Input'
import { useTheme } from '@/store/theme/hook'
import { CarText } from '@/components/car'
import { px } from '@/utils/pixelRatio'

type FocusEvent = Parameters<NonNullable<InputProps['onFocus']>>[0]
type BlurEvent = Parameters<NonNullable<InputProps['onBlur']>>[0]

export interface InputItemProps extends InputProps {
  value: string
  label: string
  onChanged: (text: string, callback: (vlaue: string) => void) => void
}

export default memo(({ value, label, onChanged, onFocus, onBlur, editable, style, ...props }: InputItemProps) => {
  const [text, setText] = useState(value)
  const [focused, setFocused] = useState(false)
  const textRef = useRef(value)
  const isMountRef = useRef(false)
  const inputRef = useRef<InputType>(null)
  const theme = useTheme()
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
  return (
    <View style={styles.container}>
      <CarText size={15} color={theme['text-2']}>{label}</CarText>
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
              backgroundColor: theme.glass,
              borderColor: focused ? theme.accent : theme.hairline,
              opacity: disabled ? 0.5 : 1,
            },
            style,
          ])}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    gap: px(10),
    marginBottom: px(12),
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    height: px(56),
    maxWidth: px(560),
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: px(18),
    paddingRight: px(18),
    borderRadius: px(14),
    borderWidth: px(1),
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
})
