import Vue from 'vue'
import Router from 'vue-router'
import BigScreen from '@/views/BigScreen.vue'
import ProjectCenter from '@/views/ProjectCenter.vue'
import HomeworkMonitoring from '@/views/HomeworkMonitoring.vue'

Vue.use(Router)

export default new Router({
  mode: 'history',
  routes: [
    {
      path: '/big-screen',
      name: 'BigScreen',
      component: BigScreen,
      meta: { title: '鸿鹄智览' }
    },
    {
      path: '/project-center',
      name: 'ProjectCenter',
      component: ProjectCenter,
      meta: { title: '智能作业中心' }
    },
     {
      path: '/homework-monitoring',
      name: 'HomeworkMonitoring',
      component: HomeworkMonitoring,
      meta: { title: '作业调度' }
    },
    // 默认路由重定向到大屏页面
    {
      path: '/',
      redirect: '/homework-monitoring'
    }
  ]
})