<template>
  <div class="alarm-card"> 
    <div class="alarm-list">
      <!-- 列表表头 -->
      <div class="alarm-list-header">
        <div class="header-icon"></div>
        <div class="header-plate">Vin码</div>
        <div class="header-name">告警名称</div>
        <div class="header-time">告警时间</div>
      </div>
      <!-- 滚动视口：核心溢出控制 -->
      <div class="alarm-list-viewport" @mouseenter="onMouseEnter" @mouseleave="onMouseLeave">
        <div class="alarm-list-inner" ref="scrollInner">
          <div 
            v-for="(item, index) in duplicatedAlarms" 
            :key="index" 
            class="alarm-item" 
            :class="index % 2 === 0 ? 'row-even' : 'row-odd'"
          >
            <img class="gaojing-img" src="@/assets/images/gaojing.png" alt="告警图标" />
            <span class="device-id">{{ item.vehicleVin }}</span>
            <span class="alarm-content">{{ item.vehicleDriveInfo }}</span>
            <span class="alarm-time">{{ item.alarmTime }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { alarmDetailList } from '@/api/work/plan'

export default {
  props: {
    // 滚动速度（像素/秒）
    scrollSpeed: {
      type: Number,
      default: 6
    },
    // 滚动阻尼（越小越平滑，建议0.05-0.2）
    scrollDamping: {
      type: Number,
      default: 0.1
    }
  },
  data() {
    return {
      rafId: null,
      scrollPos: 0,
      targetScrollPos: 0, // 目标滚动位置（用于阻尼平滑）
      isHovering: false,
      resizeHandler: null,
      alarms: [],
      pendingResetTimer: null,
      itemHeight: 0, // 缓存单条告警项高度
      halfContentHeight: 0, // 缓存半份内容高度
      // 滚动相关配置（保留，保证动态效果不变）
      rowDurationMs: 900,    // per-row transition duration (ms)
      rowPauseMs: 1800,      // pause between rows (ms)
      cssResumeDelayMs: 3000, // resume CSS scrolling after idle (ms)
      cssTimerId: null,
      cssResumeTimer: null,
      refreshTimer:null,
    };
  },
  created() {
    // 仅保留滚动相关配置，删除所有 WebSocket 相关变量初始化
    this.alarms = []
  },
  mounted() {
    this.$nextTick(() => {
      // 预计算单条项高度，减少运行时计算
      this.calcItemHeight();
      this.initScroll();
      this.resizeHandler = () => this.resetScroll();
      this._alarmDetailList(); // 仅保留接口请求获取数据
      window.addEventListener('resize', this.resizeHandler);
    });
    // 删除 WebSocket 初始化调用
  },
  beforeUnmount() {
    this.stopScroll();
    clearInterval(this.refreshTimer); // 清除定时刷新定时器
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
  },
  computed: {
    duplicatedAlarms() {
      const base = (this.alarms && this.alarms.length) ? this.alarms.slice(0, 30) : [];
      return base.concat(base);
    }
  },
  methods: {
    // 仅保留接口获取告警数据的方法
    _alarmDetailList() {
     const fetchData = () => {
        alarmDetailList().then(res => {
          this.alarms = res.rows
          this.$nextTick(() => {
            this.calcItemHeight();
            this.initScroll();
          });
        })
      };

      // 立即执行一次
      fetchData();
      // 每5分钟刷新一次（300000毫秒=5分钟）
      this.refreshTimer = setInterval(fetchData, 60*1000);
    },

    // 计算单条告警项高度（仅初始化时计算一次）
    calcItemHeight() {
      const inner = this.$refs.scrollInner;
      if (inner && inner.children.length > 0) {
        this.itemHeight = inner.children[0].offsetHeight || 40; // 兜底40px
      }
    },

    // 初始化滚动逻辑
    initScroll() {
      const viewport = this.$el.querySelector('.alarm-list-viewport');
      const inner = this.$refs.scrollInner;
      if (!viewport || !inner) return;

      const contentHeight = inner.scrollHeight;
      const viewHeight = viewport.clientHeight;
      this.halfContentHeight = contentHeight / 2;
      
      // 仅当内容高度超过视口高度时启动滚动
      if (contentHeight > viewHeight && inner.childElementCount > 0) {
        this.startScroll();
      } else {
        this.stopScroll();
        inner.style.transform = '';
        inner.style.transition = 'none'; // 重置过渡
        this.scrollPos = 0;
        this.targetScrollPos = 0;
      }
    },

    // CSS-based per-row smooth scrolling (low CPU)
    startScroll() {
      if (this.cssTimerId || this.isHovering) return;
      const inner = this.$refs.scrollInner;
      if (!inner) return;
      if (!this.itemHeight) this.calcItemHeight();
      if (!this.halfContentHeight) this.halfContentHeight = inner.scrollHeight / 2 || (this.itemHeight * (this.alarms.length || 1));

      const step = () => {
        if (this.isHovering) {
          // try again after pause
          this.cssTimerId = setTimeout(step, 300);
          return;
        }
        // set transition for smooth transform
        inner.style.transition = `transform ${this.rowDurationMs}ms ease`;
        // increment by one row
        const offset = this.itemHeight || 40;
        this.scrollPos += offset;
        if (this.scrollPos >= this.halfContentHeight) {
          this.scrollPos -= this.halfContentHeight;
        }
        const displayed = (this.scrollPos % this.halfContentHeight + this.halfContentHeight) % this.halfContentHeight;
        inner.style.transform = `translateY(-${displayed.toFixed(2)}px)`;
        // schedule next step after duration + pause
        this.cssTimerId = setTimeout(step, this.rowDurationMs + this.rowPauseMs);
      };

      // kick off immediately (with initial pause)
      this.cssTimerId = setTimeout(step, this.rowPauseMs);
    },

    // 停止滚动（清理 CSS 定时器）
    stopScroll() {
      if (this.cssTimerId) {
        clearTimeout(this.cssTimerId);
        this.cssTimerId = null;
      }
      if (this.cssResumeTimer) {
        clearTimeout(this.cssResumeTimer);
        this.cssResumeTimer = null;
      }
    },

    // 重置滚动状态（平滑重置，避免卡顿）
    resetScroll() {
      this.stopScroll();
      const inner = this.$refs.scrollInner;
      if (!inner) return;
      
      // reset position and restart CSS scrolling
      this.scrollPos = 0;
      inner.style.transform = '';
      inner.style.transition = 'none';
      this.$nextTick(() => {
        this.calcItemHeight();
        this.initScroll();
      });
    },

    // 防抖重置
    scheduleReset() {
      if (this.pendingResetTimer) {
        clearTimeout(this.pendingResetTimer);
      }
      this.pendingResetTimer = setTimeout(() => {
        this.pendingResetTimer = null;
        this.resetScroll();
      }, 150); // 延长防抖时间，减少高频重置
    },

    // 鼠标悬浮暂停（平滑减速）
    onMouseEnter() {
      this.isHovering = true;
    },

    // 鼠标离开恢复（平滑启动）
    onMouseLeave() {
      this.isHovering = false;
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
  padding: 8px 12px 20px 12px;
  overflow: hidden;
}

/* 列表容器：占满卡片剩余高度 */
.alarm-list {
  font-size: 13px;
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: hidden;
}

/* 列表表头：固定布局 */
.alarm-list-header {
  display: grid;
  grid-template-columns: 24px 70px 1fr 90px;
  gap: 12px;
  padding: 6px 10px;
  align-items: center;
  border-bottom: 1px solid rgba(0,255,204,0.06);
  color: #C7FFF6;
  font-weight: 700;
  background: rgba(0,0,0,0.08);
  flex-shrink: 0;
  margin-top:15px;
}

.alarm-list-header .header-name {
  text-align: left;
}

.alarm-list-header .header-time {
  text-align: right;
}

/* 滚动视口：硬件加速 */
.alarm-list-viewport {
  position: relative;
  width: 100%;
  flex: 1;
  overflow: hidden;
  /* 硬件加速，减少卡顿 */
  transform: translateZ(0);
  will-change: transform;
}

/* 滚动内容容器：无缝滚动核心 */
.alarm-list-inner {
  display: flex;
  flex-direction: column;
  /* 硬件加速，避免重绘抖动 */
  transform: translateZ(0);
  will-change: transform;
  width: 100%;
  /* 禁用文本选择，避免滚动时误选 */
  user-select: none;
}

/* 告警项：固定行高，避免布局偏移 */
.alarm-item {
  display: grid;
  grid-template-columns: 24px 70px 1fr 90px;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  color: #FFFFFF;
  border-bottom: 1px dashed rgba(0,255,204,0.06);
  box-sizing: border-box;
  width: 100%;
  /* 固定行高，避免内容变化导致高度抖动 */
  height: 40px;
  line-height: 24px;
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
  white-space: nowrap;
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
  white-space: nowrap;
}

/* 告警图标 */
.gaojing-img {
  width: 24px;
  height: 24px;
  align-self: center;
  flex-shrink: 0;
}

/* 隐藏滚动条 */
.alarm-list::-webkit-scrollbar {
  display: none;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
</style>