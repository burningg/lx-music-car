import { memo, useRef } from 'react'
import Group from '../../components/Group'

// import { gzip, ungzip } from 'pako'

import Button from '../../components/Button'
import { toast } from '@/utils/tools'
import { useI18n } from '@/lang'
import { state, useRuleNum } from '@/store/dislikeList'
import DislikeEditModal, { type DislikeEditModalType } from './DislikeEditModal'
import { overwirteDislikeInfo } from '@/core/dislikeList'
import { SettingRow } from '@/components/car'

export default memo(() => {
  const t = useI18n()
  const modalRef = useRef<DislikeEditModalType>(null)
  const ruleNum = useRuleNum()

  const handleShow = () => {
    modalRef.current?.show(state.dislikeInfo.rules)
  }

  const handleSave = async(rules: string) => {
    if (state.dislikeInfo.rules.trim() == rules.trim()) return
    await overwirteDislikeInfo(rules)
    toast(t('setting__other_dislike_list_saved_tip'))
  }

  return (
    <Group title={t('car_setting_group_filter')}>
      <SettingRow
        title={t('setting__other_dislike_list')}
        desc={t('setting__other_dislike_list_label', { num: ruleNum })}
        right={<Button onPress={handleShow}>{t('setting_other_dislike_list_show_btn')}</Button>}
      />
      <DislikeEditModal ref={modalRef} onSave={handleSave} />
    </Group>
  )
})
