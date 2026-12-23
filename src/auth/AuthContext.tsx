import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  isEmbeddedInPortal,
  loadChuansheStaffProfile,
  readAccessToken,
  TIANQUAN_TOKEN_KEY,
} from './chuansheAuth'

export interface ChuansheAuthContextValue {
  readonly loading: boolean
  readonly authorized: boolean
  readonly identity: string
  readonly username: string
  readonly tenantId: string
  readonly tenantCode: string
  readonly superAdmin: boolean
  readonly pageCodes: readonly string[]
  readonly permissions: readonly string[]
  readonly canAccessPage: (pageId: string) => boolean
  readonly canPerform: (actionCode: string) => boolean
  readonly error?: string
  readonly login: () => void
  readonly logout: () => void
  readonly refresh: () => Promise<void>
}

const AuthContext = createContext<ChuansheAuthContextValue | null>(null)

export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [identity, setIdentity] = useState('消息管理员')
  const [username, setUsername] = useState('admin')
  const [tenantId, setTenantId] = useState('1')
  const [tenantCode, setTenantCode] = useState('control')
  const [superAdmin, setSuperAdmin] = useState(true)
  const [pageCodes, setPageCodes] = useState<readonly string[]>([])
  const [permissions, setPermissions] = useState<readonly string[]>([])
  const [error, setError] = useState<string | undefined>(undefined)

  const bootstrap = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError(undefined)
    try {
      const profile = await loadChuansheStaffProfile(signal)
      if (profile) {
        if (signal?.aborted) return
        setIdentity(profile.displayName)
        setUsername(profile.username)
        setTenantId(profile.tenantId)
        setTenantCode(profile.tenantCode || (profile.tenantId === '1' ? 'control' : ''))
        setSuperAdmin(profile.superAdmin)
        setPageCodes(profile.pageCodes)
        setPermissions(profile.permissions)
        setAuthorized(true)
        return
      }
      if (!readAccessToken() && !isEmbeddedInPortal()) {
        setIdentity('传舍消息管理员')
        setUsername('chuanshe-ops')
        setTenantId('1')
        setTenantCode('control')
        setSuperAdmin(true)
        setPageCodes([])
        setPermissions([])
        setAuthorized(true)
        return
      }
      setAuthorized(false)
    } catch (err) {
      if (signal?.aborted) return
      setAuthorized(false)
      setError(err instanceof Error ? err.message : '身份认证状态校验失败')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        void bootstrap(controller.signal)
      }
    })
    return () => controller.abort()
  }, [bootstrap])

  const login = useCallback(() => {
    window.location.assign('/portal/')
  }, [])

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(TIANQUAN_TOKEN_KEY)
    } catch {
      // ignore
    }
    setAuthorized(false)
    if (!isEmbeddedInPortal()) {
      window.location.assign('/portal/')
    }
  }, [])

  const refresh = useCallback(async () => {
    await bootstrap()
  }, [bootstrap])

  const canAccessPage = useCallback(
    (pageId: string): boolean => {
      if (superAdmin) return true
      const scopedPages = pageCodes.filter((c) => c.startsWith('chuanshe.page.'))
      if (scopedPages.length === 0) return true
      return scopedPages.includes(pageId)
    },
    [pageCodes, superAdmin],
  )

  const canPerform = useCallback(
    (actionCode: string): boolean => {
      if (superAdmin) return true
      if (permissions.length === 0) return true
      return permissions.includes(actionCode)
    },
    [permissions, superAdmin],
  )

  const value = useMemo<ChuansheAuthContextValue>(
    () => ({
      loading,
      authorized,
      identity,
      username,
      tenantId,
      tenantCode,
      superAdmin,
      pageCodes,
      permissions,
      canAccessPage,
      canPerform,
      error,
      login,
      logout,
      refresh,
    }),
    [
      authorized,
      canAccessPage,
      canPerform,
      error,
      identity,
      loading,
      login,
      logout,
      pageCodes,
      permissions,
      refresh,
      superAdmin,
      tenantCode,
      tenantId,
      username,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): ChuansheAuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
