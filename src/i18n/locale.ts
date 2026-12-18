import { changeLanguage, initI18n } from '@stellar-enclosure/stellar-enclosure-web-shared'
import i18next from 'i18next'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { CHUANSHE_I18N_RESOURCES, type LocaleCode } from './catalogs'

export const LOCALE_STORAGE_KEY = 'stellar.portal.tianshu.locale'
export const LOCALE_CHANGE_EVENT = 'stellar:locale-change'
export const SUPPORTED_LOCALES: readonly LocaleCode[] = ['zh-CN', 'en-US']
export const CHUANSHE_APP_CODE = 'chuanshe'
export const CHUANSHE_RUNTIME_PAGE_CODES: readonly string[] = ['common', 'chuanshe.common']

const RUNTIME_CACHE_TTL_MS = 30_000

export interface TianshuRuntimePagesPayload {
  readonly locale: string
  readonly defaultLocale: string
  readonly pages: Readonly<Record<string, Readonly<Record<string, string>>>>
  readonly elements: Readonly<Record<string, string>>
}

interface CachedRuntimePages {
  readonly data: TianshuRuntimePagesPayload
  readonly expiresAt: number
}

const runtimePagesCache = new Map<string, CachedRuntimePages>()
const inflightRuntimePages = new Map<string, Promise<TianshuRuntimePagesPayload>>()

let activeLocale: LocaleCode = 'zh-CN'
let runtimeOverlayRevision = 0
const listeners = new Set<() => void>()

function notify(): void {
  for (const fn of listeners) fn()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalize(raw: unknown): LocaleCode {
  if (typeof raw === 'string') {
    return raw.trim().toLowerCase().startsWith('en') ? 'en-US' : 'zh-CN'
  }
  if (isRecord(raw) && typeof raw.locale === 'string') {
    return raw.locale.trim().toLowerCase().startsWith('en') ? 'en-US' : 'zh-CN'
  }
  return 'zh-CN'
}

function resolveAccessToken(): string | null {
  const keys = ['stellar.tianquan.access_token', 'tianquan_access_token', 'access_token']
  for (const key of keys) {
    try {
      const value = window.sessionStorage.getItem(key) || window.localStorage.getItem(key)
      if (value && value.trim()) return value.trim()
    } catch {
      // ignore storage access errors
    }
  }
  return null
}

export function readPreferredLocale(): LocaleCode {
  const hostPref = window.$wujie?.props?.tianshuLocaleHost?.getPreferredLocale()
  if (hostPref) return normalize(hostPref)
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    if (saved) return normalize(saved)
  } catch {
    // ignore storage access errors
  }
  try {
    if (window.parent && window.parent !== window) {
      const parentSaved = window.parent.localStorage.getItem(LOCALE_STORAGE_KEY)
      if (parentSaved) return normalize(parentSaved)
    }
  } catch {
    // ignore cross-origin parent access
  }
  return 'zh-CN'
}

function registerBundles(): void {
  for (const [lng, nsMap] of Object.entries(CHUANSHE_I18N_RESOURCES)) {
    for (const [ns, bundle] of Object.entries(nsMap)) {
      if (i18next.isInitialized) {
        i18next.addResourceBundle(lng, ns, bundle, true, true)
      }
    }
  }
}

function extractCleanStringMap(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {}
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' && v.trim()) {
      out[k] = v
    }
  }
  return out
}

