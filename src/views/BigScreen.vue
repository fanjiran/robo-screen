<template>
  <div id="app">
    <!-- 地球阶段 -->
    <transition 
      name="fullscreen-earth" 
      mode="out-in"
      @after-leave="onEarthAfterLeave"
    >
      <div 
        v-if="stage === 'fullscreen-earth'" 
        class="fullscreen-earth" 
        key="earth-stage"
      >
        <Earth3D
          ref="earthComponent"
          class="fullscreen-earth-content"
          @earth-loaded="onEarthLoaded"
        />
      </div>
    </transition>

    <!-- 完整界面阶段 -->
    <transition 
      name="full-interface" 
      mode="out-in"
    >
      <div v-if="stage === 'full-interface'" class="full-interface" key="interface-stage">
       

        <!-- 顶部区域 -->
        <header class="page-header">
          <div class="header-bg">
            鸿鹄智览 · 觅净未来
             <tab-nav></tab-nav>
          </div>
          <!-- <h1 class="title glow-text">鸿图智览·觅净未来</h1> -->
          <div class="header-right">
            <div class="fullscreen-btn" @click="toggleFullscreen">
              {{ isFullscreen ? '退出全屏' : '全屏' }}
            </div>
            <div class="time-info">{{ currentTime }}</div>
          </div>
          
        </header>

        <!-- 中间主体 -->
        <main class="page-main">
          <div class="main-layout">
            <!-- 左侧统计区：移除内联样式，改用CSS类控制初始状态 -->
            <aside class="side-panel side-left panel-initial" :class="{ 'data-fade-in': dataFadeIn }">
              <LeftAside />
            </aside>

            <!-- 中间地图区：使用transition控制动画 -->
            <section class="map-area">
              <transition name="map-fade" mode="out-in">
                <MapChart
                  v-if="mapLoaded"
                  :focus-region="'china'"
                  :markers="mapPoints"
                  ref="mapComponent"
                  class="map-container"
                />
              </transition>
            </section>

            <!-- 右侧统计区：移除内联样式 -->
            <aside class="side-panel side-right panel-initial" :class="{ 'data-fade-in': dataFadeIn }">
              <!-- <StatisticCard title="服务客户" :stats="serviceStats" type="list" />
              <StatisticCard title="当日作业量" :stats="workStats" type="work" /> -->
              <RightAside></RightAside>
            </aside>
          </div>
        </main>

        <!-- 底部数据区：移除内联样式 -->
        <footer class="page-footer panel-initial" :class="{ 'data-fade-in': dataFadeIn }">
          <div class="footer-layout">
            <VideoPanel title="场站（重点场站）" :videos="stationVideos" />
            <VideoPanel title="作业监控" :videos="monitorVideos" />
            <VideoPanel title="作业视频" :videos="workVideos" />
            <AlarmList title="告警信息" :alarmData="alarmList" />
          </div>
        </footer>
      </div>
    </transition>
  </div>
</template>

