import Vue from 'vue'
import Router from 'vue-router'
import BigScreen from '@/views/BigScreen.vue'
// import ProjectCenter from '@/views/ProjectCenter.vue'
Vue.use(Router)

export default new Router({
  mode: 'history',
  routes: [
    {
      path: '/',
      name: 'BigScreen',
      component: BigScreen
    }
    // {
    //   path: '/',
    //   name: 'ProjectCenter',
    //   component: ProjectCenter
    // }
  ]
})


