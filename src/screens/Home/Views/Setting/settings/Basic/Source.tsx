import { memo, useCallback, useMemo, useRef } from 'react'
import { View } from 'react-native'
import { setApiSource } from '@/core/apiSource'
import { useI18n } from '@/lang'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'
import { useSettingValue } from '@/store/setting/hook'
import { useStatus, useUserApiList } from '@/store/userApi'
import { useTheme } from '@/store/theme/hook'
import { CarText, CarIcon } from '@/components/car'
import { px } from '@/utils/pixelRatio'
import Group from '../../components/Group'
import Row from '../../components/Row'
import RadioItem from '../../components/RadioItem'
import StatusBadge, { type StatusTone } from '../../components/StatusBadge'
import UserApiEditModal, { type UserApiEditModalType } from './UserApiEditModal'

const apiSourceList = apiSourceInfo.map(api => ({
  id: api.id,
  name: api.name,
  disabled: api.disabled,
}))

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const activeId = useSettingValue('common.apiSource')
  const userApiListRaw = useUserApiList()
  const apiStatus = useStatus()
  const modalRef = useRef<UserApiEditModalType>(null)

  const setApiSourceId = useCallback((id: string) => {
    setApiSource(id)
  }, [])

  const list = useMemo(() => [
    ...apiSourceList.map(s => ({
      id: s.id,
      // @ts-expect-error
      name: t(`setting_basic_source_${s.id}`) || s.name,
      desc: '',
    })),
    ...userApiListRaw.map(api => ({
      id: api.id,
      name: api.name,
      desc: [/^\d/.test(api.version) ? `v${api.version}` : api.version, api.author].filter(Boolean).join(' · '),
    })),
  ], [t, userApiListRaw])

  // 只有当前选中的自定义源有初始化状态
  const status = useMemo<{ tone: StatusTone, label: string }>(() => {
    if (apiStatus.status) return { tone: 'on', label: t('setting_basic_source_status_success') }
    if (apiStatus.message == 'initing') return { tone: 'pending', label: t('setting_basic_source_status_initing') }
    return { tone: 'error', label: t('setting_basic_source_status_failed') }
  }, [apiStatus, t])
  const isUserApi = (id: string) => userApiListRaw.some(api => api.id == id)

  return (
    <Group title={t('car_setting_group_source')}>
      {
        list.length
          ? list.map(({ id, name, desc }) => (
              <RadioItem
                key={id}
                check={id == activeId}
                title={name}
                desc={desc}
                right={id == activeId && isUserApi(id) ? <StatusBadge tone={status.tone} label={status.label} /> : null}
                onPress={() => { setApiSourceId(id) }}
              />
          ))
          : (
              <View style={{ paddingVertical: px(28), paddingHorizontal: px(28), borderTopWidth: 1, borderTopColor: theme.hairline }}>
                <CarText size={17} color={theme['text-2']}>{t('car_setting_source_empty')}</CarText>
              </View>
            )
      }
      <Row
        title={t('setting_basic_source_user_api_btn')}
        desc={t('car_setting_source_manage_desc')}
        onPress={() => { modalRef.current?.show() }}
        right={<CarIcon name="lucide-chevron-right" size={24} color={theme['text-3']} />}
      />
      <UserApiEditModal ref={modalRef} />
    </Group>
  )
})
