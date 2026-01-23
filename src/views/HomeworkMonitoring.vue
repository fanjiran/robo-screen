<template>
  <div id="app">

    <!-- 完整界面阶段 -->
   
      <div  class="full-interface" key="interface-stage">
        <!-- 顶部区域 -->
        <header class="page-header">
          <div class="header-bg">
            智能作业中心
            <tab-nav></tab-nav>
          </div>
          <div class="header-right">
            <!-- 新增：全屏/退出全屏按钮 -->
            <div class="fullscreen-btn" @click="toggleFullscreen">
              {{ isFullscreen ? '退出全屏' : '全屏' }}
            </div>
            <div class="time-info">{{ currentTime }}</div>
          </div>
        </header>

        <!-- 中间主体 -->
        <main class="page-main">
          <div class="main-layout">
            <!-- 左侧统计区 -->
            <aside class="side-panel side-left panel-initial" :class="{ 'data-fade-in': dataFadeIn }">
             <transition name="map-fade" mode="out-in">
                <ProjectMap
                  v-if="mapLoaded"
                  :points="mapPoints"
                  :center="[120.671106, 31.108961]"
                  :zoom="13"
                  ref="mapComponent"
                  class="map-container"
                  @marker-click="onMarkerClick"
                />
              </transition>
              <div v-if="selectedMarker" class="marker-popup">
                <h4>{{ selectedMarker.name }}</h4>
                <p>状态：{{ selectedMarker.status }}</p>
                <p>经纬度：{{ selectedMarker.coord.join(', ') }}</p>
              </div>
            </aside>

            <!-- 中间地图区 -->
            <section class="map-area">
              <WorkContent @telemetry="handleTelemetry" />
            </section>

            <!-- 右侧统计区 -->
            <aside class="side-panel side-right panel-initial" :class="{ 'data-fade-in': dataFadeIn }">
              <RightAside ref="rightAside" :telemetry="telemetryProp"></RightAside>
            </aside>
          </div>
        </main>
        <!-- 底部数据区 -->
        <footer class="page-footer panel-initial" :class="{ 'data-fade-in': dataFadeIn }">
          <WorkFooter></WorkFooter>
        </footer>
      </div>

  </div>
</template>

