import { useRef } from 'react'
import { View } from 'react-native'
import { CarText, IconButton } from '@/components/car'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { px } from '@/utils/pixelRatio'
import SettingPopup, { type SettingPopupType } from '../components/SettingPopup'

export default () => {
  const theme = useTheme()
  const t = useI18n()
  const settingPopupRef = useRef<SettingPopupType>(null)
  return (
    <View style={{ height: px(64), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <CarText size={24} weight="500" color={theme['text-2']}>{t('play_detail_setting_lyrics')}</CarText>
      {/* 48px 可见按钮，触控区保持 64px */}
      <IconButton
        icon="setting"
        iconSize={24}
        size={48}
        touchSize={64}
        background={theme.glass}
        color={theme['text-2']}
        accessibilityLabel={t('play_detail_setting_title')}
        onPress={() => { settingPopupRef.current?.show() }}
      />
      <SettingPopup ref={settingPopupRef} position="right" direction="horizontal" />
    </View>
  )
}
