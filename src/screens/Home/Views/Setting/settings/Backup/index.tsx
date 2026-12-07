import { useI18n } from '@/lang'
import { memo } from 'react'
import Section from '../../components/Section'
import Part from './Part'
import AppBackup from './AppBackup'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_backup')} desc={t('car_setting_backup_desc')}>
      <AppBackup />
      <Part />
    </Section>
  )
})