<script>
import ProjectMap from '@/components/homework/MapChart.vue';
import WorkFooter from '@/components/homework/WorkFooter.vue';
// import VideoPanel from '@/components/project/VideoPanel.vue';
import RightAside from '@/components/homework/RightAside.vue';
import WorkContent from '@/components/homework/WorkContent.vue'
import TabNav from '@/components/Common/TabNav.vue'
export default {
  name: 'BigScreen',
  components: {TabNav,  ProjectMap,RightAside,WorkFooter,WorkContent },
  data() {
    return {
      stage:'full-interface',
      mapLoaded: true,
      dataFadeIn: true,
      earthLoadedFlag: true,
      currentTime: '',
      // 新增：全屏状态标识
      isFullscreen: false,
      // 数据部分
      coreStats: [
        { label: '当前在线', value: '10,000', unit: '辆' },
        { label: '累计接入设备数', value: '11000' },
        { label: '当前离线', value: '1000', unit: '辆' }
      ],
      deviceStats: [
        { icon: '🚗', label: '人工驾驶车', value: '1000辆' },
        { icon: '🤖', label: '机器人数量', value: '3000辆' },
        { icon: '🚜', label: '无人车数量', value: '800辆' },
        { icon: '👷', label: '环卫工人', value: '8000' }
      ],
      facilityStats: [
        { icon: '🚰', label: '加水桩', value: '1000' },
        { icon: '🔋', label: '充电桩', value: '1000' },
        { icon: '🗑️', label: '垃圾箱', value: '1000' }
      ],
      serviceStats: [
        { icon: '🏢', label: '客户数量', value: '999000000㎡' },
        { icon: '📊', label: '行驶累计里程', value: '1000000 Km' },
        { icon: '🚗', label: '无人驾驶占比', value: '40%' },
        { icon: '📈', label: '无人驾驶累计里程', value: '400000 Km' }
      ],
      workStats: [
        { label: '计划作业量', value: '800000' },
        { label: '已完成作业量', value: '400000' }
      ],
      stationVideos: [
        { src: 'https://placehold.co/150x80?text=充电加水桩', name: '充电加水桩视频' },
        { src: 'https://placehold.co/150x80?text=泊车位', name: '泊车位视频' }
      ],
      monitorVideos: [
        { src: 'https://placehold.co/200x100?text=作业车', name: '作业车监控' }
      ],
      workVideos: [
        { src: 'https://placehold.co/200x100?text=环卫车', name: '环卫车作业' }
      ],
      mapPoints: [
        { id: 'veh-1', name: '车A', coord: [120.671344, 31.108121], status: 'online', label: '车A' },
        { id: 'veh-2', name: '车B', coord: [120.671344, 31.108326], status: 'working', label: '车B' },
        { id: 'veh-3', name: '车C', coord: [120.671106, 31.108961], status: 'offline', label: '车C' }
      ],
      selectedMarker: null,
      alarmList: [
        { deviceId: 'QX102-7', content: '简短描述告警信息', time: '25-12-13 00:12:03' },
        { deviceId: 'QX102-7', content: '简短描述告警信息', time: '25-12-13 00:12:03' },
        { deviceId: 'QX102-7', content: '简短描述告警信息', time: '25-12-13 00:12:03' },
        { deviceId: 'QX102-7', content: '简短描述告警信息', time: '25-12-13 00:12:03' }
      ]
    ,
      pendingTelemetry: null,
      telemetryRetryCount: 0,
      lastTelemetry: null
    };
  },
  mounted() {
    this.updateTime();
    setInterval(() => this.updateTime(), 1000);
    
    // 监听全屏状态变化（兼容各浏览器）
    document.addEventListener('fullscreenchange', this.handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this.handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', this.handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', this.handleFullscreenChange);
    
    // If panel already visible, initialize RightAside; otherwise the watcher will handle it
    this.$nextTick(() => {
      if (this.dataFadeIn) {
        this.initRightAside();
      }
    });
    // if route carries vehicleId query, ask ProjectMap to load working info and set selects,
    // then forward vehicleId to WorkContent so it connects
    const vid = this.$route && this.$route.query && this.$route.query.vehicleId;
    if (vid) {
      this.$nextTick(async () => {
        try {
          const mapComp = this.$refs.mapComponent;
          if (mapComp && typeof mapComp._workingInfo === 'function') {
            // try to let map component set project/line/vehicle selects
            await mapComp._workingInfo(vid);
          }
        } catch (e) {
          console.warn('mapComp._workingInfo failed:', e);
        } finally {
          // emit to WorkContent to initiate connection regardless
          try { this.$eventBus.$emit('data-update', { vehicleId: vid }); } catch(e) { /* ignore */ }
        }
      });
    }
  },
  beforeUnmount() {
    // 移除全屏监听事件，避免内存泄漏
    document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', this.handleFullscreenChange);
    document.removeEventListener('mozfullscreenchange', this.handleFullscreenChange);
    document.removeEventListener('MSFullscreenChange', this.handleFullscreenChange);
  },
 
  methods: {
    createStars() {
      const container = this.$refs.starsContainer;
      if (!container) return;
      const starCount = 300;
      for (let i = 0; i < starCount; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        star.style.left = `${Math.random() * 100}vw`;
        star.style.top = `${Math.random() * 100}vh`;
        const size = Math.random() * 3 + 1;
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.animationDelay = `${Math.random() * 5}s`;
        container.appendChild(star);
      }
    },
    updateTime() {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      const weekday = weekdays[now.getDay()];
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      this.currentTime = `${year}-${month}-${day} ${weekday} ${hours}:${minutes}:${seconds}`;
    },
    onEarthAfterLeave() {
      console.log('🌍 地球已完全淡出，触发地图和数据动画');
      this.createStars();

      this.$nextTick(() => {
        console.log('🔄 开始设置动画状态...');
        this.mapLoaded = true;
        this.dataFadeIn = true;

        setTimeout(() => {
          console.log('✅ 动画状态设置完成，检查DOM状态');
        }, 100);
      });
    },
    onMarkerClick(point) {
      this.selectedMarker = point;
      clearTimeout(this._popupTimer);
      this._popupTimer = setTimeout(() => { this.selectedMarker = null; }, 4000);
    },
    // 新增：切换全屏/退出全屏（兼容所有浏览器）
    toggleFullscreen() {
      if (this.isFullscreen) {
        // 退出全屏
        if (document.exitFullscreen) {
          document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          document.msExitFullscreen();
        }
      } else {
        // 进入全屏（针对#app容器）
        const app = document.getElementById('app');
        if (app.requestFullscreen) {
          app.requestFullscreen();
        } else if (app.webkitRequestFullscreen) {
          app.webkitRequestFullscreen();
        } else if (app.mozRequestFullScreen) {
          app.mozRequestFullScreen();
        } else if (app.msRequestFullscreen) {
          app.msRequestFullscreen();
        }
      }
    },
    // 新增：监听全屏状态变化，更新isFullscreen
    handleFullscreenChange() {
      this.isFullscreen = !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
    }
    ,
    // 父组件接收 WorkContent 的遥测数据并转发给 RightAside
    handleTelemetry(payload) {
      try {
        console.debug('HomeworkMonitoring.handleTelemetry payload:', payload)
        const right = this.$refs.rightAside
        // 同步保存到 lastTelemetry 供 prop 下发（确保子组件在任意时序下都能收到最新数据）
        this.lastTelemetry = payload
        if (!right || typeof right.updateValues !== 'function') {
          // 保存待处理数据，稍后重试（避免时序问题）
          this.pendingTelemetry = payload
          if (!this._telemetryRetryTimer) {
            this.telemetryRetryCount = 0
            this._telemetryRetryTimer = setInterval(() => {
              this.telemetryRetryCount++
              const r = this.$refs.rightAside
              if (r && typeof r.updateValues === 'function') {
                r.updateValues({
                  speed: this.pendingTelemetry.speed,
                  mileage: this.pendingTelemetry.accumulatedMileage,
                  power: this.pendingTelemetry.power,
                  water: this.pendingTelemetry.vehicleWater
                })
                this.pendingTelemetry = null
                clearInterval(this._telemetryRetryTimer)
                this._telemetryRetryTimer = null
              } else if (this.telemetryRetryCount > 10) {
                console.warn('遥测数据转发超时，放弃重试')
                clearInterval(this._telemetryRetryTimer)
                this._telemetryRetryTimer = null
              }
            }, 300)
          }
          return
        }
        right.updateValues({
          speed: payload.speed,
          mileage: payload.accumulatedMileage,
          power: payload.power,
          water: payload.vehicleWater
        })
      } catch (e) {
        console.warn('处理遥测数据失败：', e)
      }
    }
    ,
    initRightAside() {
      try {
        const r = this.$refs.rightAside
        if (r && typeof r.initGauges === 'function') {
          r.initGauges()
        }
      } catch (e) {
        console.warn('初始化 RightAside 失败：', e)
      }
    }
  }
  ,
  watch: {
    dataFadeIn(newVal) {
      if (newVal) {
        setTimeout(() => {
          this.initRightAside()
        }, 300)
      }
    }
  }
  ,
  computed: {
    telemetryProp() {
      return this.lastTelemetry || null
    }
  }
};
</script>

