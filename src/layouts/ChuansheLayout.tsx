import {
  BarChartOutlined,
  DashboardOutlined,
  FileTextOutlined,
  GlobalOutlined,
  InboxOutlined,
  LinkOutlined,
  LogoutOutlined,
  MessageOutlined,
  SendOutlined,
} from '@ant-design/icons'
import {
  EnterpriseLayout,
  useT,
  type EnterpriseLayoutConfig,
  type EnterpriseNavigationItem,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { Badge, Button, Space, Tag } from 'antd'
import { useMemo } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useChuansheLocale } from '../i18n/locale'

export function ChuansheLayout() {
  const { identity, tenantCode, tenantId, canAccessPage, logout } = useAuth()
  const { isEn, toggleLocale } = useChuansheLocale()
  const t = useT('common')

  const navigation = useMemo<EnterpriseNavigationItem[]>(() => {
    const messagingChildren: EnterpriseNavigationItem[] = [
      { pageId: 'chuanshe.page.overview', item: { key: 'overview', label: t('navOverview'), path: '/workbench', icon: <DashboardOutlined /> } },
      { pageId: 'chuanshe.page.templates', item: { key: 'templates', label: t('navTemplates'), path: '/templates', icon: <FileTextOutlined /> } },
      { pageId: 'chuanshe.page.dispatches', item: { key: 'dispatches', label: t('navDispatches'), path: '/dispatches', icon: <SendOutlined /> } },
      { pageId: 'chuanshe.page.sandbox', item: { key: 'sandbox', label: t('navSandbox'), path: '/sandbox', icon: <InboxOutlined /> } },
    ]
      .filter((entry) => canAccessPage(entry.pageId))
      .map((entry) => entry.item)

    const shortlinkChildren: EnterpriseNavigationItem[] = [
      { pageId: 'chuanshe.page.shortLinkOverview', item: { key: 'shortlink-overview', label: t('navShortLinkOverview'), path: '/short-links/overview', icon: <BarChartOutlined /> } },
      { pageId: 'chuanshe.page.shortLinks', item: { key: 'shortlinks', label: t('navShortLinks'), path: '/short-links', icon: <LinkOutlined /> } },
      { pageId: 'chuanshe.page.shortLinkDomains', item: { key: 'shortlink-domains', label: t('navShortLinkDomains'), path: '/short-links/domains', icon: <GlobalOutlined /> } },
    ]
      .filter((entry) => canAccessPage(entry.pageId))
      .map((entry) => entry.item)

    const topGroups: EnterpriseNavigationItem[] = []
    if (messagingChildren.length > 0) {
      topGroups.push({
        key: 'group-messaging',
        label: t('groupMessaging'),
        icon: <MessageOutlined />,
        children: messagingChildren,
      })
    }
    if (shortlinkChildren.length > 0) {
      topGroups.push({
        key: 'group-shortlink',
        label: t('groupShortlink'),
        icon: <LinkOutlined />,
        children: shortlinkChildren,
      })
    }
    return topGroups
  }, [canAccessPage, t])

  const wujieProps = window.$wujie?.props
  const workbenchMode = wujieProps?.workbenchHost !== undefined
  const embedded = wujieProps?.embedded === true

  const baseConfig: EnterpriseLayoutConfig = {
    platformName: t('platformTitle'),
    logo: (
      <img
        src={`${import.meta.env.BASE_URL}favicon.png`}
        alt="Chuanshe"
        width={28}
        height={28}
        style={{ display: 'block' }}
      />
    ),
    navigation,
    labels: {
      mainMenu: t('mainMenu'),
      userMenu: t('userMenu'),
      openNavigation: t('openNavigation'),
      version: t('version'),
    },
    actions: (
      <Space size={12}>
        <Button size="small" type="text" icon={<GlobalOutlined />} onClick={toggleLocale}>
          {isEn ? '中文' : 'EN'}
        </Button>
        <Tag color="blue">{tenantCode || `${t('tenantPrefix')} #${tenantId}`}</Tag>
        <Badge status="success" text={t('connected')} />
      </Space>
    ),
    user: {
      name: identity,
      menu: [{ key: 'logout', label: t('signOut'), icon: <LogoutOutlined />, onClick: logout }],
    },
    footer: { version: '0.1.0' },
    contentStyle: {
      height: '100%',
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      padding: 12,
    },
  }

  const layoutConfig: EnterpriseLayoutConfig = workbenchMode
    ? { ...baseConfig, layoutMode: 'content', hideHeader: true, hideFooter: true }
    : embedded
      ? { ...baseConfig, layoutMode: 'embedded', hideHeader: true, hideFooter: true }
      : baseConfig

  return (
    <EnterpriseLayout config={layoutConfig}>
      <div
        data-workbench-app="chuanshe"
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: '1 1 0%',
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        <Outlet />
      </div>
    </EnterpriseLayout>
  )
}
