import { useEffect, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'
import Image, { getSize } from '@/components/common/Image'
import { useTheme } from '@/store/theme/hook'
import { CarText } from '@/components/car'
import { px } from '@/utils/pixelRatio'

export default ({ url, maxWidth }: { url: string, maxWidth: number }) => {
  const [show, setShow] = useState(false)
  const [realSize, setRealSize] = useState({ width: 0, height: 0 })
  const theme = useTheme()
  useEffect(() => {
    let cancelled = false
    getSize(url, (width, height) => {
      if (cancelled) return
      setRealSize({ width, height })
    })
    return () => { cancelled = true }
  }, [url])
  if (!realSize.width || !realSize.height) return null

  // 同时受评论列宽度和最大高度 260 限制，等比缩放
  const scale = Math.min(1, maxWidth / realSize.width, px(260) / realSize.height)
  const width = realSize.width * scale
  const height = realSize.height * scale
  return (
    <View style={{ height, width, borderRadius: px(12), overflow: 'hidden' }}>
      {
        show
          ? <Image url={url} style={{ height, width }} />
          : (
            <TouchableOpacity
              style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.hairline, borderRadius: px(12), backgroundColor: theme.glass }}
              onPress={() => { setShow(true) }}
            >
              <CarText size={15} color={theme['text-2']}>{global.i18n.t('comment_show_image')}</CarText>
            </TouchableOpacity>
            )
      }
    </View>
  )
}
