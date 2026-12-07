import { View } from 'react-native'
import { CarText } from '@/components/car'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { px } from '@/utils/pixelRatio'

export default () => {
  const theme = useTheme()
  const t = useI18n()
  return (
    <View style={{ height: px(64), flexDirection: 'row', alignItems: 'center' }}>
      <CarText size={24} weight="500" color={theme['text-2']}>{t('play_detail_setting_lyrics')}</CarText>
    </View>
  )
}
