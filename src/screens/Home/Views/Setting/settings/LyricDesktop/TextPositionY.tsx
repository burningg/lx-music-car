import { memo, useMemo } from 'react'
import ChoiceRow from '../../components/ChoiceRow'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { setDesktopLyricTextPosition } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

type Y_TYPE = LX.AppSetting['desktopLyric.textPosition.y']
const Y_LIST = ['top', 'center', 'bottom'] as const

export default memo(() => {
  const t = useI18n()
  const y = useSettingValue('desktopLyric.textPosition.y')
  const items = useMemo(() => Y_LIST.map(id => ({ id, label: t(`setting_lyric_desktop_text_y_${id}`) })), [t])
  const setPosition = (id: Y_TYPE) => {
    void setDesktopLyricTextPosition(null, id).then(() => {
      updateSetting({ 'desktopLyric.textPosition.y': id })
    })
  }

  return <ChoiceRow<Y_TYPE> title={t('setting_lyric_desktop_text_y')} items={items} activeId={y} onChange={setPosition} />
})
