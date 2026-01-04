import Vue from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'
// 引入大屏自适应配置
import './utils/flexible'
import ElementUI from 'element-ui'
import 'element-ui/lib/theme-chalk/index.css'
Vue.use(ElementUI)
Vue.config.productionTip = false

new Vue({
  store,
  router,
  render: h => h(App)
}).$mount('#app')