import axios from 'axios'
import { setToken, removeToken, setTokenExpire } from '@/utils/auth'

const baseURL = process.env.VUE_APP_BASE_API || ''

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 刷新 token：增加超时与重试机制，避免单次网络波动导致页面大量错误
 * - timeout: 60s
 * - attempts: 3 (首次 + 2 次重试)
 * - backoff: 500ms, 1000ms
 */
export async function refreshTokenRequest() {
  const url = `${baseURL}/auth/refresh`
  const maxAttempts = 3
  const timeoutMs = 60000
  let lastErr = null

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const resp = await axios.post(url, {}, { timeout: timeoutMs })
      const payload = resp && resp.data ? resp.data : null

      let token = null
      let expiresIn = null
      if (payload && typeof payload !== 'string') {
        token = payload.token || payload.accessToken || (payload.data && (payload.data.token || payload.data.accessToken))
        expiresIn = payload.expires_in || (payload.data && payload.data.expires_in)
      }

      if (!token) {
        throw new Error('refresh returned no token')
      }

      // 保存 token 与过期时间（如果后端返回 expires_in）
      setToken(token)
      if (expiresIn) {
        try {
          setTokenExpire(parseInt(expiresIn))
        } catch (e) {
          // ignore parsing errors
        }
      }

      return { token, expiresIn }
    } catch (err) {
      lastErr = err
      // 最后一次尝试失败则退出循环并抛出
      if (attempt >= maxAttempts) break
      // 指数退避等待
      const backoff = 500 * Math.pow(2, attempt - 1)
      // 少量日志便于排查，但不抛到 UI
      // console.warn(`refresh attempt ${attempt} failed, retrying in ${backoff}ms`, err)
      await sleep(backoff)
    }
  }

  // 清理本地 token 并抛错（调用方会做登出或提示）
  try { removeToken() } catch (e) { console.warn(e) }
  throw lastErr || new Error('refresh failed')
}

/**
 * 登录方法：直接使用 axios 避免循环依赖
 * 保留与原来 api/index.js 相同的接口签名
 */
export function loginRequest(username, password) {
  const url = `${baseURL}/auth/display/login`
  return axios.post(url, { username, password }, {
    timeout: 15000,
    headers: {
      // 标记不需要 token（原项目在 request 中使用 isToken 判断）
      isToken: false,
      repeatSubmit: false
    }
  }).then(resp => resp.data)
}

/**
 * 兼容命名：导出 refreshToken 以供 api/index.js 代理调用
 */
export function refreshToken() {
  return refreshTokenRequest()
}


