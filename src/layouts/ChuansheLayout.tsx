import {
  DashboardOutlined,
  FileTextOutlined,
  GlobalOutlined,
  InboxOutlined,
  LogoutOutlined,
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
  const { identity, tenantCode, tenantId, logout } = useAuth()
  const { isEn, toggleLocale } = useChuansheLocale()
  const t = useT('common')

  const navigation = useMemo<EnterpriseNavigationItem[]>(
    () => [
      { key: 'overview', label: t('navOverview'), path: '/workbench', icon: <DashboardOutlined /> },
      { key: 'templates', label: t('navTemplates'), path: '/templates', icon: <FileTextOutlined /> },
      { key: 'dispatches', label: t('navDispatches'), path: '/dispatches', icon: <SendOutlined /> },
      { key: 'sandbox', label: t('navSandbox'), path: '/sandbox', icon: <InboxOutlined /> },
    ],
    [t],
  )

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
