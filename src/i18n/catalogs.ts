export type LocaleCode = 'zh-CN' | 'en-US'

export const CHUANSHE_I18N_RESOURCES = {
  'zh-CN': {
    common: {
      platformTitle: '传舍消息中心',
      groupMessaging: '消息中心',
      groupShortlink: '短链中心',
      navOverview: '触达总览报表',
      navTemplates: '消息模板',
      navDispatches: '投递与日志',
      navSandbox: '模拟与沙箱收件箱',
      navShortLinks: '短链管理',
      navShortLinkDomains: '短链域名',
      mainMenu: '主菜单',
      userMenu: '用户菜单',
      openNavigation: '打开导航',
      version: '版本',
      connected: '已连接',
      signOut: '退出登录',
      tenantPrefix: '租户',
    },
  },
  'en-US': {
    common: {
      platformTitle: 'Chuanshe Message Center',
      groupMessaging: 'Messaging',
      groupShortlink: 'Short Links',
      navOverview: 'Overview & Reports',
      navTemplates: 'Templates',
      navDispatches: 'Dispatches & Logs',
      navSandbox: 'Sandbox Inbox',
      navShortLinks: 'Short Links',
      navShortLinkDomains: 'Short Link Domains',
      mainMenu: 'Main Menu',
      userMenu: 'User Menu',
      openNavigation: 'Open Navigation',
      version: 'Version',
      connected: 'Connected',
      signOut: 'Sign Out',
      tenantPrefix: 'Tenant',
    },
  },
} as const
