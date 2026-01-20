<template>
  <div id="app">
    <!-- 全局使用 keep-alive 缓存路由组件，提升页面切换时的数据保持 -->
    <keep-alive>
      <router-view/>
    </keep-alive>
  </div>
</template>

<script>
export default {
  name: 'App'
}
</script>


