/**
 * API接口统一管理
 * 适配若依后台管理系统
 */

import request from '@/utils/request'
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

