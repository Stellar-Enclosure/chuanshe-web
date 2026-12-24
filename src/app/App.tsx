import {
  StellarConsoleApp,
  type StellarConsoleConfig,
  type WorkbenchHost,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import type { QueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { chuansheI18n } from '../i18n'
import { CHUANSHE_APP_CODE } from '../permissions/codes'
import {
  CHUANSHE_CONSOLE_GROUPS,
  CHUANSHE_CONSOLE_PAGES,
  CHUANSHE_CONSOLE_REDIRECTS,
} from './pages'

export interface ChuansheAppProps {
  readonly workbenchHost?: WorkbenchHost
  readonly queryClient?: QueryClient
  readonly queryRetry?: number | boolean
}

export const CHUANSHE_CONSOLE_CONFIG: StellarConsoleConfig = {
  appCode: CHUANSHE_APP_CODE,
  basePath: import.meta.env.VITE_BASE_PATH || '/chuanshe/',
  defaultPath: '/workbench',
  titleZh: '传舍消息中心',
  titleEn: 'Chuanshe Message Center',
  shortNameZh: '传舍',
  shortNameEn: 'Chuanshe',
  version: '0.1.0',
  tenantTagColor: 'blue',
  langToggleTestId: 'chuanshe-lang-toggle',
  groups: CHUANSHE_CONSOLE_GROUPS,
  pages: CHUANSHE_CONSOLE_PAGES,
  redirects: CHUANSHE_CONSOLE_REDIRECTS,
  i18n: chuansheI18n,
  i18nNamespace: 'common',
  localDevFallbackProfile: {
    tenantId: '1',
    tenantCode: 'control',
    superAdmin: true,
    username: 'chuanshe-ops',
    displayName: '传舍消息管理员',
    subscribedApps: [CHUANSHE_APP_CODE],
  },
  dashboardSkeleton: {
    kpiCount: 6,
    chartColumns: [15, 9],
    tableColumns: [12, 12],
  },
}

export default function App({ workbenchHost, queryClient, queryRetry }: ChuansheAppProps = {}) {
  const config = useMemo<StellarConsoleConfig>(
    () => ({
      ...CHUANSHE_CONSOLE_CONFIG,
      ...(workbenchHost !== undefined ? { workbenchHost } : {}),
      ...(queryClient !== undefined ? { queryClient } : {}),
      ...(queryRetry !== undefined ? { queryRetry } : {}),
    }),
    [queryClient, queryRetry, workbenchHost],
  )
  return <StellarConsoleApp config={config} />
}
