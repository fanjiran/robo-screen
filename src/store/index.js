/**
 * Vuex Store
 * 用于管理用户状态和token
 */

import Vue from 'vue'
import Vuex from 'vuex'
import { getToken, setToken, removeToken } from '@/utils/auth'

Vue.use(Vuex)

const store = new Vuex.Store({
  state: {
    token: getToken(),
    userInfo: null
  },
  mutations: {
    SET_TOKEN: (state, token) => {
      state.token = token
    },
    SET_USER_INFO: (state, userInfo) => {
      state.userInfo = userInfo
    }
  },
  actions: {
    // 登录
    Login({ commit }, token) {
      commit('SET_TOKEN', token)
      setToken(token)
    },
    
    // 获取用户信息
    GetInfo({ commit }, userInfo) {
      commit('SET_USER_INFO', userInfo)
    },
    
    // 登出
    LogOut({ commit }) {
      return new Promise((resolve) => {
        commit('SET_TOKEN', '')
        commit('SET_USER_INFO', null)
        removeToken()
        resolve()
      })
    }
  }
})

export default store

