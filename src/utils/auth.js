/**
 * Token管理工具
 * 适配若依系统
 */

const TokenKey = 'Admin-Token' // 若依系统默认token key
const ExpiresKey = 'Admin-Expires' // token过期时间key

export function getToken() {
  return localStorage.getItem(TokenKey)
}

export function setToken(token) {
  return localStorage.setItem(TokenKey, token)
}

export function removeToken() {
  // 先移除过期时间，再移除token
  removeTokenExpire()
  return localStorage.removeItem(TokenKey)
}

// 设置token过期时间
export function setTokenExpire(expiresIn) {
  const expireTime = Date.now() + (expiresIn * 1000) // expires_in是秒数，转换为毫秒
  localStorage.setItem(ExpiresKey, expireTime.toString())
}

// 获取token过期时间
export function getTokenExpire() {
  const expireTime = localStorage.getItem(ExpiresKey)
  return expireTime ? parseInt(expireTime) : null
}

// 移除token过期时间
export function removeTokenExpire() {
  localStorage.removeItem(ExpiresKey)
}

// 检查token是否过期
export function isTokenExpired() {
  const expireTime = getTokenExpire()
  if (!expireTime) return true
  return Date.now() >= expireTime
}

// 检查token是否即将过期（5分钟内）
export function isTokenExpiringSoon() {
  const expireTime = getTokenExpire()
  if (!expireTime) return true
  // 5分钟 = 300秒 = 300000毫秒
  return (expireTime - Date.now()) <= (5 * 60 * 1000)
}