export async function fetchTianshuRuntimePages(options: {
  readonly locale: LocaleCode
  readonly pageCodes?: readonly string[]
  readonly appCode?: string
  readonly signal?: AbortSignal
  readonly force?: boolean
}): Promise<TianshuRuntimePagesPayload> {
  const locale = normalize(options.locale)
  const appCode = (options.appCode ?? CHUANSHE_APP_CODE).trim()
  const codes = [
    ...new Set(
      (options.pageCodes ?? CHUANSHE_RUNTIME_PAGE_CODES).map((c) => c.trim()).filter(Boolean),
    ),
  ]
  if (codes.length === 0 || typeof globalThis.fetch !== 'function') {
    return { locale, defaultLocale: 'zh-CN', pages: {}, elements: {} }
  }

  const cacheKey = `${appCode}|${locale}|${codes.join(',')}`
  const now = Date.now()
  if (!options.force) {
    const cached = runtimePagesCache.get(cacheKey)
    if (cached && cached.expiresAt > now) {
      return cached.data
    }
    const inflight = inflightRuntimePages.get(cacheKey)
    if (inflight) {
      return inflight
    }
  }

  const query = `pageCodes=${codes.map((c) => encodeURIComponent(c)).join(',')}&locale=${encodeURIComponent(locale)}&appCode=${encodeURIComponent(appCode)}`
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Language': locale,
  }
  const token = resolveAccessToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const req = globalThis
    .fetch(`/tianshu/api/v1/tianshu/i18n/runtime/pages?${query}`, {
      method: 'GET',
      headers,
      credentials: 'same-origin',
      signal: options.signal,
    })
    .then(async (resp) => {
      if (!resp.ok) {
        throw new Error(`Tianshu runtime i18n failed (${resp.status})`)
      }
      const raw: unknown = await resp.json()
      if (!isRecord(raw) || raw.success === false || !isRecord(raw.data)) {
        throw new Error('Invalid Tianshu runtime i18n payload')
      }
      const data = raw.data
      const pages: Record<string, Record<string, string>> = {}
      if (isRecord(data.pages)) {
        for (const [pageCode, entries] of Object.entries(data.pages)) {
          const clean = extractCleanStringMap(entries)
          if (Object.keys(clean).length > 0) {
            pages[pageCode] = clean
          }
        }
      }
      const elements = extractCleanStringMap(data.elements)
      const result: TianshuRuntimePagesPayload = {
        locale: typeof data.locale === 'string' ? data.locale : locale,
        defaultLocale: typeof data.defaultLocale === 'string' ? data.defaultLocale : 'zh-CN',
        pages,
        elements,
      }
      runtimePagesCache.set(cacheKey, { data: result, expiresAt: Date.now() + RUNTIME_CACHE_TTL_MS })
      return result
    })
    .finally(() => {
      inflightRuntimePages.delete(cacheKey)
    })

  inflightRuntimePages.set(cacheKey, req)
  return req
}

export async function applyTianshuRuntimeOverlay(
  locale: LocaleCode,
  signal?: AbortSignal,
): Promise<void> {
  try {
    const payload = await fetchTianshuRuntimePages({
      locale,
      pageCodes: CHUANSHE_RUNTIME_PAGE_CODES,
      appCode: CHUANSHE_APP_CODE,
      signal,
    })
    if (!i18next.isInitialized) return
    let mergedAny = false
    for (const [pageCode, entries] of Object.entries(payload.pages)) {
      if (Object.keys(entries).length === 0) continue
      i18next.addResourceBundle(locale, pageCode, entries, true, true)
      if (pageCode === `${CHUANSHE_APP_CODE}.common`) {
        i18next.addResourceBundle(locale, 'common', entries, true, true)
      }
      mergedAny = true
    }
    if (!mergedAny && Object.keys(payload.elements).length > 0) {
      i18next.addResourceBundle(locale, 'common', payload.elements, true, true)
      mergedAny = true
    }
    if (mergedAny) {
      runtimeOverlayRevision += 1
      i18next.emit('loaded', { [locale]: true })
      notify()
    }
  } catch {
    // Silent non-blocking fallback to bundled ZH/EN catalog
  }
}

export function resetTianshuRuntimeI18nCacheForTests(): void {
  runtimePagesCache.clear()
  inflightRuntimePages.clear()
  runtimeOverlayRevision = 0
}

export function bootstrapChuansheI18n(): LocaleCode {
  const initial = readPreferredLocale()
  activeLocale = initial
  void initI18n({
    defaultNS: 'common',
    lng: initial,
    resources: CHUANSHE_I18N_RESOURCES,
  }).then(async () => {
    registerBundles()
    if (i18next.language !== activeLocale) {
      await changeLanguage(activeLocale)
    }
    notify()
    void applyTianshuRuntimeOverlay(activeLocale)
  })
  registerBundles()
  notify()
  return initial
}

