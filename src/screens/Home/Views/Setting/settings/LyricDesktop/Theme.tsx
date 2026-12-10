import { memo } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { updateSetting } from '@/core/common'
import { setDesktopLyricColor } from '@/core/desktopLyric'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { px } from '@/utils/pixelRatio'
import { SettingRow } from '@/components/car'

const themes = [
  ['#08e664', 'rgba(0,0,0,0.6)'],
  ['#fffa12', 'rgba(0,0,0,0.6)'],
  ['#019ce4', 'rgba(0,0,0,0.6)'],
  ['#ff1222', 'rgba(0,0,0,0.6)'],
  ['#ef6976', 'rgba(0,0,0,0.6)'],
  ['#c851d4', 'rgba(0,0,0,0.6)'],
  ['#ffa600', 'rgba(0,0,0,0.6)'],
  ['#000000', '#ffffff'],
  ['#ffffff', 'rgba(0,0,0,0.6)'],
] as const
type Theme = typeof themes[number]

const SIZE = 44

// 圆形色块，选中时外圈描强调色
const ThemeItem = ({ color, active, change }: {
  color: Theme
  active: boolean
  change: (color: Theme) => void
}) => {
  const theme = useTheme()
  return (
    <TouchableOpacity
      activeOpacity={0.6}
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      hitSlop={px(6)}
      onPress={() => { change(color) }}
      style={{
        width: px(SIZE),
        height: px(SIZE),
        borderRadius: px(SIZE / 2),
        padding: px(4),
        borderWidth: px(2),
        borderColor: active ? theme.accent : 'transparent',
      }}
    >
      <View style={{ flex: 1, borderRadius: px(SIZE / 2), backgroundColor: color[0], borderWidth: 1, borderColor: theme['badge-stroke'] }} />
    </TouchableOpacity>
  )
}

export default memo(() => {
  const t = useI18n()
  const playedColor = useSettingValue('desktopLyric.style.lyricPlayedColor')
  const setThemeDesktopLyric = (color: Theme) => {
    void setDesktopLyricColor(null, color[0], color[1]).then(() => {
      updateSetting({ 'desktopLyric.style.lyricPlayedColor': color[0], 'desktopLyric.style.lyricShadowColor': color[1] })
    })
  }

  return (
    <SettingRow
      title={t('setting_lyric_desktop_theme')}
      right={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: px(10) }}>
          {themes.map((c, i) => <ThemeItem key={i.toString()} color={c} active={playedColor.toLowerCase() == c[0]} change={setThemeDesktopLyric} />)}
        </View>
      }
    />
  )
})
