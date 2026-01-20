import Vue from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'
// 引入大屏自适应配置
import './utils/flexible'
import ElementUI from 'element-ui'
import 'element-ui/lib/theme-chalk/index.css'
import WebSocketPlugin from '@/plugins/receive-only-websocket'
import VideoPlayer from 'vue-video-player'
import 'video.js/dist/video-js.css'
import 'vue-video-player/src/custom-theme.css'

// 全局注册组件
Vue.use(VideoPlayer)
Vue.use(ElementUI)
Vue.config.productionTip = false
// 创建一个新的 Vue 实例作为事件总线
const EventBus = new Vue();

// 将事件总线挂载到 Vue 的原型上，使其可以在所有组件中使用
Vue.prototype.$eventBus = EventBus;
// 配置 WebSocket 插件
Vue.use(WebSocketPlugin, {
  baseUrl: 'ws://10.0.7.33:8080/robo-system/websocket/vehicle',
  debug: process.env.NODE_ENV === 'development', // 开发环境开启调试
  reconnectConfig: {
    maxAttempts: 5,
    interval: 3000
  }
});
// 全局拦截：在开发环境下抑制部分可忽略的运行时错误（例如 axios 超时），防止 webpack overlay 打断 UI
if (process.env.NODE_ENV === 'development') {
  window.addEventListener('error', (event) => {
    try {
      const msg = event && event.message ? event.message : '';
      if (typeof msg === 'string' && (msg.toLowerCase().includes('timeout') || msg.includes('AxiosError'))) {
        // 阻止默认处理（webpack overlay 不再显示此错误）
        event.preventDefault();
        console.warn('Suppressed runtime error (dev):', msg);
      }
    } catch (e) {
      // 忽略拦截器内部错误
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    try {
      const reason = event && event.reason ? event.reason : null;
      const msg = reason && reason.message ? reason.message : String(reason);
      if (typeof msg === 'string' && (msg.toLowerCase().includes('timeout') || msg.includes('AxiosError'))) {
        event.preventDefault();
        console.warn('Suppressed unhandled rejection (dev):', msg);
      }
    } catch (e) {
      // ignore
    }
  });
}
import { initializeSession } from '@/services/sessionService'
// 在挂载应用前进行会话初始化（登录/刷新），避免页面组件重复处理
(async function bootstrap() {
  try {
    await initializeSession()
  } catch (e) {
    console.warn('session initialization failed', e)
    // 继续挂载应用；组件可以处理无 token 的降级逻辑
  } finally {
    new Vue({
      store,
      router,
      render: h => h(App)
    }).$mount('#app')
  }
})()