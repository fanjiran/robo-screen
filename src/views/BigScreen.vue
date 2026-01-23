<template>
  <div id="app">
    <!-- 视频启动阶段（替代原有地球阶段） -->
    <transition 
      name="fullscreen-earth" 
      @after-leave="onEarthAfterLeave"
    >
      <div 
        v-if="stage === 'fullscreen-earth'" 
        class="fullscreen-earth" 
        key="earth-stage"
      >
        <video-player 
          class="vjs-custom-skin"
          ref="videoPlayer"
          :options="playerOptions"
          @play="onPlayerPlay"
          @pause="onPlayerPause"
          @ended="onVideoEnded"
        ></video-player>
      </div>
    </transition>

    <!-- 完整界面阶段（移除earth.jpg和遮罩层） -->
    <transition 
      name="full-interface" 
      @after-enter="onFullInterfaceEntered"
    >
      <div v-if="stage === 'full-interface'" class="full-interface" key="interface-stage">
        <!-- 顶部区域 -->
        <header class="page-header panel-initial" :class="{ 'data-fade-in': showHeader }">
          <div class="header-bg">
            鸿鹄智览 · 觅净未来
            <tab-nav></tab-nav>
          </div>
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
            <!-- 左侧统计区 -->
            <aside class="side-panel side-left panel-initial" :class="{ 'data-fade-in': leftFadeIn }">
              <LeftAside :deviceStatisticsData = 'deviceStatisticsData' />
            </aside>

            <!-- 中间地图区（直接显示，无需等待earth.jpg淡出） -->
            <section class="map-area">
              <transition name="map-fade" mode="out-in">
                <MapChart
                  v-if="mapLoaded"
                  :focus-region="'china'"
                  :markers="mapPoints"
                  ref="mapComponent"
                  :play-sequence="playSequenceFlag"
                  @sequence-started="onSequenceStarted"
                  @sequence-ended="onSequenceEnded"
                  class="map-container"
                />
              </transition>
            </section>

            <!-- 右侧统计区 -->
            <aside class="side-panel side-right panel-initial" :class="{ 'data-fade-in': rightFadeIn }">
              <RightAside :serviceSummaryData = 'serviceSummaryData'></RightAside>
            </aside>
          </div>
        </main>

        <!-- 底部数据区 -->
        <footer class="page-footer panel-initial" :class="{ 'data-fade-in': footerFadeIn }">
          <div class="footer-layout">
            <VideoPanel title="园区场站" :videos="stationVideos" />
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
// import Earth3D from '@/components/Earth3D.vue'; // 移除：不再需要地球组件
import MapChart from '@/components/MapChart.vue';
import AlarmList from '@/components/AlarmList.vue';
import VideoPanel from '@/components/VideoPanel.vue';
import LeftAside from '@/components/LeftAside.vue';
import RightAside from '@/components/RightAside.vue'
import TabNav from '@/components/Common/TabNav.vue'
// import { listInfo } from '@/api/index'
import { deviceStatistics,vehicleDistribution,serviceSummary } from '@/api/work/plan'
export default {
  name: 'BigScreen',
  components: { TabNav, MapChart, AlarmList, VideoPanel, LeftAside,RightAside },
  data() {
    return {
      stage: 'fullscreen-earth',
      mapLoaded: false,
      // 移除：earth.jpg和遮罩层相关变量
      // showMask: false,
      // maskDuration: 1800,
      // showEarthImage: false,
      // earthImageDuration: 2800,
      showHeader: false,
      leftFadeIn: false,
      rightFadeIn: false,
      footerFadeIn: false,
      earthLoadedFlag: false, // 保留但不再使用，或可直接删除
      playSequenceFlag: false,
      currentTime: '',
      isFullscreen: false,
      playerOptions:{
        // 视频源（支持数组，多清晰度）
        sources: [{
          src: '/kaichang.mp4',
          type: 'video/mp4' // 视频格式
        }],
        // 控制栏配置
        controls: false, // 隐藏控制栏，符合启动页场景
        autoplay: true, // 自动播放
        muted: true, // 静音提高自动播放通过率
        preload: 'auto', // 预加载策略
        fluid: true, // 自适应容器宽度
        loop: false, // 关键：禁止视频循环播放，确保能触发ended事件
        bigPlayButton: false,
      },
      coreStats: [
        { label: '当前在线', value: '10,000', unit: '辆' },
        { label: '累计接入设备数', value: '11000' },
        { label: '当前离线', value: '1000', unit: '辆' }
      ],
      deviceStatisticsData:{},
      facilityStats: [
        { icon: '🚰', label: '加水桩', value: '1000' },
        { icon: '🔋', label: '充电桩', value: '1000' },
        { icon: '🗑️', label: '垃圾箱', value: '1000' }
      ],
      serviceSummaryData:{},
      vehicleDistribution:{},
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
    // this.getList()
    this.getDeviceStatistics()
    this.getServiceSummary()
    this.getVehicleDistribution()
  },
  methods: {
    /** 查询车辆信息列表 */
    // getList() {
    //   this.loading = true;
    //   listInfo(this.queryParams).then(response => {
    //     this.infoList = response.rows;
    //     this.total = response.total;
    //     this.loading = false;
    //     this.deviceLists = response.rows;
    //   });
    // },
    // 左侧区域
    getDeviceStatistics() {
      this.loading = true;
      deviceStatistics().then(response => {
        this.deviceStatisticsData = response.data;
        this.loading = false;
      });
    },
    getVehicleDistribution() {
      this.loading = true;
      vehicleDistribution().then(response => {
        this.vehicleDistributionData = response.data;
        this.loading = false;
      });
    },
    getServiceSummary() {
      this.loading = true;
      serviceSummary().then(response => {
        this.serviceSummaryData = response.data;
        this.loading = false;
      });
    },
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
    onPlayerPlay() {
      console.log('视频开始播放')
    },
    // 暂停事件
    onPlayerPause() {
      console.log('视频暂停')
    },
    // 核心修改：视频播放结束后直接触发数据面板淡入（移除earth.jpg和遮罩层逻辑）
    onVideoEnded() {
      console.log('✅ 视频播放结束，开始触发数据面板淡入流程');
      
      this.$nextTick(() => {
        // 1. 切换到完整界面阶段
        this.stage = 'full-interface';
        // 2. 直接加载地图（无需等待过渡层）
        this.mapLoaded = true;

        // 3. 延迟启动数据面板淡入（保证界面切换流畅，可调整延迟时间）
        const interfaceDelay = 300; // 界面切换缓冲时间，可自定义
        setTimeout(() => {
          // 逐次显示界面元素（数据淡入），保留原有层次感
          this.showHeader = true;
          setTimeout(() => { this.leftFadeIn = true; }, 200);
          setTimeout(() => { this.rightFadeIn = true; }, 400);
          setTimeout(() => { this.footerFadeIn = true; }, 600);

          // 地图淡入完成后启动省份逐个点亮动画
          const mapFadeDuration = 1500; // 与 .map-fade-enter-active 保持一致
          setTimeout(() => {
            this.playSequenceFlag = true;
          }, mapFadeDuration + 120); // 小缓冲
        }, interfaceDelay);
      });
    },
    // 保留：视频容器淡出后的回调
    onEarthAfterLeave() {
      console.log('🎬 视频容器已完全淡出');
      this.createStars();
    },
    onFullInterfaceEntered() {
      console.log('🖥️ 完整界面已进入');
    },
    onSequenceStarted() {
      console.log('🔔 省份序列点亮已开始');
    },
    onSequenceEnded() {
      console.log('🔔 省份序列点亮已结束');
      // 可选：重置 play flag，以支持未来再次触发
      this.playSequenceFlag = false;
    },
    // 切换全屏/退出全屏
    toggleFullscreen() {
      if (this.isFullscreen) {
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
    // 监听全屏状态变化
    handleFullscreenChange() {
      this.checkFullscreenStatus();
    },
    // 检查全屏状态
    checkFullscreenStatus() {
      const fullscreenEl = document.fullscreenElement || 
                          document.webkitFullscreenElement || 
                          document.mozFullScreenElement || 
                          document.msFullscreenElement;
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
  height: 100vh;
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
.header-right {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 20px;
  right: 35px;
}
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
}
.side-panel {
  width: 500px;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 11px;
  overflow-y: auto;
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
  height: 278px;
  z-index: 10;
  position: relative;
  padding: 0 30px 54px 30px;
  box-sizing: border-box;
  overflow: hidden;
}
.footer-layout {
  display: grid;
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

/* 视频容器过渡动画（复用原有样式，注释更新） */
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
//   transition: opacity 1s ease-out !important;
  opacity: 1 !important;
}
.fullscreen-earth-leave-to {
  opacity: 0 !important;
}

/* 完整界面淡入（优化流畅度） */
.full-interface {
  transform: translateZ(0);
  backface-visibility: hidden;
}
.full-interface-enter-active {
  transition: opacity 0.5s ease-in;
}
.full-interface-enter-from {
  opacity: 0;
}
.full-interface-enter-to {
  opacity: 1;
}

/* 初始状态控制 */
.panel-initial {
  opacity: 0;
  transform: translateY(30px);
}

/* 地图淡入动画（保留，确保地图平滑显示） */
.map-fade-enter-active {
  transition: opacity 1.5s ease-out, transform 1.5s ease-out !important;
}
.map-fade-enter-from {
  opacity: 0 !important;
  transform: scale(0.98) !important;
}
.map-fade-enter-to {
  opacity: 1 !important;
  transform: scale(1) !important;
}

/* 移除：earth.jpg和过渡遮罩层相关样式 */
/* .transition-mask { ... } */
/* .earth-image-overlay { ... } */

/* video-player 样式：确保视频全屏铺满容器 */
.fullscreen-earth .vjs-custom-skin {
  width: 100%;
  height: 100vh;
}

/* 数据淡入动画（保留原有层次感，优化流畅度） */
.panel-initial {
  opacity: 0;
  transform: translateY(18px);
  transition: opacity 1200ms cubic-bezier(.16,.84,.24,1), transform 1200ms cubic-bezier(.16,.84,.24,1);
  will-change: opacity, transform;
}
.data-fade-in {
  opacity: 1 !important;
  transform: translateY(0) !important;
}
.page-header.panel-initial {
  opacity: 0;
  transform: translateY(-12px);
  transition: opacity 1200ms cubic-bezier(.16,.84,.24,1), transform 1200ms cubic-bezier(.16,.84,.24,1);
  will-change: opacity, transform;
}
.page-header.data-fade-in {
  opacity: 1 !important;
  transform: translateY(0) !important;
}
.side-left.data-fade-in { transition-delay: 0.12s; }
.side-right.data-fade-in { transition-delay: 0.24s; }
.page-footer.data-fade-in { transition-delay: 0.36s; }

/* 左右面板更柔和的横向淡入 */
.side-left.panel-initial {
  opacity: 0;
  transform: translateX(-12px);
  transition: opacity 1200ms cubic-bezier(.16,.84,.24,1), transform 1200ms cubic-bezier(.16,.84,.24,1);
  will-change: opacity, transform;
}
.side-left.data-fade-in {
  opacity: 1 !important;
  transform: translateX(0) !important;
}
.side-right.panel-initial {
  opacity: 0;
  transform: translateX(12px);
  transition: opacity 1200ms cubic-bezier(.16,.84,.24,1), transform 1200ms cubic-bezier(.16,.84,.24,1);
  will-change: opacity, transform;
}
.side-right.data-fade-in {
  opacity: 1 !important;
  transform: translateX(0) !important;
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
  .page-main { padding: 0 10px; }
  .footer-layout { grid-template-columns: repeat(2, 1fr); gap: 10px; }
}
/* 全屏状态样式 */
:fullscreen #app,
:-webkit-full-screen #app,
:-moz-full-screen #app,
:-ms-fullscreen #app {
  background-size: cover;
}
</style>