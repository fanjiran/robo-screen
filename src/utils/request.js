/**
 * axios 请求封装
 * 适配若依（RuoYi）后台管理系统接口规范
 */

import axios from 'axios'
import { Message, MessageBox } from 'element-ui'
import store from '@/store'
import { getToken, setToken, removeToken } from '@/utils/auth'
import { refreshTokenRequest } from '@/services/authService'

// 创建axios实例
const service = axios.create({
  baseURL: process.env.VUE_APP_BASE_API, // api的base_url
  timeout: 30000 // 请求超时时间（大屏可能需要较长超时）
})

// request拦截器
service.interceptors.request.use(
  config => {
    // 是否需要设置 token
    const isToken = (config.headers || {}).isToken !== false
    if (getToken() && isToken) {
      config.headers['Authorization'] = 'Bearer ' + getToken() // 让每个请求携带自定义token
    }
    
    // 若依系统通常使用这个header
    if (getToken() && isToken) {
      config.headers['Admin-Token'] = getToken()
    }
    
    return config
  },
  error => {
    console.log('请求错误:', error)
    Promise.reject(error)
  }
)

// response 拦截器
service.interceptors.response.use(
  response => {
    // 如果返回的是文件流（如验证码图片），直接返回
    if (response.config.responseType === 'blob') {
      // 检查是否是错误响应（错误时后端可能返回JSON格式的错误信息）
      const contentType = response.headers['content-type']
      if (contentType && contentType.indexOf('application/json') !== -1) {
        // 如果是JSON格式，说明是错误响应，需要解析
        return new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => {
            try {
              const jsonData = JSON.parse(reader.result)
              if (jsonData.code !== undefined && jsonData.code !== 200) {
                Message({
                  message: jsonData.msg || '请求失败',
                  type: 'error',
                  duration: 5 * 1000
                })
                reject(new Error(jsonData.msg || '请求失败'))
              } else {
                resolve(response)
              }
            } catch (e) {
              resolve(response)
            }
          }
          reader.readAsText(response.data)
        })
      }
      return response
    }
    
    // 获取返回数据
    const res = response.data
    
    // 若依系统返回格式：{ code: 200, msg: '', data: {} }
    // 如果返回的状态码不是200，则视为错误
    if (res.code !== undefined && res.code !== 200) {
      // 401: 未登录或token过期
      if (res.code === 401) {
        MessageBox.confirm(
          '登录状态已过期，您可以继续留在该页面，或者重新登录',
          '系统提示',
          {
            confirmButtonText: '重新登录',
            cancelButtonText: '取消',
            type: 'warning'
          }
        ).then(() => {
          // 清除token并跳转到登录页
          store.dispatch('LogOut').then(() => {
            location.reload()
          })
        })
        return Promise.reject(new Error(res.msg || '未授权，请重新登录'))
      }
      
      // 其他错误码
      Message({
        message: res.msg || '请求失败',
        type: 'error',
        duration: 5 * 1000
      })
      return Promise.reject(new Error(res.msg || '请求失败'))
    } else {
      // 如果返回的是文件流，直接返回
      if (response.config.responseType === 'blob') {
        return response
      }
      // 返回数据
      return res
    }
  },
  error => {
    console.log('响应错误:', error)
    let message = '请求失败'
    
    if (error.response) {
      // 如果是 401，尝试刷新 token（single-flight）
      if (error.response.status === 401) {
        const originalRequest = error.config || {}
        // 防止重复重试
        if (originalRequest._retry) {
          // 已重试过，直接登出处理
          store.dispatch('LogOut').then(() => {
            location.reload()
          })
          return Promise.reject(error)
        }
        originalRequest._retry = true

        // 队列管理：如果正在刷新，排队等待
        if (service.__isRefreshing) {
          return new Promise((resolve, reject) => {
            service.__refreshSubscribers = service.__refreshSubscribers || []
            service.__refreshSubscribers.push((token) => {
              if (!token) return reject(error)
              originalRequest.headers['Authorization'] = 'Bearer ' + token
              resolve(service(originalRequest))
            })
          })
        }

        service.__isRefreshing = true
        service.__refreshSubscribers = service.__refreshSubscribers || []

        return new Promise((resolve, reject) => {
          refreshTokenRequest().then(({ token }) => {
            // 保存并重试队列
            setToken(token);
            service.__isRefreshing = false;
            (service.__refreshSubscribers || []).forEach(cb => cb(token));
            service.__refreshSubscribers = [];
            originalRequest.headers['Authorization'] = 'Bearer ' + token;
            resolve(service(originalRequest));
          }).catch((refreshErr) => {
            service.__isRefreshing = false;
            (service.__refreshSubscribers || []).forEach(cb => cb(null));
            service.__refreshSubscribers = [];
            // 刷新失败 -> 登出
            try { removeToken(); } catch (e) { console.warn(e); }
            store.dispatch('LogOut').then(() => {
              location.reload();
            });
            reject(refreshErr);
          });
        });
      }
      switch (error.response.status) {
        case 400:
          message = '请求参数错误'
          break
        case 401:
          message = '未授权，请重新登录'
          // 清除token并跳转登录
          store.dispatch('LogOut').then(() => {
            location.reload()
          })
          break
        case 403:
          message = '拒绝访问'
          break
        case 404:
          message = '请求地址不存在'
          break
        case 500:
          message = '服务器内部错误'
          break
        case 502:
          message = '网关错误'
          break
        case 503:
          message = '服务不可用'
          break
        case 504:
          message = '网关超时'
          break
        default:
          message = error.response.data?.msg || `连接错误${error.response.status}`
      }
    } else if (error.request) {
      message = '网络连接失败，请检查网络'
    } else {
      message = error.message || '请求失败'
    }
    
    Message({
      message: message,
      type: 'error',
      duration: 5 * 1000
    })
    
    return Promise.reject(error)
  }
)

export default service

