<template>
  <!-- 容器包裹层，避免样式污染全局 -->
  <div class="earth-3d-wrapper">
    <!-- 原index.html中的加载动画 -->
    <div id="loading">
      <div class="sk-chase">
        <div class="sk-chase-dot"></div>
        <div class="sk-chase-dot"></div>
        <div class="sk-chase-dot"></div>
        <div class="sk-chase-dot"></div>
        <div class="sk-chase-dot"></div>
        <div class="sk-chase-dot"></div>
      </div>
      <div>加载资源中...</div>
    </div>
    <!-- 原特效的DOM节点 -->
    <div id="html2canvas" class="css3d-wapper">
      <div class="fire-div"></div>
    </div>
    <div id="earth-canvas"></div>
  </div>
</template>

<script>
export default {
  name: 'Earth3D',
  mounted() {
    // 动态加载bundle.js，保留原特效逻辑
    this.loadBundleScript()
  },
  beforeDestroy() {
    // 组件销毁时彻底清理资源，避免内存泄漏
    this.cleanupEarthEffect()
  },
  methods: {
    // 动态加载public下的bundle.js
    loadBundleScript() {
      // 在加载第三方 bundle 之前，注入路径重写 shim：
      // 目标：将 bundle 中可能写死为 "/images/earth/..." 的绝对路径重写为 "/3d-earth/images/earth/..."
      // 这样无需修改外部 bundle 文件即可避免 404。
      (function() {
        try {
          const originalImageSrcSetter = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')?.set;
          if (originalImageSrcSetter) {
            Object.defineProperty(HTMLImageElement.prototype, 'src', {
              set: function(value) {
                try {
                  if (typeof value === 'string' && value.indexOf('/images/earth/') !== -1) {
                    value = value.replace(/\/images\/earth\//g, '/3d-earth/images/earth/');
                  } else if (typeof value === 'string') {
                    // 处理绝对 URL 情况 http(s)://host/images/earth/...
                    value = value.replace(/https?:\/\/[^/]+\/images\/earth\//g, (match) => {
                      return match.replace(/https?:\/\/[^/]+/, '') .replace('/images/earth/', '/3d-earth/images/earth/');
                    });
                  }
                } catch (e) {
                  // ignore
                }
                originalImageSrcSetter.call(this, value);
              }
            });
          }

          const originalFetch = window.fetch;
          if (originalFetch) {
            window.fetch = function(resource, init) {
              try {
                if (typeof resource === 'string' && resource.indexOf('/images/earth/') !== -1) {
                  resource = resource.replace(/\/images\/earth\//g, '/3d-earth/images/earth/');
                } else if (typeof resource === 'string') {
                  // 绝对 URL
                  resource = resource.replace(/https?:\/\/[^/]+\/images\/earth\//g, (match) => {
                    return match.replace(/https?:\/\/[^/]+/, '') .replace('/images/earth/', '/3d-earth/images/earth/');
                  });
                } else if (resource && resource.url && typeof resource.url === 'string' && resource.url.indexOf('/images/earth/') !== -1) {
                  resource = new Request(resource.url.replace(/\/images\/earth\//g, '/3d-earth/images/earth/'), resource);
                }
              } catch (e) {
                // ignore and fallback to original resource
              }
              return originalFetch.call(this, resource, init);
            };
          }

          const originalXHROpen = XMLHttpRequest.prototype.open;
          XMLHttpRequest.prototype.open = function(method, url) {
            try {
              if (typeof url === 'string' && url.indexOf('/images/earth/') !== -1) {
                arguments[1] = url.replace(/\/images\/earth\//g, '/3d-earth/images/earth/');
              } else if (typeof url === 'string') {
                // 绝对 URL 情况
                arguments[1] = url.replace(/https?:\/\/[^/]+\/images\/earth\//g, (match) => {
                  return match.replace(/https?:\/\/[^/]+/, '') .replace('/images/earth/', '/3d-earth/images/earth/');
                });
              }
            } catch (e) {
              // ignore
            }
            return originalXHROpen.apply(this, arguments);
          };
          
          // 拦截 setAttribute，以防 bundle 使用 element.setAttribute('src', '/images/earth/..') 或设置 style 属性
          const originalSetAttribute = Element.prototype.setAttribute;
          Element.prototype.setAttribute = function(name, value) {
            try {
              if (typeof value === 'string' && value.indexOf('/images/earth/') !== -1) {
                value = value.replace(/\/images\/earth\//g, '/3d-earth/images/earth/');
              } else if (typeof value === 'string') {
                value = value.replace(/https?:\/\/[^/]+\/images\/earth\//g, (match) => {
                  return match.replace(/https?:\/\/[^/]+/, '') .replace('/images/earth/', '/3d-earth/images/earth/');
                });
              }
              // 处理 style 属性中内联 url(...) 的情况
              if (name === 'style' && typeof value === 'string' && value.indexOf('/images/earth/') !== -1) {
                value = value.replace(/\/images\/earth\//g, '/3d-earth/images/earth/');
              }
            } catch (e) {
              // ignore
            }
            return originalSetAttribute.call(this, name, value);
          };

          // 拦截 style.setProperty（例如 element.style.setProperty('background-image', 'url("/images/earth/...")')）
          const originalStyleSetProperty = CSSStyleDeclaration.prototype.setProperty;
          CSSStyleDeclaration.prototype.setProperty = function(prop, val, priority) {
            try {
              if (typeof val === 'string' && val.indexOf('/images/earth/') !== -1) {
                val = val.replace(/\/images\/earth\//g, '/3d-earth/images/earth/');
              } else if (typeof val === 'string') {
                val = val.replace(/https?:\/\/[^/]+\/images\/earth\//g, (match) => {
                  return match.replace(/https?:\/\/[^/]+/, '') .replace('/images/earth/', '/3d-earth/images/earth/');
                });
              }
            } catch (e) {
              // ignore
            }
            return originalStyleSetProperty.call(this, prop, val, priority);
          };
        } catch (e) {
          // 如果浏览器环境不支持某些特性，容错处理
          console.warn('path rewrite shim failed', e);
        }
      })();

      const script = document.createElement('script')
      // 对应public下的路径
      script.src = '/3d-earth/bundle.js'
      // 加载成功回调
      script.onload = () => {
        console.log('3D地球bundle.js加载完成')
        // 通知父组件地球加载完成
        this.$emit('earth-loaded')
        // 若原特效加载完成后需要隐藏loading，可手动触发（匹配原逻辑）
        setTimeout(() => {
          const loading = document.getElementById('loading')
          if (loading) loading.classList.add('out')
        }, 1000)
      }
      // 加载失败提示
      script.onerror = (error) => {
        console.error('bundle.js加载失败：', error)
        const loading = document.getElementById('loading')
        if (loading) loading.innerHTML = '<div>资源加载失败，请检查路径</div>'
      }
      document.body.appendChild(script)
      // 保存script节点，方便后续销毁
      this.bundleScript = script
    },
    // 清理3D地球资源
    cleanupEarthEffect() {
      // 1. 移除动态加载的script标签
      if (this.bundleScript) {
        document.body.removeChild(this.bundleScript)
      }
      // 2. 清空3D地球相关DOM
      const wrapper = document.querySelector('.earth-3d-wrapper')
      if (wrapper) wrapper.innerHTML = ''
      // 3. 清理全局残留的3D渲染实例（避免内存泄漏）
      if (window.THREE) {
        const renderer = document.querySelector('canvas')?.parentNode?.__threeRenderer
        if (renderer) renderer.dispose()
      }
    }
  }
}
</script>

<style scoped>
/* 组件容器样式（替代原html/body的全屏样式，可自定义尺寸） */
.earth-3d-wrapper {
  width: 100%;
  height: 100%; /* 全屏显示时占满容器 */
  position: relative;
  overflow: hidden;
  background: #010826; /* 匹配原特效背景色 */
}

/* 穿透scoped，覆盖原加载动画和特效样式（保留原逻辑） */
.earth-3d-wrapper >>> #loading {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  z-index: 999;
  background: #010826;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  color: #409EFF;
  font-size: 15px;
  letter-spacing: 2px;
  overflow: hidden;
}

.earth-3d-wrapper >>> #loading.out {
  animation: zoomOut 0.5s linear forwards;
  pointer-events: none;
}

.earth-3d-wrapper >>> .sk-chase {
  margin-bottom: 20px;
  width: 40px;
  height: 40px;
  position: relative;
  animation: sk-chase 2.5s infinite linear both;
}

.earth-3d-wrapper >>> .sk-chase-dot {
  width: 100%;
  height: 100%;
  position: absolute;
  left: 0;
  top: 0;
  animation: sk-chase-dot 2s infinite ease-in-out both;
}

.earth-3d-wrapper >>> .sk-chase-dot::before {
  content: '';
  display: block;
  width: 20%;
  height: 20%;
  background-color: #409EFF;
  border-radius: 100%;
  animation: sk-chase-dot-before 2s infinite ease-in-out both;
}

.earth-3d-wrapper >>> #earth-canvas {
  height: 100%;
  width: 100%;
  background: #010826;
}

