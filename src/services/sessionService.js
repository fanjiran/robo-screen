import { getToken, removeToken, setToken, setTokenExpire, isTokenExpired, isTokenExpiringSoon } from '@/utils/auth'
import { defaultLogin, refreshToken } from '@/api/index'
import store from '@/store'

/**
 * 简单的 token 状态检测
 * 返回 'noToken' | 'expired' | 'expiringSoon' | 'valid'
 */
export function checkTokenStatus() {
  const token = getToken()
  if (!token) return 'noToken'
  if (isTokenExpired()) return 'expired'
  if (isTokenExpiringSoon()) return 'expiringSoon'
  return 'valid'
}

function parseTokenResponse(response) {
  let token = null
  let expiresIn = null
  if (response) {
    if (response.code === 200 && response.data) {
      const d = response.data
      if (typeof d === 'string') {
        token = d
      } else if (typeof d === 'object') {
        token = d.access_token || d.token || d.refresh_token || null
        expiresIn = d.expires_in || d.expires || d.ttl || null
      }
    } else {
      const d = response.data || response
      if (d) {
        token = d.access_token || d.token || (typeof d === 'string' ? d : null)
        expiresIn = d.expires_in || d.expires || d.ttl || null
      }
    }
  }
  return { token, expiresIn }
}

export async function performRefreshTokenService() {
  const response = await refreshToken()
  const { token, expiresIn } = parseTokenResponse(response)
  if (!token) throw new Error('刷新token响应无法解析')
  setToken(token)
  if (expiresIn) setTokenExpire(expiresIn)
  return { token, expiresIn, raw: response }
}

export async function performDefaultLoginService() {
  const response = await defaultLogin()
  const { token, expiresIn } = parseTokenResponse(response)
  if (!token) throw new Error('登录响应无法解析')
  setToken(token)
  if (expiresIn) setTokenExpire(expiresIn)
  return { token, expiresIn, raw: response }
}

/**
 * 初始化会话：在应用启动时调用，确保尽可能有有效 token
 * - 如果无 token：执行默认登录
 * - 如果 token 已过期：执行默认登录
 * - 如果 token 即将过期：尝试刷新（失败则默认登录）
 */
export async function initializeSession() {
  const status = checkTokenStatus()
  try {
    if (status === 'valid') {
      const t = getToken()
      // ensure vuex has token
      try { store.dispatch('Login', t) } catch (e) { console.warn(e) }
      return { status: 'valid', token: t }
    }

    if (status === 'expired') {
      const res = await performDefaultLoginService()
      try { store.dispatch('Login', res.token) } catch (e) { console.warn(e) }
      return { status: 'loggedIn', token: res.token }
    }

    if (status === 'expiringSoon') {
      try {
        const res = await performRefreshTokenService()
        try { store.dispatch('Login', res.token) } catch (e) { console.warn(e) }
        return { status: 'refreshed', token: res.token }
      } catch (e) {
        const res = await performDefaultLoginService()
        try { store.dispatch('Login', res.token) } catch (ex) { console.warn(ex) }
        return { status: 'loggedIn', token: res.token }
      }
    }

    // noToken
    const res = await performDefaultLoginService()
    try { store.dispatch('Login', res.token) } catch (e) { console.warn(e) }
    return { status: 'loggedIn', token: res.token }
  } catch (err) {
    // 如果初始化失败，清理 token 并抛错由调用方决定如何处理
    try { removeToken() } catch (e) { console.warn(e) }
    throw err
  }
}


