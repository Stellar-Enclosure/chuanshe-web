import { changeLanguage, initI18n } from '@stellar-enclosure/stellar-enclosure-web-shared'
import i18next from 'i18next'
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { CHUANSHE_I18N_RESOURCES, type LocaleCode } from './catalogs'

const STORAGE_KEY = 'stellar.portal.tianshu.locale'
const LOCALE_EVENT = 'stellar:locale-change'

let activeLocale: LocaleCode = 'zh-CN'
const listeners = new Set<() => void>()

function notify(): void {
  for (const fn of listeners) fn()
}

function normalize(raw: unknown): LocaleCode {
  return typeof raw === 'string' && raw.trim().toLowerCase().startsWith('en') ? 'en-US' : 'zh-CN'
}

export function readPreferredLocale(): LocaleCode {
  const hostPref = window.$wujie?.props?.tianshuLocaleHost?.getPreferredLocale()
  if (hostPref) return normalize(hostPref)
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return normalize(saved)
  } catch {
    // ignore
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en')
    ? 'en-US'
    : 'zh-CN'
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
  })
  registerBundles()
  notify()
  return initial
}

export async function switchChuansheLocale(next: string, broadcast = true): Promise<boolean> {
  const normalized = normalize(next)
  const changed = activeLocale !== normalized
  activeLocale = normalized
  registerBundles()
  await changeLanguage(normalized)
  if (broadcast) {
    try {
      localStorage.setItem(STORAGE_KEY, normalized)
      window.dispatchEvent(new CustomEvent(LOCALE_EVENT, { detail: normalized }))
    } catch {
      // ignore
    }
  }
  if (changed) notify()
  return true
}

export function useChuansheLocale() {
  const locale = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
    () => activeLocale,
    () => activeLocale,
  )

  useEffect(() => {
    const host = window.$wujie?.props?.tianshuLocaleHost
    const disconnect = host?.connect({
      locale: activeLocale,
      locales: ['zh-CN', 'en-US'],
      changeLocale: (next: string) => switchChuansheLocale(next, false),
    })
    return () => disconnect?.()
  }, [])

  const toggleLocale = useCallback(() => {
    void switchChuansheLocale(activeLocale === 'en-US' ? 'zh-CN' : 'en-US', true)
  }, [])

  return {
    locale,
    isEn: locale === 'en-US',
    toggleLocale,
  }
}