.earth-3d-wrapper >>> #html2canvas {
  position: absolute;
  z-index: -1;
  left: 0;
  top: 0;
  background: rgba(0, 0, 0, 0);
}

.earth-3d-wrapper >>> .css3d-wapper {
  pointer-events: none;
  color: #fff;
}

.earth-3d-wrapper >>> .css3d-wapper .fire-div {
  font-size: 20px;
  font-weight: 600;
  border-top: 3px solid #0cd1eb;
  padding: 6px 8px;
  min-width: 50px;
  background: rgba(40, 108, 181, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
}

/* 原动画关键帧（必须保留） */
@keyframes zoomOut {
  0% {
    opacity: 1;
  }
  50% {
    opacity: 0;
    transform: scale3d(1.3, 1.3, 1.3);
  }
  to {
    opacity: 0;
  }
}

@keyframes sk-chase {
  100% {
    transform: rotate(360deg);
  }
}

@keyframes sk-chase-dot {
  80%,
  100% {
    transform: rotate(360deg);
  }
}

@keyframes sk-chase-dot-before {
  50% {
    transform: scale(0.4);
  }
  100%,
  0% {
    transform: scale(1);
  }
}

/* 修正加载动画的delay（原index的重复样式已精简） */
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(1) {
  animation-delay: -1.1s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(2) {
  animation-delay: -1s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(3) {
  animation-delay: -0.9s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(4) {
  animation-delay: -0.8s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(5) {
  animation-delay: -0.7s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(6) {
  animation-delay: -0.6s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(1):before {
  animation-delay: -1.1s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(2):before {
  animation-delay: -1s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(3):before {
  animation-delay: -0.9s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(4):before {
  animation-delay: -0.8s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(5):before {
  animation-delay: -0.7s;
}
.earth-3d-wrapper >>> .sk-chase-dot:nth-child(6):before {
  animation-delay: -0.6s;
}
</style>