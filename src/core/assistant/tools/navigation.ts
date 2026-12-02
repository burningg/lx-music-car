import { COMPONENT_IDS, type NAV_ID_Type } from '@/config/constant'
import { setNavActiveId } from '@/core/common'
import { navigations, popToRoot } from '@/navigation'
import commonState from '@/store/common/state'
import playerState from '@/store/player/state'
import { fail, ok, type AssistantTool } from './types'

export const MENU_TO_NAV: Record<string, { nav: NAV_ID_Type, label: string }> = {
  search: { nav: 'nav_search', label: '搜索' },
  songlist: { nav: 'nav_songlist', label: '歌单广场' },
  leaderboard: { nav: 'nav_top', label: '排行榜' },
  my_list: { nav: 'nav_love', label: '我的列表' },
  setting: { nav: 'nav_setting', label: '设置' },
}

export const NAV_LABELS: Record<NAV_ID_Type, string> = {
  nav_search: '搜索',
  nav_songlist: '歌单广场',
  nav_top: '排行榜',
  nav_love: '我的列表',
  nav_setting: '设置',
}

/** 当前所处页面的描述，供 system prompt 使用 */
export const getCurrentPageLabel = () => {
  const ids = commonState.componentIds
  if (ids[COMPONENT_IDS.playDetail]) return '正在播放页'
  if (ids[COMPONENT_IDS.songlistDetail]) return '歌单详情页'
  if (ids[COMPONENT_IDS.comment]) return '评论页'
  return NAV_LABELS[commonState.navActiveId]
}

/** 关闭所有压在主页上的页面（播放页、歌单详情等），回到主页 */
export const backToHome = async(): Promise<boolean> => {
  const homeId = commonState.componentIds[COMPONENT_IDS.home]
  if (!homeId) return false
  const hasSubPages = Object.keys(commonState.componentIds).some(name => name != COMPONENT_IDS.home)
  if (hasSubPages) await popToRoot(homeId)
  return true
}

export const switchNav = async(nav: NAV_ID_Type): Promise<boolean> => {
  if (!await backToHome()) return false
  setNavActiveId(nav)
  return true
}

export const navigationTools: AssistantTool[] = [
  {
    name: 'switch_menu',
    description: '切换应用页面：搜索、歌单广场、排行榜、我的列表、设置、正在播放页',
    parameters: {
      type: 'object',
      properties: {
        menu: {
          type: 'string',
          enum: ['search', 'songlist', 'leaderboard', 'my_list', 'now_playing', 'setting'],
          description: 'search=搜索, songlist=歌单广场, leaderboard=排行榜, my_list=我的列表(收藏和自建歌单), now_playing=正在播放页, setting=设置',
        },
      },
      required: ['menu'],
    },
    async handler({ menu }) {
      if (menu == 'now_playing') {
        if (!playerState.musicInfo.id) return fail('当前没有在播放')
        if (commonState.componentIds[COMPONENT_IDS.playDetail]) return ok('已在正在播放页')
        // 歌单详情等页面压在栈上时，先回到主页再打开，避免叠多层
        if (!await backToHome()) return fail('页面未就绪')
        navigations.pushPlayDetailScreen(commonState.componentIds[COMPONENT_IDS.home]!)
        return ok('已打开正在播放页')
      }
      const target = MENU_TO_NAV[String(menu)]
      if (!target) return fail('未知页面')
      if (!await switchNav(target.nav)) return fail('页面未就绪')
      return ok(`已打开${target.label}`)
    },
  },
]
