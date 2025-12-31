<template>
  <div class="alarm-card"> 
    <div class="alarm-list">
      <!-- 列表表头 -->
      <div class="alarm-list-header">
        <div class="header-icon"></div>
        <div class="header-plate">车牌号</div>
        <div class="header-name">告警名称</div>
        <div class="header-time">告警时间</div>
      </div>
      <!-- 滚动视口：核心溢出控制 -->
      <div class="alarm-list-viewport" @mouseenter="onMouseEnter" @mouseleave="onMouseLeave">
        <div class="alarm-list-inner" ref="scrollInner">
          <div 
            v-for="(item, index) in alarmData" 
            :key="index" 
            class="alarm-item" 
            :class="index % 2 === 0 ? 'row-even' : 'row-odd'"
          >
            <img class="gaojing-img" src="@/assets/images/gaojing.png" alt="告警图标" />
            <span class="device-id">{{ item.deviceId }}</span>
            <span class="alarm-content">{{ item.content }}</span>
            <span class="alarm-time">{{ item.time }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    alarmData: { 
      type: Array, 
      required: true,
      default: () => []
    },
    // 滚动速度（像素/秒）
    scrollSpeed: {
      type: Number,
      default: 30
    }
  },
  data() {
    return {
      rafId: null,
      scrollPos: 0,
      isHovering: false,
      resizeHandler: null // 存储resize回调，便于销毁
    };
  },
  mounted() {
    this.$nextTick(() => {
      this.initScroll();
      // 监听窗口resize，重新计算滚动容器尺寸
      this.resizeHandler = () => this.resetScroll();
      window.addEventListener('resize', this.resizeHandler);
    });
  },
  beforeUnmount() {
    this.stopScroll();
    // 移除resize监听
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
  },
  watch: {
    alarmData: {
      handler() {
        // 数据变化后重置滚动
        this.$nextTick(() => this.resetScroll());
      },
      deep: true
    }
  },
  methods: {
    // 初始化滚动逻辑
    initScroll() {
      const viewport = this.$el.querySelector('.alarm-list-viewport');
      const inner = this.$refs.scrollInner;
      if (!viewport || !inner) return;

      // 仅当内容高度超过视口高度时启动滚动
      const contentHeight = inner.scrollHeight;
      const viewHeight = viewport.clientHeight;
      
      if (contentHeight > viewHeight && inner.childElementCount > 0) {
        // 未复制过内容时，复制一份实现无缝滚动
        if (!inner.dataset.duplicated) {
          const clone = inner.innerHTML;
          inner.innerHTML += clone;
          inner.dataset.duplicated = 'true';
        }
        this.startScroll();
      } else {
        this.stopScroll();
        // 重置位置，避免残留transform
        inner.style.transform = '';
        this.scrollPos = 0;
      }
    },
    // 启动无缝滚动
    startScroll() {
      if (this.rafId || this.isHovering) return;

      const viewport = this.$el.querySelector('.alarm-list-viewport');
      const inner = this.$refs.scrollInner;
      if (!viewport || !inner) return;

      const viewHeight = viewport.clientHeight;
      const stepPerFrame = this.scrollSpeed / 60; // 60fps下每帧移动距离

      const tick = () => {
        if (this.isHovering) {
          this.rafId = requestAnimationFrame(tick);
          return;
        }

        this.scrollPos += stepPerFrame;
        // 滚动到一半时重置，实现无缝循环
        if (this.scrollPos >= inner.scrollHeight / 2) {
          this.scrollPos = 0;
        }
        // 限制最大滚动距离，避免溢出
        const maxScroll = Math.max(0, inner.scrollHeight / 2 - viewHeight);
        this.scrollPos = Math.min(this.scrollPos, maxScroll);
        
        inner.style.transform = `translateY(-${this.scrollPos}px)`;
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
    },
    // 停止滚动
    stopScroll() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },
    // 重置滚动状态
    resetScroll() {
      this.stopScroll();
      const inner = this.$refs.scrollInner;
      if (!inner) return;

      // 移除复制的内容，重新计算
      if (inner.dataset.duplicated) {
        const children = Array.from(inner.children);
        const half = Math.floor(children.length / 2);
        inner.innerHTML = '';
        children.slice(0, half).forEach(child => inner.appendChild(child));
        delete inner.dataset.duplicated;
      }

      this.scrollPos = 0;
      inner.style.transform = '';
      
      // 重新初始化滚动
      this.$nextTick(() => this.initScroll());
    },
    // 鼠标悬浮暂停
    onMouseEnter() {
      this.isHovering = true;
    },
    // 鼠标离开恢复
    onMouseLeave() {
      this.isHovering = false;
      // 离开后立即重启滚动
      this.$nextTick(() => this.startScroll());
    }
  }
};
</script>

