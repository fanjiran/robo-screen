/**
 * Token管理工具
 * 适配若依系统
 */

const TokenKey = 'Admin-Token' // 若依系统默认token key

export function getToken() {
  return localStorage.getItem(TokenKey)
}

export function setToken(token) {
  return localStorage.setItem(TokenKey, token)
}

export function removeToken() {
  return localStorage.removeItem(TokenKey)
}

