const { defineConfig } = require('@vue/cli-service')
const path = require('path')

// 开发环境代理配置
const proxyConfig = {
  '/dev-api': {
    target: 'http://10.0.7.33:8080',
    changeOrigin: true, // 允许跨域
    pathRewrite: {
      '^/dev-api': '' // 重写路径，去掉 /dev-api 前缀
    }
  },
  '/prod-api': {
    target: 'http://localhost:8080', // 生产环境后端地址，根据实际情况修改
    changeOrigin: true,
    pathRewrite: {
      '^/prod-api': ''
    }
  }
}

module.exports = defineConfig({
  transpileDependencies: true,
  // 开发服务器配置
  devServer: {
    port: 8081, // 开发服务器端口
    open: true, // 自动打开浏览器
    proxy: proxyConfig // 代理配置
  },
  // 生产环境打包配置
  publicPath: process.env.NODE_ENV === 'production' ? './' : '/', // 打包后的资源路径
  outputDir: 'dist', // 打包输出目录
  assetsDir: 'static', // 静态资源目录
  productionSourceMap: false, // 生产环境关闭source map，加快构建速度
  // CSS配置
  css: {
    loaderOptions: {
      postcss: {
        postcssOptions: {
          plugins: [
            require('postcss-pxtorem')({
              rootValue: 19.2, // 设计稿宽度1920px的1/100，即1rem = 19.2px
              propList: ['*'], // 所有属性都转换
              selectorBlackList: ['.ignore', '.hairlines'], // 忽略的类名
              replace: true, // 替换而不是添加
              mediaQuery: false, // 不允许在媒体查询中转换px
              minPixelValue: 1, // 最小转换值，小于这个值的不转换
              exclude: /node_modules/i // 排除node_modules目录
            })
          ]
        }
      }
    }
  },
  // 构建配置
  configureWebpack: {
    // 路径别名配置
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src')
      }
    },
    // 生产环境移除console
    optimization: {
      minimize: process.env.NODE_ENV === 'production'
    }
  }
})
