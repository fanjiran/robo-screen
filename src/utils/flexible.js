/**
 * 大屏自适应方案
 * 基于rem的动态缩放方案
 * 设计稿基准尺寸：1920x1080
 */

(function flexible(window, document) {
  const docEl = document.documentElement;
  const dpr = window.devicePixelRatio || 1;

  // 设置body字体大小
  function setBodyFontSize() {
    if (document.body) {
      document.body.style.fontSize = 12 * dpr + 'px';
    } else {
      document.addEventListener('DOMContentLoaded', setBodyFontSize);
    }
  }
  setBodyFontSize();

  // 设置rem单位
  // 设置rem单位（优化版）
function setRemUnit() {
  // 设计稿基准尺寸（1920×1080）
  const designWidth = 1920;
  const designHeight = 1080;
  // 获取当前窗口可视区域尺寸（排除滚动条/边框）
  const clientWidth = docEl.clientWidth || window.innerWidth;
  const clientHeight = docEl.clientHeight || window.innerHeight;

  // 1. 计算宽高缩放比例（以设计稿为基准）
  const widthRatio = clientWidth / designWidth;
  const heightRatio = clientHeight / designHeight;

  // 2. 核心适配逻辑：优先按宽度适配，高度不足时兜底
  // - 宽屏（宽高比 > 设计稿）：按宽度比例，避免内容拉伸
  // - 高屏/窄屏（宽高比 < 设计稿）：按高度比例，避免内容裁剪
  const designAspectRatio = designWidth / designHeight; // 设计稿宽高比≈1.778
  const screenAspectRatio = clientWidth / clientHeight; // 当前屏幕宽高比
  let ratio;

  if (screenAspectRatio >= designAspectRatio) {
    // 宽屏：按宽度比例（保证横向铺满，纵向留空）
    ratio = widthRatio;
  } else {
    // 窄屏/高屏：按高度比例（保证纵向铺满，横向居中）
    ratio = heightRatio;
  }

  // 3. 限制缩放范围（避免过小/过大）
  const minRatio = 0.6; // 最小缩放到60%（适配小屏/笔记本）
  const maxRatio = 1.2; // 最大放大到120%（适配4K大屏，避免内容过大）
  ratio = Math.max(minRatio, Math.min(maxRatio, ratio));

  // 4. 修正rem基准值：强制以设计稿宽度为基准，而非屏幕宽度
  // 核心：1rem = 设计稿宽度/100 = 19.2px（固定设计稿基准）
  const baseRem = designWidth / 100; // 19.2px
  // 最终根字体大小 = 基准rem × 缩放比例（保证设计稿px与rem的换算关系）
  const finalRem = baseRem * ratio;

  // 5. 应用根字体大小（保留2位小数，避免精度问题）
  docEl.style.fontSize = finalRem.toFixed(2) + 'px';

  // 6. 存储关键参数到window，供业务组件使用
  window.screenRatio = ratio; // 最终缩放比例
  window.designRatio = designAspectRatio; // 设计稿宽高比
  window.screenWidth = clientWidth;
  window.screenHeight = clientHeight;
  window.baseRem = baseRem; // 设计稿基准rem（19.2px）
  // 注入设计稿宽高比到CSS变量
docEl.style.setProperty('--design-aspect-ratio', designAspectRatio.toFixed(3));
}

  setRemUnit();

  // 监听窗口resize事件
  let resizeTimer = null;
  window.addEventListener('resize', function() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function() {
      setRemUnit();
      // 触发自定义事件，通知其他组件屏幕尺寸变化
      const event = new CustomEvent('screenResize', {
        detail: {
          ratio: window.screenRatio,
          width: window.screenWidth,
          height: window.screenHeight
        }
      });
      window.dispatchEvent(event);
    }, 100);
  });

  // 监听页面显示/隐藏，重新计算（处理浏览器窗口切换）
  window.addEventListener('pageshow', function(e) {
    if (e.persisted) {
      setRemUnit();
    }
  });

  // 设置dpr，用于处理高清屏
  if (dpr >= 2) {
    const fakeBody = document.createElement('body');
    const testElement = document.createElement('div');
    testElement.style.border = '.5px solid transparent';
    fakeBody.appendChild(testElement);
    docEl.appendChild(fakeBody);
    if (testElement.offsetHeight === 1) {
      docEl.classList.add('hairlines');
    }
    docEl.removeChild(fakeBody);
  }
})(window, document);