<style scoped>
/* 卡片容器：100%继承父容器尺寸，flex垂直布局 */
.alarm-card {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: url(@/assets/images/bottom-left.png) no-repeat center;
  background-size: 100% 100%;
  box-sizing: border-box;
  padding: 8px 12px;
  overflow: hidden; /* 防止子元素溢出 */
}

/* 列表容器：占满卡片剩余高度，无固定宽度 */
.alarm-list {
  font-size: 13px;
  width: 100%; /* 移除固定宽度，自适应父容器 */
  flex: 1; /* 占满alarm-card剩余高度 */
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: hidden; /* 隐藏溢出，由内部viewport处理滚动 */
}

/* 列表表头：固定布局，自适应列宽 */
.alarm-list-header {
  display: grid;
  /* 自适应列宽：图标24px + 车牌号70px + 告警名称自适应 + 时间90px */
  grid-template-columns: 24px 70px 1fr 90px;
  gap: 12px;
  padding: 6px 10px;
  align-items: center;
  border-bottom: 1px solid rgba(0,255,204,0.06);
  color: #C7FFF6;
  font-weight: 700;
  background: rgba(0,0,0,0.08);
  /* 表头固定，不随滚动移动 */
  flex-shrink: 0;
  margin-top:15px;
}

.alarm-list-header .header-name {
  text-align: left;
}

.alarm-list-header .header-time {
  text-align: right;
}

/* 滚动视口：核心溢出控制，占满列表剩余高度 */
.alarm-list-viewport {
  position: relative;
  width: 100%;
  flex: 1; /* 占满alarm-list剩余高度 */
  overflow: hidden; /* 隐藏溢出，仅显示可视区域 */
}

/* 滚动内容容器：用于无缝滚动 */
.alarm-list-inner {
  display: flex;
  flex-direction: column;
  will-change: transform;
  width: 100%;
}

/* 告警项：自适应列宽，不溢出 */
.alarm-item {
  display: grid;
  /* 与表头列宽一致，保证对齐 */
  grid-template-columns: 24px 70px 1fr 90px;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  color: #FFFFFF;
  border-bottom: 1px dashed rgba(0,255,204,0.06);
  box-sizing: border-box; /* 内边距计入尺寸，避免溢出 */
  width: 100%;
}

/* 交替行背景色 */
.row-even {
  background-color: #0B4645;
}

.row-odd {
  background-color: #093635;
}

/* 车牌号样式 */
.device-id {
  color: #C7FFF6;
  font-weight: 700;
  font-size: 13px;
  white-space: nowrap; /* 防止换行溢出 */
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 告警名称：溢出省略 */
.alarm-content {
  color: #BFEFE6;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 告警时间 */
.alarm-time {
  color: #9FF2E6;
  text-align: right;
  font-size: 12px;
  white-space: nowrap; /* 防止换行溢出 */
}

/* 告警图标 */
.gaojing-img {
  width: 24px;
  height: 24px;
  align-self: center;
  flex-shrink: 0; /* 防止图标被压缩 */
}

/* 滚动条样式（仅兜底，实际由无缝滚动替代） */
.alarm-list::-webkit-scrollbar {
  display: none; /* 隐藏默认滚动条，改用无缝滚动 */
}

/* 闪烁动画（保留） */
@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
</style>