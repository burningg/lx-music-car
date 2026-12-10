import { memo, useState, useEffect } from 'react'

// import { gzip, ungzip } from 'pako'

import Button from '../../components/Button'
import { toast } from '@/utils/tools'
import { useI18n } from '@/lang'
import { clearLyric, clearOtherSource, getMetaCache } from '@/utils/data'
import { SettingRow } from '@/components/car'

export default memo(() => {
  const t = useI18n()
  const [otherSourceCleaning, setOtherSourceCleaning] = useState(false)
  const [lyricCleaning, setLyricCleaning] = useState(false)
  const [cacheInfo, setCacheInfo] = useState<{
    otherSourceKeys: null | string[]
    // musicUrlKeys: null | string[]
    lyricKeys: null | string[]
  }>({ otherSourceKeys: null, lyricKeys: null })

  const handleGetMetaCache = () => {
    void getMetaCache().then((info) => {
      setCacheInfo(info)
    })
  }

  const handleCleanOtherSourceCache = () => {
    if (!cacheInfo.otherSourceKeys?.length) return
    setOtherSourceCleaning(true)
    void clearOtherSource(cacheInfo.otherSourceKeys).then(() => {
      toast(t('setting_other_cache_clear_success_tip'))
    }).finally(() => {
      handleGetMetaCache()
      setOtherSourceCleaning(false)
    })
  }

  const handleCleanLyricKeysCache = () => {
    if (!cacheInfo.lyricKeys?.length) return
    setLyricCleaning(true)
    void clearLyric(cacheInfo.lyricKeys).then(() => {
      toast(t('setting_other_cache_clear_success_tip'))
    }).finally(() => {
      handleGetMetaCache()
      setLyricCleaning(false)
    })
  }


  useEffect(() => {
    handleGetMetaCache()
  }, [])

  const countLabel = (keys: string[] | null) => keys == null ? t('setting_other_cache_getting') : t('car_setting_cache_count', { num: keys.length })
  return (
    <>
      <SettingRow
        title={t('car_setting_other_source_cache')}
        desc={countLabel(cacheInfo.otherSourceKeys)}
        right={<Button disabled={otherSourceCleaning || !cacheInfo.otherSourceKeys?.length} icon="lucide-trash-2" variant="danger" onPress={handleCleanOtherSourceCache}>{t('car_setting_clear')}</Button>}
      />
      <SettingRow
        title={t('car_setting_lyric_cache')}
        desc={countLabel(cacheInfo.lyricKeys)}
        right={<Button disabled={lyricCleaning || !cacheInfo.lyricKeys?.length} icon="lucide-trash-2" variant="danger" onPress={handleCleanLyricKeysCache}>{t('car_setting_clear')}</Button>}
      />
    </>
  )
})
