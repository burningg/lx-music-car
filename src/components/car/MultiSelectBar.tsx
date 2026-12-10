import { useState, useRef, useCallback, forwardRef, useImperativeHandle } from 'react'
import { Animated, TouchableOpacity, View, type ViewStyle } from 'react-native'
import CarIcon from './CarIcon'
import CarText from './CarText'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { px } from '@/utils/pixelRatio'

export type SelectMode = 'single' | 'range'
export interface MultiSelectBarAction {
  icon: string
  label: string
  onPress: () => void
  danger?: boolean
}
export interface MultiSelectBarProps {
  onSwitchMode: (mode: SelectMode) => void
  onSelectAll: (isAll: boolean) => void
  actions: MultiSelectBarAction[]
  /** 浮条的水平定位，默认左右各留 24 */
  style?: ViewStyle
}
export interface MultiSelectBarType {
  show: () => void
  /** 列表内搜索时临时隐藏，不退出多选 */
  setVisibleBar: (visible: boolean) => void
  setIsSelectAll: (isAll: boolean) => void
  setSwitchMode: (mode: SelectMode) => void
  exitSelectMode: () => void
}

const DANGER_COLOR = '#FF6B6B'
const DANGER_BG = '#FF4D4F24'

// 设计稿多选浮条：高 92，圆角 26，左侧模式分段，右侧批量操作
export default forwardRef<MultiSelectBarType, MultiSelectBarProps>(({ onSelectAll, onSwitchMode, actions, style }, ref) => {
  const theme = useTheme()
  const t = useI18n()
  const [visible, setVisible] = useState(false)
  /** 退出动画期间仍在屏幕上，但不再响应点击 */
  const [exiting, setExiting] = useState(false)
  const [animatePlayed, setAnimatPlayed] = useState(true)
  const animFade = useRef(new Animated.Value(0)).current
  const animTranslateY = useRef(new Animated.Value(0)).current
  const [selectMode, setSelectMode] = useState<SelectMode>('single')
  const [isSelectAll, setIsSelectAll] = useState(false)
  const [visibleBar, setVisibleBar] = useState(true)

  const handleShow = useCallback(() => {
    setVisible(true)
    setExiting(false)
    setAnimatPlayed(false)
    requestAnimationFrame(() => {
      animTranslateY.setValue(20)
      Animated.parallel([
        Animated.timing(animFade, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(animTranslateY, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => {
        setAnimatPlayed(true)
      })
    })
  }, [animFade, animTranslateY])
  const handleHide = useCallback(() => {
    setExiting(true)
    setAnimatPlayed(false)
    Animated.parallel([
      Animated.timing(animFade, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(animTranslateY, { toValue: 20, duration: 200, useNativeDriver: true }),
    ]).start(finished => {
      if (!finished) return
      setVisible(false)
      setAnimatPlayed(true)
    })
  }, [animFade, animTranslateY])

  useImperativeHandle(ref, () => ({
    show: handleShow,
    setVisibleBar,
    setIsSelectAll,
    setSwitchMode: setSelectMode,
    exitSelectMode: handleHide,
  }), [handleShow, handleHide])

  const handleSelectAll = useCallback(() => {
    const selectAll = !isSelectAll
    setIsSelectAll(selectAll)
    onSelectAll(selectAll)
  }, [isSelectAll, onSelectAll])

  if (!visible && animatePlayed) return null

  const segStyle: ViewStyle = {
    height: px(45),
    minWidth: px(78),
    paddingHorizontal: px(22),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  }
  const actionStyle: ViewStyle = {
    height: px(64),
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(10),
    paddingHorizontal: px(20),
    borderRadius: px(18),
  }
  const renderSeg = (label: string, active: boolean, onPress: () => void) => (
    <TouchableOpacity onPress={onPress} style={{ ...segStyle, backgroundColor: active ? theme.elevated : undefined }}>
      <CarText size={17} weight={active ? '600' : '400'} color={active ? theme['text-1'] : theme['text-2']}>{label}</CarText>
    </TouchableOpacity>
  )

  return (
    <Animated.View
      pointerEvents={visibleBar && !exiting ? 'auto' : 'none'}
      style={{
        position: 'absolute',
        left: px(24),
        right: px(24),
        bottom: px(24),
        height: px(92),
        borderRadius: px(26),
        borderWidth: 1,
        borderColor: theme['art-stroke'],
        backgroundColor: theme['mini-bg'],
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: px(20),
        paddingRight: px(14),
        gap: px(8),
        elevation: 16,
        ...style,
        opacity: visibleBar ? animFade : 0,
        transform: [{ translateY: animTranslateY }],
      }}>
      <View style={{ height: px(55), flexDirection: 'row', gap: px(4), padding: px(5), borderRadius: 999, backgroundColor: theme.glass }}>
        {renderSeg(t('list_select_single'), selectMode == 'single', () => { onSwitchMode('single') })}
        {renderSeg(t('car_select_range'), selectMode == 'range', () => { onSwitchMode('range') })}
        {renderSeg(t(isSelectAll ? 'list_select_unall' : 'list_select_all'), isSelectAll, handleSelectAll)}
      </View>
      <View style={{ flex: 1 }} />
      {actions.map(action => (
        <TouchableOpacity
          key={action.icon}
          onPress={action.onPress}
          style={action.danger ? { ...actionStyle, paddingHorizontal: px(24), backgroundColor: DANGER_BG } : actionStyle}
        >
          <CarIcon name={action.icon} size={24} color={action.danger ? DANGER_COLOR : theme['text-1']} />
          <CarText size={18} weight={action.danger ? '600' : '500'} color={action.danger ? DANGER_COLOR : undefined}>{action.label}</CarText>
        </TouchableOpacity>
      ))}
    </Animated.View>
  )
})
