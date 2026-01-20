/**
 * API接口统一管理
 * 适配若依后台管理系统
 */

import request from '@/utils/request'
import { loginRequest, refreshToken as refreshTokenService } from '@/services/authService'

export function deviceList(data) {
    return request({
      url: '/system/device/list',
      method: 'post',
      data: data
    })
  }
export function getCodeImg() {
  return request({
    url: '/code',
    headers: {
      isToken: false
    },
    method: 'get',
    timeout: 20000
  })
}
// 登录方法（代理到 services/authService.loginRequest）
export function login(username, password) {
  return loginRequest(username, password)
}

// 默认登录方法（用户名: admin, 密码: admin123）
export function defaultLogin() {
  return login('admin', 'admin123')
}

// 查询车辆信息列表
export function listInfo(query) {
  return request({
    url: '/system/info/list',
    method: 'get',
    params: query
  })
}

// 刷新token方法
export function refreshToken() {
  return refreshTokenService()
}
// /**
//  * 示例：获取大屏数据
//  * @param {Object} params 查询参数
//  */
// export function getBigScreenData(params) {
//   return request({
//     url: '/bigscreen/data',
//     method: 'get',
//     params
//   })
// }

// /**
//  * 示例：获取统计数据
//  * @param {Object} params 查询参数
//  */
// export function getStatisticsData(params) {
//   return request({
//     url: '/bigscreen/statistics',
//     method: 'get',
//     params
//   })
// }

// /**
//  * 示例：获取地图数据
//  * @param {Object} params 查询参数
//  */
// export function getMapData(params) {
//   return request({
//     url: '/bigscreen/map',
//     method: 'get',
//     params
//   })
// }

// /**
//  * 示例：获取图表数据
//  * @param {Object} data 请求体
//  */
// export function getChartData(data) {
//   return request({
//     url: '/bigscreen/chart',
//     method: 'post',
//     data
//   })
// }

// /**
//  * 用户登录（示例）
//  * @param {Object} data 登录信息
//  */
// export function login(data) {
//   return request({
//     url: '/login',
//     method: 'post',
//     data
//   })
// }

// /**
//  * 获取用户信息（示例）
//  */
// export function getUserInfo() {
//   return request({
//     url: '/getInfo',
//     method: 'get'
//   })
// }

