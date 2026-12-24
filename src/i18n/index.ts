import {
  createStellarAppI18n,
  TIANSHU_LOCALE_CHANGE_EVENT,
  TIANSHU_LOCALE_STORAGE_KEY,
  usePlatformLocale,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { CHUANSHE_APP_CODE } from '../permissions/codes'
import { chuansheCatalogs } from './catalogs'

export const CHUANSHE_RUNTIME_PAGE_CODES = ['common', 'chuanshe.common'] as const

export const chuansheI18n = createStellarAppI18n({
  appCode: CHUANSHE_APP_CODE,
  catalogs: chuansheCatalogs,
  runtimePageCodes: CHUANSHE_RUNTIME_PAGE_CODES,
})

export const useChuansheLocale = usePlatformLocale
export const useChuanshePageI18n = chuansheI18n.usePageI18n

export { TIANSHU_LOCALE_CHANGE_EVENT, TIANSHU_LOCALE_STORAGE_KEY }
export { chuansheCatalogs, CHUANSHE_I18N_RESOURCES, type LocaleCode } from './catalogs'
