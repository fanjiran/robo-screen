# 接口请求使用指南

## 一、快速开始

### 1. 安装依赖（已完成）

```bash
npm install axios vuex@3 --save
```

### 2. 配置说明

项目已完整配置接口请求方案，适配若依（RuoYi）后台管理系统：

- ✅ axios 请求封装 (`src/utils/request.js`)
- ✅ Token 管理 (`src/utils/auth.js`)
- ✅ Vuex 状态管理 (`src/store/index.js`)
- ✅ API 接口管理 (`src/api/index.js`)
- ✅ 环境变量配置 (`.env.development` / `.env.production`)
- ✅ 开发代理配置 (`vue.config.js`)

## 二、接口使用

### 1. 基本使用

在组件中引入并使用接口：

```javascript
import { getBigScreenData } from '@/api'

export default {
  data() {
    return {
      data: null
    }
  },
  async mounted() {
    try {
      const res = await getBigScreenData({ type: 'overview' })
      if (res.code === 200) {
        this.data = res.data
      }
    } catch (error) {
      console.error('请求失败:', error)
    }
  }
}
```

### 2. 添加新接口

在 `src/api/index.js` 中添加：

```javascript
import request from '@/utils/request'

// GET 请求
export function getYourData(params) {
  return request({
    url: '/your/api/path',
    method: 'get',
    params
  })
}

// POST 请求
export function postYourData(data) {
  return request({
    url: '/your/api/path',
    method: 'post',
    data
  })
}
```

### 3. 接口返回格式

若依系统标准返回格式：

```javascript
{
  code: 200,        // 状态码，200表示成功
  msg: '操作成功',   // 提示信息
  data: {          // 返回数据
    // 你的数据
  }
}
```

## 三、Token 管理

### 1. 设置 Token

```javascript
import { setToken } from '@/utils/auth'

// 登录后设置token
setToken('your-token-string')
```

### 2. 获取 Token

```javascript
import { getToken } from '@/utils/auth'

const token = getToken()
```

### 3. 清除 Token

```javascript
import { removeToken } from '@/utils/auth'

// 登出时清除token
removeToken()
```

### 4. 使用 Vuex 管理

```javascript
// 设置token
this.$store.dispatch('Login', 'your-token')

// 获取token
const token = this.$store.state.token

// 登出
this.$store.dispatch('LogOut')
```

## 四、环境配置

### 开发环境 (`.env.development`)

```env
ENV = 'development'
VUE_APP_BASE_API = '/dev-api'
```

### 生产环境 (`.env.production`)

```env
ENV = 'production'
VUE_APP_BASE_API = '/prod-api'
```

### 修改后端地址

1. **开发环境**：修改 `vue.config.js` 中的代理配置
   ```javascript
   '/dev-api': {
     target: 'http://your-backend-server:8080',
     // ...
   }
   ```

2. **生产环境**：修改 `.env.production` 或 Nginx 配置
   ```env
   VUE_APP_BASE_API = 'https://your-backend-server.com/prod-api'
   ```

## 五、错误处理

### 1. 自动错误处理

请求拦截器已自动处理以下错误：

- ✅ 401 未授权：自动清除token并提示重新登录
- ✅ 其他HTTP错误：自动显示错误提示
- ✅ 网络错误：显示网络连接失败提示
- ✅ 业务错误：显示后端返回的错误信息

### 2. 自定义错误处理

```javascript
try {
  const res = await getBigScreenData()
  if (res.code !== 200) {
    // 自定义错误处理
    this.$message.error(res.msg)
    return
  }
  // 处理成功数据
} catch (error) {
  // 捕获异常（网络错误等）
  console.error('请求异常:', error)
}
```

## 六、请求配置

### 1. 请求超时

默认超时时间：30秒（可在 `src/utils/request.js` 中修改）

```javascript
const service = axios.create({
  timeout: 30000 // 修改超时时间
})
```

### 2. 不携带 Token

某些接口可能不需要token，在请求配置中设置：

```javascript
export function publicApi() {
  return request({
    url: '/public/api',
    method: 'get',
    headers: {
      isToken: false // 不携带token
    }
  })
}
```

### 3. 文件上传

```javascript
export function uploadFile(formData) {
  return request({
    url: '/upload',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}
```

### 4. 文件下载

```javascript
export function downloadFile(params) {
  return request({
    url: '/download',
    method: 'get',
    params,
    responseType: 'blob' // 重要：设置响应类型为blob
  })
}
```

## 七、常见问题

### 1. 接口跨域

- **开发环境**：已配置代理，无需额外处理
- **生产环境**：需要在后端或Nginx配置CORS

### 2. Token 过期

系统已自动处理：
- 检测到401错误
- 弹出重新登录提示
- 清除本地token
- 刷新页面

### 3. 接口返回格式不一致

如果后端返回格式不是若依标准格式，修改 `src/utils/request.js` 中的响应拦截器：

```javascript
service.interceptors.response.use(
  response => {
    const res = response.data
    // 根据实际返回格式调整判断逻辑
    if (res.success !== undefined && !res.success) {
      // 处理错误
    }
    return res
  }
)
```

### 4. 请求被重复发送

使用防抖或取消请求：

```javascript
import axios from 'axios'

// 创建取消令牌
const CancelToken = axios.CancelToken
let cancel

export function getData(params) {
  // 取消之前的请求
  if (cancel) {
    cancel()
  }
  
  return request({
    url: '/api/data',
    method: 'get',
    params,
    cancelToken: new CancelToken(function executor(c) {
      cancel = c
    })
  })
}
```

## 八、测试接口

### 1. 启动开发服务器

```bash
npm run dev
```

### 2. 测试接口调用

在浏览器控制台测试：

```javascript
// 引入接口方法（需要在组件中）
import { getBigScreenData } from '@/api'

// 调用接口
getBigScreenData({ type: 'test' }).then(res => {
  console.log('接口返回:', res)
})
```

### 3. 检查网络请求

打开浏览器开发者工具 → Network 标签，查看：
- 请求URL是否正确
- 请求头是否包含Token
- 响应数据格式是否正确

## 九、完整示例

查看 `src/api/example.js` 文件，包含完整的使用示例。

## 十、相关文件

- `src/utils/request.js` - axios请求封装
- `src/utils/auth.js` - Token管理工具
- `src/store/index.js` - Vuex状态管理
- `src/api/index.js` - API接口定义
- `src/api/example.js` - 使用示例
- `vue.config.js` - 代理和打包配置
- `.env.development` - 开发环境变量
- `.env.production` - 生产环境变量
- `DEPLOY.md` - 部署文档