<style lang="scss" scoped>
/* 全局布局 */
#app {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: url('@/assets/images/BG.png') no-repeat center center;
  background-size: 100% 100%;
  color: #fff;
  font-family: "微软雅黑", sans-serif;
  position: relative;
  height: 100vh; 
}
body{
  margin: 0;
  padding: 0;
  height: 100vh;
  overflow: hidden;
}

/* 顶部区域 */
.page-header {
  height: 95px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 38px;
  z-index: 10;
  position: relative;
}
.header-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: url('@/assets/images/标题背景.png') no-repeat center center;
  background-size: 100% 100%;
  z-index: -1;
  font-size: 36px;
  color: #FFFFFF;
  text-align: center;
  font-weight: bold;
  font-family: Alimama ShuHeiTi;
}
.title {
  font-size: 48px;
  margin: 0;
  font-weight: bold;
}
.header-right {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 20px;
  right: 35px;
}
/* 新增：全屏按钮样式（贴合科技风） */
.fullscreen-btn {
  font-family: Microsoft YaHei;
  font-weight: 400;
  font-size: 14px;
  color: #00FFE0;
  cursor: pointer;
  padding: 4px 12px;
  border: 1px solid rgba(0, 255, 224, 0.3);
  border-radius: 4px;
  transition: all 0.3s ease;
}
.fullscreen-btn:hover {
  background: rgba(0, 255, 224, 0.1);
  box-shadow: 0 0 8px rgba(0, 255, 224, 0.5);
  border-color: #00FFE0;
}
.fullscreen-btn:active {
  background: rgba(0, 255, 224, 0.2);
}
.percentage {
  font-size: 24px;
  color: #00FFE0;
  font-weight: bold;
}
.time-info {
  font-family: Microsoft YaHei;
  font-weight: 400;
  font-size: 14px;
  color: #BEFFF8;
}
.glow-text {
  color: #00FFE0;
  text-shadow: 0 0 10px #00FFE0;
  animation: glow 2s infinite alternate;
}
@keyframes glow {
  from { text-shadow: 0 0 10px #00FFE0; }
  to { text-shadow: 0 0 20px #00FFE0, 0 0 30px #00FFE0; }
}

/* 中间主体 */
.page-main {
//   flex: 1;
  overflow: hidden;
  position: relative;
  z-index: 10;
  padding: 11px 30px;
  display: flex;
  flex-direction: column;
}
.main-layout {
  display: flex;
  height: 100%;
}
.side-panel {
  width: 460px;
  height: 538px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  overflow-y: auto;
  background: url('@/assets/homework/content-left-right.png') no-repeat center center;
  background-size: 100% 100%;
}
.side-panel::-webkit-scrollbar {
  width: 4px;
}
.side-panel::-webkit-scrollbar-thumb {
  background-color: #00FFE0;
  border-radius: 2px;
}
.map-area {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  border-radius: 10px;
}
.map-container {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

/* 底部数据区 */
.page-footer {
  height: 380px;
  z-index: 10;
  position: relative;
  padding: 0 30px 0px 30px;
  box-sizing: border-box;
  overflow: hidden;
}

.star {
  position: absolute;
  background: #fff;
  border-radius: 50%;
  animation: twinkle 2s infinite ease-in-out;
  pointer-events: none;
}
@keyframes twinkle {
  0%, 100% { opacity: 0.2; }
  50% { opacity: 1; }
}

/* 地球过渡动画 */
.fullscreen-earth {
  position: fixed;
  top: 0; left: 0;
  width: 100vw; height: 100vh;
  z-index: 9999;
  background: #010826;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: translateZ(0);
  backface-visibility: hidden;
}
.fullscreen-earth-content {
  width: 100%;
  height: 100%;
}
.fullscreen-earth-leave-active {
  transition: opacity 2s ease-out !important;
  opacity: 1 !important;
}
.fullscreen-earth-leave-to {
  opacity: 0 !important;
}

/* 完整界面淡入 */
.full-interface {
  transform: translateZ(0);
  backface-visibility: hidden;
}
.full-interface-enter-active {
  transition: opacity 2s ease-in !important;
  opacity: 0 !important;
}
.full-interface-enter-to {
  opacity: 1 !important;
}

/* 初始状态 & 动画 */
.panel-initial {
  opacity: 0;
  transform: translateY(30px);
}
.map-fade-enter-active {
  transition: opacity 1.5s ease-out, transform 1.5s ease-out !important;
}
.map-fade-enter-from {
  opacity: 0 !important;
  transform: scale(0.95) !important;
}
.map-fade-enter-to {
  opacity: 1 !important;
  transform: scale(1) !important;
}
.data-fade-in {
  animation: dataFadeIn 1.5s ease-out forwards;
  opacity: 1 !important;
  transform: translateY(0) !important;
}
.side-left.data-fade-in { animation-delay: 0.2s; }
.side-right.data-fade-in { animation-delay: 0.4s; }
.page-footer.data-fade-in { animation-delay: 0.6s; }
@keyframes dataFadeIn {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 响应式适配 */
@media (max-width: 1600px) {
  .page-header { padding: 0 29px; }
}
@media (max-width: 1400px) {
  .page-header { padding: 0 20px; }
  .page-main { padding: 9px 15px; }
}
@media (max-width: 1200px) {
  .page-header { padding: 0 15px; }
  .page-main { padding: 9px 15px; }
  .footer-layout { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 900px) {
  .page-header { padding: 0 10px; }
  .footer-layout { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 768px) {
  .page-header { padding: 0 10px; }
  .page-main { padding: 5px 10px; }
  .footer-layout { grid-template-columns: repeat(2, 1fr); gap: 10px; }
}

/* marker popup */
.marker-popup {
  position: absolute;
  right: 24px;
  top: 24px;
  min-width: 200px;
  background: rgba(2, 20, 20, 0.9);
  border: 1px solid rgba(0,255,220,0.12);
  padding: 12px;
  color: #cff;
  box-shadow: 0 8px 30px rgba(0,0,0,0.6);
  z-index: 50;
  border-radius: 6px;
}
.marker-popup h4 { margin: 0 0 6px 0; font-size: 14px; }
.marker-popup p { margin: 0; font-size: 13px; color: #9fe7d9; }

/* 新增：全屏状态下的样式优化（可选） */
:fullscreen #app {
  background-size: cover;
}
:-webkit-full-screen #app {
  background-size: cover;
}
:-moz-full-screen #app {
  background-size: cover;
}
:-ms-fullscreen #app {
  background-size: cover;
}
</style>