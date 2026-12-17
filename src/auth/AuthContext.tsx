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
        setAuthorized(true)
        return
      }
      if (!readAccessToken() && !isEmbeddedInPortal()) {
        setIdentity('传舍消息管理员')
        setUsername('chuanshe-ops')
        setTenantId('1')
        setTenantCode('control')
        setSuperAdmin(true)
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

  const value = useMemo<ChuansheAuthContextValue>(
    () => ({
      loading,
      authorized,
      identity,
      username,
      tenantId,
      tenantCode,
      superAdmin,
      error,
      login,
      logout,
      refresh,
    }),
    [authorized, error, identity, loading, login, logout, refresh, superAdmin, tenantCode, tenantId, username],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): ChuansheAuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
