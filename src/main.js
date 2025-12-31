import Vue from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'
// 引入大屏自适应配置
import './utils/flexible'

Vue.config.productionTip = false

new Vue({
  store,
  router,
  render: h => h(App)
}).$mount('#app')