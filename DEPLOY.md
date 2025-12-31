# 大屏项目部署文档

## 一、开发环境配置

### 1. 环境变量配置

项目根目录已创建 `.env.development` 文件，配置开发环境接口地址：

```env
ENV = 'development'
VUE_APP_BASE_API = '/dev-api'
```

### 2. 代理配置

在 `vue.config.js` 中已配置开发环境代理：

```javascript
devServer: {
  proxy: {
    '/dev-api': {
      target: 'http://localhost:8080', // 若依后端地址
      changeOrigin: true,
      pathRewrite: {
        '^/dev-api': ''
      }
    }
  }
}
```

**修改后端地址**：根据实际若依后端服务地址，修改 `vue.config.js` 中的 `target` 配置。

### 3. 启动开发服务器

```bash
npm run dev
```

开发服务器将在 `http://localhost:8081` 启动（可在 `vue.config.js` 中修改端口）。

## 二、生产环境打包

### 1. 环境变量配置

修改 `.env.production` 文件，配置生产环境接口地址：

```env
ENV = 'production'
VUE_APP_BASE_API = '/prod-api'
```

如果后端不在同一服务器，使用完整地址：

```env
VUE_APP_BASE_API = 'https://your-domain.com/prod-api'
```

### 2. 打包命令

```bash
npm run build
```

打包完成后，会在项目根目录生成 `dist` 文件夹。

### 3. 打包配置说明

- **publicPath**: `./` - 使用相对路径，适合部署到子目录
- **outputDir**: `dist` - 打包输出目录
- **assetsDir**: `static` - 静态资源目录
- **productionSourceMap**: `false` - 关闭source map，加快构建

## 三、部署方案

### 方案一：部署到若依系统（推荐）

若依系统通常使用 Nginx 作为反向代理，可以将大屏项目打包后部署到若依的静态资源目录。

#### 1. 打包项目

```bash
npm run build
```

#### 2. 部署到若依

将 `dist` 目录下的所有文件复制到若依系统的静态资源目录，例如：

- 若依前端目录：`ruoyi-ui/dist/`
- 或创建独立目录：`ruoyi-ui/bigscreen/`

#### 3. Nginx 配置

在若依的 Nginx 配置中添加大屏路由：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 若依前端
    location / {
        root /path/to/ruoyi-ui/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # 大屏项目
    location /bigscreen {
        alias /path/to/ruoyi-ui/bigscreen;
        try_files $uri $uri/ /bigscreen/index.html;
        index index.html;
    }
    
    # 后端API代理
    location /dev-api/ {
        proxy_pass http://localhost:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /prod-api/ {
        proxy_pass http://localhost:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### 4. 访问地址

- 开发环境：`http://your-domain.com/bigscreen`
- 生产环境：`http://your-domain.com/bigscreen`

### 方案二：独立部署

#### 1. 使用 Nginx 独立部署

```nginx
server {
    listen 80;
    server_name bigscreen.your-domain.com;
    
    root /path/to/bigscreen/dist;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # 代理后端API
    location /prod-api/ {
        proxy_pass http://your-backend-server:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

#### 2. 使用 Apache 部署

在 `dist` 目录创建 `.htaccess` 文件：

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

## 四、接口对接说明

### 1. 接口规范

项目已配置适配若依系统的接口规范：

- **返回格式**：`{ code: 200, msg: '', data: {} }`
- **Token存储**：`localStorage` 中的 `Admin-Token`
- **Token传递**：通过请求头 `Admin-Token` 或 `Authorization` 传递

### 2. 接口地址配置

- **开发环境**：`.env.development` 中配置 `/dev-api`
- **生产环境**：`.env.production` 中配置 `/prod-api`

### 3. 自定义接口

在 `src/api/index.js` 中添加新的接口方法：

```javascript
import request from '@/utils/request'

export function yourApi(params) {
  return request({
    url: '/your/api/path',
    method: 'get',
    params
  })
}
```

在组件中使用：

```javascript
import { yourApi } from '@/api'

async fetchData() {
  const res = await yourApi({ id: 1 })
  if (res.code === 200) {
    console.log(res.data)
  }
}
```

## 五、常见问题

### 1. 接口跨域问题

- 开发环境：已在 `vue.config.js` 中配置代理，无需额外配置
- 生产环境：需要在 Nginx 或后端配置 CORS

### 2. Token 认证问题

- Token 存储在 `localStorage` 的 `Admin-Token` key
- 如果若依系统使用不同的 token key，修改 `src/utils/auth.js` 中的 `TokenKey`

### 3. 打包后接口404

- 检查 `.env.production` 中的 `VUE_APP_BASE_API` 配置
- 检查 Nginx 代理配置是否正确
- 确认后端服务是否正常运行

### 4. 静态资源404

- 检查 `vue.config.js` 中的 `publicPath` 配置
- 如果部署到子目录，确保 `publicPath` 为 `./`

## 六、测试检查清单

- [ ] 开发环境接口能正常请求
- [ ] 生产环境打包成功
- [ ] 打包后静态资源能正常加载
- [ ] 接口代理配置正确
- [ ] Token 认证正常
- [ ] 不同分辨率下自适应正常
- [ ] 浏览器控制台无错误

