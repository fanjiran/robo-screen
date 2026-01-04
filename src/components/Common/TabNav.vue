<template>
  <div class="tab-nav">
    <!-- 遍历有效路由，确保meta.title存在 -->
    <router-link 
      v-for="route in validRoutes" 
      :key="route.path" 
      :to="route.path"
      :class="{ active: $route.path === route.path }"
    >
      {{ route.meta.title }}
    </router-link>
  </div>
</template>

<script>
export default {
  name: 'TabNav', // Vue2推荐显式声明name
  computed: {
    // 核心逻辑：过滤+扁平化路由（适配Vue2的this.$router）
    validRoutes() {
      // 扁平化路由（处理嵌套路由，兼容嵌套场景）
      const flattenRoutes = (routes) => {
        return routes.reduce((acc, route) => {
          // 过滤规则：跳过重定向、无name、无meta.title的路由
          if (route.redirect || !route.name || !route.meta?.title) return acc;
          acc.push(route);
          // 递归处理子路由
          if (route.children && route.children.length) {
            acc.push(...flattenRoutes(route.children));
          }
          return acc;
        }, []);
      };

      // Vue2中通过this.$router.getRoutes()获取实际注册的路由（vue-router3.x+支持）
      // 若使用vue-router2.x（无getRoutes），替换为：this.$router.options.routes
      return flattenRoutes(this.$router.getRoutes());
    }
  }
};
</script>

<style lang="scss" scoped>
.tab-nav {
  position: absolute;
  top: 10px;
  display: flex;
  gap: 20px;
  padding: 0 20px;
  margin-bottom: 20px; // 避免导航和内容重叠

  a {
    color: #BEFFF8;
    text-decoration: none;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 16px;
    transition: all 0.3s ease;
    border: 1px solid transparent;
    display: block; // 确保padding生效
  }

  a.active {
    color: #00FFE0;
    border-color: #00FFE0;
    background: rgba(0, 255, 224, 0.1);
    box-shadow: 0 0 8px rgba(0, 255, 224, 0.5);

    &:hover {
      border-color: #00FFE0;
    }
  }

  a:hover:not(.active) {
    border-color: rgba(0, 255, 224, 0.3);
    background: rgba(0, 255, 224, 0.05); // 增强hover反馈
  }
}
</style>