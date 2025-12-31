# 大屏自适应配置说明

## 概述

本项目采用基于 `rem` 的动态缩放方案，实现大屏在不同分辨率下的自适应显示。

## 设计稿基准

- **设计稿尺寸**：1920px × 1080px
- **转换规则**：1rem = 19.2px（设计稿宽度/100）

## 工作原理

1. **动态设置根字体大小**：根据当前屏幕尺寸与设计稿尺寸的比例，动态设置 `html` 的 `font-size`
2. **自动转换px为rem**：通过 `postcss-pxtorem` 插件，自动将样式中的 `px` 单位转换为 `rem`
3. **响应式监听**：监听窗口 `resize` 事件，实时调整缩放比例

## 使用方法

### 1. 样式编写

直接使用 `px` 单位编写样式，插件会自动转换为 `rem`：

```scss
.container {
  width: 100px;   // 自动转换为 rem
  height: 200px;  // 自动转换为 rem
  font-size: 16px; // 自动转换为 rem
}
```

### 2. 阻止转换

如果某些样式不想被转换，可以使用以下方式：

**方式一：使用注释**
```scss
.border {
  border: 1px solid #000; /*no*/  // 不会转换
}
```

**方式二：使用忽略类名**
```scss
.ignore {
  width: 100px;  // 不会转换（已在配置中忽略 .ignore 类）
}
```

### 3. JavaScript 中使用

可以通过 `window` 对象获取当前缩放信息：

```javascript
// 获取缩放比例
const ratio = window.screenRatio;

// 获取当前屏幕尺寸
const width = window.screenWidth;
const height = window.screenHeight;

// 监听屏幕尺寸变化
window.addEventListener('screenResize', (event) => {
  console.log('屏幕尺寸变化:', event.detail);
  // 可以在这里更新图表等需要重新计算的组件
});
```

### 4. 调整设计稿基准

如果需要修改设计稿基准尺寸，请修改以下文件：

**src/utils/flexible.js**
```javascript
const designWidth = 1920;   // 修改为你的设计稿宽度
const designHeight = 1080;  // 修改为你的设计稿高度
```

**vue.config.js**
```javascript
rootValue: 19.2,  // 修改为 designWidth / 100
```

## 注意事项

1. **最小转换值**：小于 1px 的值不会被转换（可在 `vue.config.js` 中调整 `minPixelValue`）
2. **媒体查询**：媒体查询中的 `px` 不会被转换（可在配置中启用）
3. **第三方库**：`node_modules` 中的样式不会被转换
4. **边框问题**：在高清屏（dpr >= 2）上，会自动处理 0.5px 边框问题

## 文件说明

- `src/utils/flexible.js` - 自适应核心逻辑
- `vue.config.js` - PostCSS 插件配置
- `src/main.js` - 引入自适应配置的入口

