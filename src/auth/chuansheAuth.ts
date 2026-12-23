const PLATFORM_KEY = 'chuanshe'
export const TIANQUAN_TOKEN_KEY = 'stellar.tianquan.access_token'
const TIANQUAN_SESSION_HINT_KEY = 'stellar.tianquan.session_active'

interface StellarTianquanAuthBridge {
  readonly getAccessToken: () => string | null
  readonly ensureFreshAccessToken: (signal?: AbortSignal) => Promise<string | null>
  readonly getTenantCode: () => string
}

interface HostAwareWindow extends Window {
  __STELLAR_TIANQUAN_AUTH__?: StellarTianquanAuthBridge
  __WUJIE_RAW_WINDOW__?: HostAwareWindow
}

export interface ChuansheStaffProfile {
  readonly tenantId: string
  readonly tenantCode: string
  readonly superAdmin: boolean
  readonly username: string
  readonly displayName: string
  readonly pageCodes: readonly string[]
  readonly permissions: readonly string[]
}

let cachedToken: string | null = null
let cachedExpMs: number | null = null

export function isEmbeddedInPortal(): boolean {
  return window.__POWERED_BY_WUJIE__ === true || window.$wujie?.props?.embedded === true
}

function locateBridge(): StellarTianquanAuthBridge | null {
  if (typeof window === 'undefined') return null
  const win = window as HostAwareWindow
  if (win.__STELLAR_TIANQUAN_AUTH__) return win.__STELLAR_TIANQUAN_AUTH__
  try {
    if (win.parent && win.parent !== window) {
      const parentBridge = (win.parent as HostAwareWindow).__STELLAR_TIANQUAN_AUTH__
      if (parentBridge) return parentBridge
    }
  } catch {
    // cross-origin ignore
  }
  try {
    const rawParent = win.__WUJIE_RAW_WINDOW__?.parent as HostAwareWindow | undefined
    if (rawParent?.__STELLAR_TIANQUAN_AUTH__) return rawParent.__STELLAR_TIANQUAN_AUTH__
  } catch {
    // ignore
  }
  return null
}

function decodeExpMs(token: string): number | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const norm = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4)
    const claims = JSON.parse(atob(padded)) as { readonly exp?: unknown }
    return typeof claims.exp === 'number' && Number.isFinite(claims.exp) ? claims.exp * 1000 : null
  } catch {
    return null
  }
}

export function readAccessToken(): string | null {
  const bridge = locateBridge()
  if (bridge) {
    const t = bridge.getAccessToken()
    if (t?.trim()) return t.trim()
  }
  try {
    const stored = localStorage.getItem(TIANQUAN_TOKEN_KEY)
    if (stored?.trim()) {
      cachedToken = stored.trim()
      cachedExpMs = decodeExpMs(cachedToken)
      return cachedToken
    }
  } catch {
    // ignore
  }
  return cachedToken
}

export async function ensureAccessToken(signal?: AbortSignal): Promise<string | null> {
  const bridge = locateBridge()
  if (bridge) {
    const fresh = await bridge.ensureFreshAccessToken(signal)
    if (fresh) return fresh
  }
  const current = readAccessToken()
  if (current && (!cachedExpMs || cachedExpMs - Date.now() > 30_000)) {
    return current
  }
  if (isEmbeddedInPortal()) return current
  let hasHint = Boolean(current)
  if (!hasHint) {
    try {
      hasHint = localStorage.getItem(TIANQUAN_SESSION_HINT_KEY) === '1'
    } catch {
      hasHint = false
    }
  }
  if (!hasHint) return null

  try {
    const resp = await globalThis.fetch('/tianquan/api/v1/tianquan/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-Tianquan-Requested-By': 'stellar-web' },
      signal,
    })
    if (!resp.ok) {
      if (resp.status === 401 || resp.status === 403) {
        cachedToken = null
        cachedExpMs = null
      }
      return null
    }
    const body = (await resp.json()) as {
      readonly success?: boolean
      readonly data?: { readonly accessToken?: string; readonly expiresIn?: number }
    }
    const refreshed = body.data?.accessToken?.trim()
    if (!body.success || !refreshed) return null
    cachedToken = refreshed
    cachedExpMs =
      decodeExpMs(refreshed) ??
      (body.data?.expiresIn ? Date.now() + body.data.expiresIn * 1000 : null)
    return refreshed
  } catch {
    return current
  }
}

export async function loadChuansheStaffProfile(
  signal?: AbortSignal,
): Promise<ChuansheStaffProfile | null> {
  const token = await ensureAccessToken(signal)
  if (!token) return null
  const resp = await globalThis.fetch('/tianquan/api/v1/tianquan/me/permissions', {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    credentials: 'same-origin',
    signal,
  })
  if (!resp.ok) return null
  const body = (await resp.json()) as {
    readonly success?: boolean
    readonly data?: {
      readonly tenantId?: number
      readonly tenantCode?: string
      readonly superAdmin?: boolean
      readonly username?: string
      readonly realName?: string
      readonly subscribedApps?: string[]
      readonly pageCodes?: string[]
      readonly actionCodes?: string[]
    }
  }
  const me = body.data
  if (!body.success || !me?.tenantId) return null
  const superAdmin = Boolean(me.superAdmin)
  const apps = Array.isArray(me.subscribedApps) ? me.subscribedApps : []
  if (!superAdmin && apps.length > 0 && !apps.includes(PLATFORM_KEY)) {
    return null
  }
  return {
    tenantId: String(me.tenantId),
    tenantCode: (me.tenantCode || '').trim(),
    superAdmin,
    username: (me.username || 'admin').trim(),
    displayName: (me.realName || me.username || '消息管理员').trim(),
    pageCodes: Array.isArray(me.pageCodes) ? me.pageCodes : [],
    permissions: Array.isArray(me.actionCodes) ? me.actionCodes : [],
  }
}

export async function buildChuansheAuthHeaders(
  signal?: AbortSignal,
): Promise<Record<string, string>> {
  const token = await ensureAccessToken(signal)
  return token ? { Authorization: `Bearer ${token}` } : {}
}