export async function switchChuansheLocale(next: unknown, broadcast = true): Promise<boolean> {
  const normalized = normalize(next)
  const changed = activeLocale !== normalized
  activeLocale = normalized
  registerBundles()
  if (i18next.isInitialized) {
    await changeLanguage(normalized)
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized
  }
  if (broadcast) {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, normalized)
    } catch {
      // ignore
    }
    try {
      window.dispatchEvent(new CustomEvent(LOCALE_CHANGE_EVENT, { detail: normalized }))
    } catch {
      // ignore
    }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.localStorage.setItem(LOCALE_STORAGE_KEY, normalized)
        window.parent.dispatchEvent(new CustomEvent(LOCALE_CHANGE_EVENT, { detail: normalized }))
      }
    } catch {
      // ignore cross-origin parent
    }
  }
  if (changed) notify()
  void applyTianshuRuntimeOverlay(normalized)
  return true
}

let bridgeRefCount = 0
let bridgeCleanup: (() => void) | undefined

function attachGlobalLocaleBridge(): () => void {
  bridgeRefCount += 1
  if (bridgeRefCount === 1) {
    const initial = readPreferredLocale()
    if (initial !== activeLocale) {
      void switchChuansheLocale(initial, false)
    } else {
      void applyTianshuRuntimeOverlay(initial)
    }

    const host = window.$wujie?.props?.tianshuLocaleHost
    const disconnectHost = host?.connect({
      locale: activeLocale,
      locales: SUPPORTED_LOCALES,
      changeLocale: (next: string) => switchChuansheLocale(next, false),
    })

    const handleStorage = (ev: StorageEvent) => {
      if (!ev.key || ev.key === LOCALE_STORAGE_KEY) {
        void switchChuansheLocale(readPreferredLocale(), false)
      }
    }
    const handleCustom = (ev: Event) => {
      const detail = (ev as CustomEvent<unknown>).detail
      const next = detail ? normalize(detail) : readPreferredLocale()
      void switchChuansheLocale(next, false)
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener(LOCALE_CHANGE_EVENT, handleCustom)

    let removeParentListener: (() => void) | undefined
    try {
      if (window.parent && window.parent !== window) {
        const parentWin = window.parent
        parentWin.addEventListener(LOCALE_CHANGE_EVENT, handleCustom)
        removeParentListener = () =>
          parentWin.removeEventListener(LOCALE_CHANGE_EVENT, handleCustom)
      }
    } catch {
      // ignore cross-origin parent
    }

    bridgeCleanup = () => {
      disconnectHost?.()
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener(LOCALE_CHANGE_EVENT, handleCustom)
      removeParentListener?.()
    }
  }

  return () => {
    bridgeRefCount = Math.max(0, bridgeRefCount - 1)
    if (bridgeRefCount === 0) {
      bridgeCleanup?.()
      bridgeCleanup = undefined
    }
  }
}

function getLocaleSnapshotKey(): string {
  return `${activeLocale}:${runtimeOverlayRevision}`
}

export function useChuansheLocale() {
  const snapshotKey = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
    getLocaleSnapshotKey,
    getLocaleSnapshotKey,
  )
  const locale = (snapshotKey.split(':')[0] || activeLocale) as LocaleCode

  useEffect(() => attachGlobalLocaleBridge(), [])

  const setLocale = useCallback((next: LocaleCode) => {
    void switchChuansheLocale(next, true)
  }, [])

  const toggleLocale = useCallback(() => {
    void switchChuansheLocale(activeLocale === 'en-US' ? 'zh-CN' : 'en-US', true)
  }, [])

  return {
    locale,
    isEn: locale === 'en-US',
    setLocale,
    toggleLocale,
  }
}

export function useChuanshePageI18n(pageCodes: readonly string[] = CHUANSHE_RUNTIME_PAGE_CODES) {
  const { locale, isEn, setLocale, toggleLocale } = useChuansheLocale()
  const codesKey = pageCodes.join(',')
  const [elements, setElements] = useState<Readonly<Record<string, string>>>({})

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const codes = codesKey.split(',').filter(Boolean)
    void fetchTianshuRuntimePages({
      locale,
      pageCodes: codes,
      appCode: CHUANSHE_APP_CODE,
      signal: controller.signal,
    })
      .then((payload) => {
        if (active) setElements(payload.elements)
      })
      .catch(() => {
        if (active) setElements({})
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [locale, codesKey])

  const t = useCallback(
    (key: string, fallbackText?: string): string => elements[key] ?? fallbackText ?? key,
    [elements],
  )

  return useMemo(
    () => ({ locale, isEn, setLocale, toggleLocale, elements, t }),
    [locale, isEn, setLocale, toggleLocale, elements, t],
  )
}
