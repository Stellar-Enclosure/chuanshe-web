import {
  createStellarApiClient,
  type StellarRecordsPageResult,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { chuansheI18n } from '../../i18n'
import { CHUANSHE_APP_CODE } from '../../permissions/codes'

export type ChuanshePageData<T> = StellarRecordsPageResult<T>

export interface MetricCountItem {
  readonly code: string
  readonly count: number
}

export const chuansheApiClient = createStellarApiClient({
  defaultBasePath: import.meta.env.VITE_BASE_PATH || '/chuanshe/',
  apiPathPrefix: '/api/v1/chuanshe/admin',
  appCode: CHUANSHE_APP_CODE,
  getLocale: () => chuansheI18n.getLocale(),
})