<script>
// import Earth3D from '@/components/Earth3D.vue';
import MapChart from '@/components/MapChart.vue';
import AlarmList from '@/components/AlarmList.vue';
import VideoPanel from '@/components/VideoPanel.vue';
import LeftAside from '@/components/LeftAside.vue';
import RightAside from '@/components/RightAside.vue'
import TabNav from '@/components/Common/TabNav.vue'
export default {
  name: 'BigScreen',
  components: { TabNav, MapChart, AlarmList, VideoPanel, LeftAside,RightAside },
  // Earth3D
  data() {
    return {
      // stage: 'fullscreen-earth',
      stage:'full-interface',
      mapLoaded: true,
      dataFadeIn: true,
      earthLoadedFlag: true,
      currentTime: '',
      isFullscreen: false,
      // 数据部分 - 根据设计图更新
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
      // 地图标注点：江苏 / 河北（可在运行时更新）
      mapPoints: [
        { name: '江苏', coord: [118.78, 32.04], value: 5236, symbolSize: [148, 80], labelInIconPos: [55, 14] },
        { name: '河北', coord: [114.48, 38.03], value: 2236, symbolSize: [148, 80], labelInIconPos: [55, 14] }
      ],
      alarmList: [
        { deviceId: 'QX102-7', content: '简短描述告警信息', time: '25-12-13 00:12:03' },
        { deviceId: 'QX102-7', content: '简短描述告警信息', time: '25-12-13 00:12:03' },
        { deviceId: 'QX102-7', content: '简短描述告警信息', time: '25-12-13 00:12:03' },
        { deviceId: 'QX102-7', content: '简短描述告警信息', time: '25-12-13 00:12:03' }
      ]
    };
  },
  mounted() {
    this.updateTime();
    setInterval(() => this.updateTime(), 1000);
    this.handleFullscreenChange = this.handleFullscreenChange.bind(this);
    document.addEventListener('fullscreenchange', this.handleFullscreenChange);
    
    // 兜底方案
    // setTimeout(() => {
    //   if (!this.earthLoadedFlag) {
    //     console.warn('⚠️ Earth3D事件未触发，执行兜底逻辑');
    //     this.onEarthLoaded();
    //   }
    // }, 8000);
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
    // onEarthLoaded() {
    //   console.log('✅ 地球加载完成，开始计时5秒');
    //   this.earthLoadedFlag = true;
      
    //   this.$nextTick(() => {
    //     setTimeout(() => {
    //       console.log('🔄 5秒计时结束，触发地球淡出');
    //       this.stage = 'full-interface';
    //     }, 5000);
    //   });
    // },
    // 关键修复：简化触发逻辑，强制同步更新
    onEarthAfterLeave() {
      console.log('🌍 地球已完全淡出，触发地图和数据动画');
      this.createStars();

      // 强制DOM更新后，立即触发动画（取消分步延迟，避免遗漏）
      this.$nextTick(() => {
        console.log('🔄 开始设置动画状态...');
        this.mapLoaded = true;
        this.dataFadeIn = true;
        // 调试日志：确认状态已更新
        console.log('📌 mapLoaded:', this.mapLoaded, 'dataFadeIn:', this.dataFadeIn);

        // 添加额外延迟确保DOM更新完成
        setTimeout(() => {
          console.log('✅ 动画状态设置完成，检查DOM状态');
        }, 100);
      });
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
      this.checkFullscreenStatus();
    },
    // 新增：独立的状态检查方法（统一逻辑，方便兜底）
    checkFullscreenStatus() {
      const fullscreenEl = document.fullscreenElement || 
                          document.webkitFullscreenElement || 
                          document.mozFullScreenElement || 
                          document.msFullscreenElement;
      // 只有#app全屏才算有效全屏
      this.isFullscreen = !!fullscreenEl && fullscreenEl.id === 'app';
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
  height: 100vh; /* 新增：确保容器占满视口高度，全屏时无黑边 */
}
body{
  margin: 0;
  padding: 0;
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
  height: 640px;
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
  //gap: 19px;
}
.side-panel {
  width: 500px;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 11px;
  overflow-y: auto;
  // padding-right: 10px;
  // scrollbar-width: thin;
  // scrollbar-color: #00FFE0 transparent;
  background: url('@/assets/images/side.png') no-repeat center center;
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
}
.map-container {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

/* 底部数据区 */
.page-footer {
  height: 278px;
  z-index: 10;
  position: relative;
  padding: 0 19px 54px 30px;
  box-sizing: border-box;
  overflow: hidden;
}
.footer-layout {
  display: grid;
  /* 四列固定宽度，贴合设计：每列 500px */
  /* 左/右列保持 500px，中间两列为 400px */
  grid-template-columns: 500px 400px 400px 500px;
  gap: 19px;
  height: 100%;
  justify-content: space-between;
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

/* 地球过渡动画（不变） */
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

/* 完整界面淡入（不变） */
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

/* 关键修复：初始状态用CSS类控制 */
.panel-initial {
  opacity: 0;
  transform: translateY(30px);
}

/* 地图淡入动画（修复：添加完整的transition状态） */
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

/* 数据淡入动画（修复：确保正确触发） */
.data-fade-in {
  animation: dataFadeIn 1.5s ease-out forwards;
  opacity: 1 !important;
  transform: translateY(0) !important;
}
/* 保留分步延迟，增强层次感 */
.side-left.data-fade-in { animation-delay: 0.2s; }
.side-right.data-fade-in { animation-delay: 0.4s; }
.page-footer.data-fade-in { animation-delay: 0.6s; }

/* 动画关键帧：完整的动画定义 */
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

/* 响应式适配 - 基于rem自适应 */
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