import { memo } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { navigations, popTo, popToRoot } from '@/navigation'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import playerState from '@/store/player/state'
import { exitApp, setNavActiveId } from '@/core/common'
import { confirmDialog, exitApp as backHome } from '@/utils/tools'
import { type NAV_ID_Type } from '@/config/constant'
import { useI18n } from '@/lang'
import { px } from '@/utils/pixelRatio'
import useWindowSize from '@/utils/hooks/useWindowSize'
import CarText from './CarText'
import CarIcon from './CarIcon'
import { useClock } from './hooks'

export const NAV_RAIL_WIDTH = 160

// Pen 公共组件 sOwkY：所有页面使用同一套尺寸，避免切页时导航栏跳变。
const RAIL_LAYOUT = {
  width: NAV_RAIL_WIDTH, buttonSize: 112, radius: 24, iconSize: 44, gap: 24, padding: 24, settingsSize: 96, settingsRadius: 32, settingsIconSize: 40,
} as const

/** now：正在播放；其余对应主页 tab */
export type RailId = 'now' | NAV_ID_Type

const RAIL_ITEMS: Array<{ id: Exclude<RailId, 'nav_setting'>, icon: string }> = [
  { id: 'now', icon: 'lucide-audio-lines' },
  { id: 'nav_songlist', icon: 'lucide-library-big' },
  { id: 'nav_search', icon: 'lucide-search' },
  { id: 'nav_top', icon: 'lucide-trophy' },
  { id: 'nav_love', icon: 'lucide-heart' },
]

export interface NavRailProps {
  /** 当前页面不是主页时传入，点 tab 先回到主页再切换 */
  componentId?: string
  /** 覆盖高亮项，正在播放页传 now */
  activeId?: RailId
}

const handleExit = () => {
  void confirmDialog({
    message: global.i18n.t('exit_app_tip'),
    confirmButtonText: global.i18n.t('list_remove_tip_button'),
  }).then(isExit => {
    if (isExit) exitApp('Exit Btn')
  })
}

const RailButton = ({ icon, active, disabled = active, size, radius, iconSize, idleBackground, idleColor, accessibilityLabel, onPress }: {
  icon: string
  active: boolean
  /** 默认与 active 相同；在详情页点高亮的 tab 需要返回主页，所以不能禁用 */
  disabled?: boolean
  size: number
  radius: number
  iconSize: number
  idleBackground?: string
  idleColor?: string
  accessibilityLabel?: string
  onPress: () => void
}) => {
  const theme = useTheme()
  return (
    <TouchableOpacity
      activeOpacity={0.6}
      disabled={disabled}
      accessibilityRole={accessibilityLabel ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={{
        width: px(size),
        height: px(size),
        borderRadius: px(radius),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? theme['glass-strong'] : idleBackground,
      }}
    >
      <CarIcon name={icon} size={iconSize} color={active ? theme['text-1'] : idleColor ?? (idleBackground ? theme['text-2'] : theme['text-3'])} />
    </TouchableOpacity>
  )
}

export default memo(({ componentId, activeId }: NavRailProps) => {
  useWindowSize()
  const t = useI18n()
  const theme = useTheme()
  const time = useClock()
  const statusBarHeight = useStatusbarHeight()
  const navActiveId = useNavActiveId()
  const showBackBtn = useSettingValue('common.showBackBtn')
  const showExitBtn = useSettingValue('common.showExitBtn')
  const showAssistantBtn = useSettingValue('assistant.enable')
  const currentId: RailId = activeId ?? navActiveId
  const layout = RAIL_LAYOUT
  const playDetailId = commonState.componentIds.playDetail
  // 在 push 进来的详情页（未指定 activeId）里，高亮的 tab 仍可点击，用来回到主页；
  // 评论页叠在播放页之上，高亮的「正在播放」可点击，用来回到播放页
  const onDetailPage = !!componentId && (activeId == null || (activeId == 'now' && !!playDetailId && playDetailId != componentId))
  const handlePress = (id: RailId) => {
    if (id == 'now') {
      if (playDetailId && componentId && playDetailId != componentId) {
        void popTo(playDetailId)
        return
      }
      if (!playerState.musicInfo.id) return
      navigations.pushPlayDetailScreen(componentId ?? commonState.componentIds.home!)
      return
    }
    if (componentId) void popToRoot(componentId)
    setNavActiveId(id)
  }

  return (
    <View style={{
      width: px(layout.width),
      height: '100%',
      // 状态栏为 translucent，非全屏（车机系统栏覆盖）时需要让出状态栏高度，避免时间被遮挡
      paddingTop: px(40) + statusBarHeight,
      paddingBottom: px(40),
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme['rail-bg'],
      borderRightWidth: 1,
      borderRightColor: theme.hairline,
    }}>
      <CarText size={22} weight="600" num style={{ letterSpacing: -0.4 }}>{time}</CarText>
      <View style={{ gap: px(layout.gap), alignItems: 'center', alignSelf: 'stretch', paddingHorizontal: px(layout.padding) }}>
        {RAIL_ITEMS.map(item => (
          <RailButton key={item.id} icon={item.icon} active={currentId == item.id} disabled={currentId == item.id && !onDetailPage} size={layout.buttonSize} radius={layout.radius} iconSize={layout.iconSize} idleColor={theme['text-2']} onPress={() => { handlePress(item.id) }} />
        ))}
      </View>
      <View style={{ gap: px(18), alignItems: 'center' }}>
        {showAssistantBtn ? <RailButton icon="lucide-sparkles" active={false} size={56} radius={28} iconSize={22} accessibilityLabel={t('assistant_button')} onPress={() => { global.app_event.assistantTrigger() }} /> : null}
        {showBackBtn ? <RailButton icon="home" active={false} size={56} radius={28} iconSize={22} onPress={backHome} /> : null}
        {showExitBtn ? <RailButton icon="exit2" active={false} size={56} radius={28} iconSize={22} onPress={handleExit} /> : null}
        <RailButton icon="lucide-layout-grid" active={currentId == 'nav_setting'} disabled={currentId == 'nav_setting' && !onDetailPage} size={layout.settingsSize} radius={layout.settingsRadius} iconSize={layout.settingsIconSize} idleBackground={theme.glass} onPress={() => { handlePress('nav_setting') }} />
      </View>
    </View>
  )
})
