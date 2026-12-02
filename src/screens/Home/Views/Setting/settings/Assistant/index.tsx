import { memo } from 'react'
import Section from '../../components/Section'
import IsEnable from './IsEnable'
import Connection from './Connection'
import { useI18n } from '@/lang'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_assistant')} desc={t('setting_assistant_desc')}>
      <IsEnable />
      <Connection />
    </Section>
  )
})
