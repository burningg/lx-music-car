import { memo } from 'react'
import { ThemeSwatches, IsAutoTheme, IsHideBgDark, IsDynamicBg, IsFontShadow } from '../Theme'
import Section from '../../components/Section'
import Group from '../../components/Group'
import Source from './Source'
import SourceName from './SourceName'
import Language from './Language'
import FontSize from './FontSize'
import ShareType from './ShareType'
import IsStartupAutoPlay from './IsStartupAutoPlay'
import IsStartupPushPlayDetailScreen from './IsStartupPushPlayDetailScreen'
import IsAutoHidePlayBar from './IsAutoHidePlayBar'
import IsHomePageScroll from './IsHomePageScroll'
import IsAllowProgressBarSeek from './IsAllowProgressBarSeek'
import IsUseSystemFileSelector from './IsUseSystemFileSelector'
import IsAlwaysKeepStatusbarHeight from './IsAlwaysKeepStatusbarHeight'
import IsFullscreen from './IsFullscreen'
import IsShowBackBtn from './IsShowBackBtn'
import IsShowExitBtn from './IsShowExitBtn'
import DrawerLayoutPosition from './DrawerLayoutPosition'
import { useI18n } from '@/lang/i18n'

export default memo(() => {
  const t = useI18n()
  return (
    <Section title={t('setting_basic')} desc={t('car_setting_basic_desc')}>
      <ThemeSwatches />
      <Group title={t('car_setting_group_appearance')}>
        <IsAutoTheme />
        <IsHideBgDark />
        <IsDynamicBg />
        <IsFontShadow />
        <FontSize />
      </Group>
      <Group title={t('car_setting_group_interface')}>
        <IsFullscreen />
        <IsAlwaysKeepStatusbarHeight />
        <IsShowBackBtn />
        <IsShowExitBtn />
        <IsAutoHidePlayBar />
        <IsAllowProgressBarSeek />
        <IsHomePageScroll />
        <DrawerLayoutPosition />
      </Group>
      <Group title={t('car_setting_group_startup')}>
        <IsStartupAutoPlay />
        <IsStartupPushPlayDetailScreen />
      </Group>
      <Group title={t('car_setting_group_general')}>
        <Language />
        <ShareType />
        <SourceName />
        <IsUseSystemFileSelector />
      </Group>
      <Source />
    </Section>
  )
})
