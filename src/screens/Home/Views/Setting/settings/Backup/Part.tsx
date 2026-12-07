import { memo, useRef } from 'react'
import Group from '../../components/Group'
import Row from '../../components/Row'
import Button from '../../components/Button'
import ButtonGroup from '../../components/ButtonGroup'
import { useI18n } from '@/lang'
import ListImportExport, { type ListImportExportType } from './ListImportExport'

export default memo(() => {
  const t = useI18n()
  const listImportExportRef = useRef<ListImportExportType>(null)
  return (
    <Group title={t('car_setting_group_list_backup')}>
      <Row
        title={t('car_setting_backup_list_title')}
        desc={t('car_setting_backup_list_desc')}
        right={
          <ButtonGroup>
            <Button icon="lucide-folder-input" onPress={() => listImportExportRef.current?.import()}>{t('setting_backup_part_import_list')}</Button>
            <Button icon="lucide-download" onPress={() => listImportExportRef.current?.export()}>{t('setting_backup_part_export_list')}</Button>
          </ButtonGroup>
        }
      />
      <ListImportExport ref={listImportExportRef} />
    </Group>
  )
})
