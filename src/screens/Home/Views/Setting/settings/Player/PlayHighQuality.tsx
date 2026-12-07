import { memo, useMemo } from 'react'
import ChoiceRow from '../../components/ChoiceRow'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { TRY_QUALITYS_LIST } from '@/core/music/utils'

const QUALITY_LABELS: Partial<Record<LX.Quality, string>> = {
  '128k': '128K',
  '320k': '320K',
  flac: 'FLAC',
  flac24bit: 'FLAC 24bit',
}

export default memo(() => {
  const t = useI18n()
  const playQuality = useSettingValue('player.playQuality')
  const items = useMemo(() => {
    return ([...TRY_QUALITYS_LIST, '128k'].reverse() as LX.Quality[])
      .map(q => ({ id: q, label: QUALITY_LABELS[q] ?? q }))
  }, [])

  return (
    <ChoiceRow<LX.Quality>
      title={t('car_setting_play_quality')}
      desc={t('car_setting_play_quality_desc')}
      items={items}
      activeId={playQuality}
      onChange={(q) => { updateSetting({ 'player.playQuality': q }) }}
    />
  )
})
