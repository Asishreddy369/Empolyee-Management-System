import { useCallback, useEffect, useMemo, useState } from 'react'
import { clearAuthToken, getAuthToken, setAuthToken } from './tokenStorage.js'
import { AuthContext } from "./authContextValue.js";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken())
  const [user, setUser] = useState(null)
  const [member, setMember] = useState(null)
  const [status, setStatus] = useState('loading')

  // ---------- APPLY SESSION ----------
  const applySession = useCallback((data) => {
    setAuthToken(data.token)
    setToken(data.token)
    setUser(data.user)
    setMember(data.user)
    setStatus('ready')
  }, [])

  // ---------- AUTO REFRESH ----------
  const refresh = useCallback(async () => {
    const currentToken = getAuthToken()

    if (!currentToken) {
      setUser(null)
      setMember(null)
      setToken(null)
      setStatus('ready')
      return
    }

    // Demo mode user
    setUser({
      name: "Admin",
      email: "admin@gmail.com",
      phone: "9999999999"
    })

    setMember({
      name: "Admin",
      email: "admin@gmail.com",
      phone: "9999999999"
    })

    setStatus('ready')
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      void refresh()
    }, 0)
    return () => clearTimeout(timer)
  }, [refresh])

  // ---------- LOGIN (DEMO MODE) ----------
  const signIn = useCallback(async () => {
    const fakeData = {
      token: "demo-token",
      user: {
        name: "Admin",
        email: "admin@gmail.com",
        phone: "9999999999"
      }
    }

    applySession(fakeData)
    return fakeData
  }, [applySession])

  // ---------- OTP LOGIN (DEMO MODE) ----------
  const signInWithOtp = useCallback(async () => {
    return signIn()
  }, [signIn])

  // ---------- LOGOUT ----------
  const signOut = useCallback(async () => {
    clearAuthToken()
    setToken(null)
    setUser(null)
    setMember(null)
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      member,
      status,
      signIn,
      signInWithOtp,
      signOut,
      refresh,
    }),
    [token, user, member, status, signIn, signInWithOtp, signOut, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
