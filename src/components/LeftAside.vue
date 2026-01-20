<template>
  <div class="left-aside">
    <!-- 顶部统计区域 -->
    <div class="top-stats">
      <div class="top-stats-content">
        <div class="top-stats-values">
              <!-- 左侧：当前在线 -->
          <div class="stat-item stat-left">
            <div class="stat-label">当前在线</div>
            <div class="stat-value">{{ deviceStatisticsData.onlineEquipment }}<span class="stat-unit">辆</span></div>
          </div>
          
          <!-- 中间：累计接入设备数（大圆形） -->
          <div class="stat-item stat-center">
            <div class="circle-bg">
            
              <div class="circle-value">{{ deviceStatisticsData.totalEquipment }}</div>
            </div>
            <div class="circle-label">累计接入设备数</div>
          </div>
          
          <!-- 右侧：当前离线 -->
          <div class="stat-item stat-right">
            <div class="stat-label">当前离线</div>
            <div class="stat-value">{{ deviceStatisticsData.offlineEquipment}}<span class="stat-unit">辆</span></div>
          </div>
        </div>
     
      </div>
    </div>

    <!-- 底部详细统计区域（2x2网格） -->
    <div class="bottom-stats">
      <div class="stats-grid">
        <!-- 左上：人工驾驶车 -->
        <div class="grid-item">
          <div class="icon-wrapper">
            <span class="dizuo-bg" aria-hidden="true"></span>
            <img src="@/assets/images/形状 1200.png" alt="人工驾驶车" class="stat-icon" />
          </div>
          <div class="grid-value">{{ deviceStatisticsData.manualDrivingVehicles }}</div>
          <div class="grid-label">人工驾驶车(辆)</div>
        </div>
        
        <!-- 右上：机器人数量 -->
        <div class="grid-item">
          <div class="icon-wrapper">
            <span class="dizuo-bg" aria-hidden="true"></span>
            <img src="@/assets/images/机器人.png" alt="机器人" class="stat-icon" />
          </div>
          <div class="grid-value">{{ deviceStatisticsData.robots }}</div>
          <div class="grid-label">机器人数量(辆)</div>
        </div>
        
        <!-- 左下：无人车数量 -->
        <div class="grid-item">
          <div class="icon-wrapper">
            <span class="dizuo-bg" aria-hidden="true"></span>
            <img src="@/assets/images/无人车订单.png" alt="无人车" class="stat-icon" />
          </div>
          <div class="grid-value">{{ deviceStatisticsData.autonomousVehicles }}</div>
          <div class="grid-label">无人车数量(辆)</div>
        </div>
        
        <!-- 右下：环卫工人 -->
        <div class="grid-item">
          <div class="icon-wrapper">
            <span class="dizuo-bg" aria-hidden="true"></span>
            <img src="@/assets/images/人员 拷贝 2.png" alt="环卫工人" class="stat-icon" />
          </div>
          <div class="grid-value">{{ deviceStatisticsData.sanitationWorkers }}</div>
          <div class="grid-label">环卫工人</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'LeftAside',
  props:{
    deviceStatisticsData: {
      type: Object,
      required: true,
      default: () => {}
    }
  },
  mounted() {
    this.animateCount();
  },
  methods: {
    animateCount() {
      const nums = this.$el.querySelectorAll('.stat-value, .circle-value, .grid-value');
      nums.forEach(num => {
        const text = num.innerText.replace(/[^\d]/g, '');
        const target = parseInt(text);
        if (isNaN(target)) return;
        
        let current = 0;
        const step = target / 30;
        const timer = setInterval(() => {
          current += step;
          const displayValue = Math.min(Math.floor(current), target).toLocaleString();
          if (num.classList.contains('circle-value')) {
            num.innerText = displayValue;
          } else if (num.classList.contains('stat-value')) {
            const unit = num.querySelector('.stat-unit');
            num.innerHTML = displayValue + (unit ? `<span class="stat-unit">${unit.textContent}</span>` : '');
          } else {
            num.innerText = displayValue;
          }
          if (current >= target) clearInterval(timer);
        }, 30);
      });
    }
  }
};
</script>

<style scoped>
.left-aside {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* 顶部统计区域 */
.top-stats {
  display: grid;
  grid-template-columns: repeat(1, 1fr);
  grid-template-rows: repeat(1, 1fr);
  height: 100%;
}



.top-stats-content {
  width: 430px;
  height: 214px;
  margin: 35px 0 0 17px;
  position: relative;
  z-index: 2;
  
  background: url('@/assets/images/left-top.png') no-repeat center center;
  background-size: 100% 100%; /* 使用精确尺寸，不压缩 */
}
.top-stats-values{
  position: absolute;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  top: 15%;
}
.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.stat-left,
.stat-right {
  flex: 1;
  margin-top: 35px;
}

.stat-center {
  flex: 1.5;
}

.stat-label {
  margin-bottom: 10px;
  text-align: center;
  font-family: Adobe Heiti Std;
  font-weight: normal;
  font-size: 16px;
  color: #0FB3B1;
}

.stat-value {
  font-family: Helvetica Neue LT Pro;
  font-weight: normal;
  font-size: 16px;
  color: #FFFFFF;
  line-height: 16px;
}

.stat-unit {
  font-size: 16px;
  margin-left: 4px;
}

.dizuo-img {
  display: block;
  /* 不设置宽高，使用图片原始尺寸，不压缩 */
}

.circle-value {
  font-family: Helvetica Neue LT Pro;
  font-weight: normal;
  font-size: 40px;
  color: #FFFFFF;
  background: linear-gradient(0deg, #45FEFF 0%, #FFFFFF 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.circle-label {
font-family: Microsoft YaHei;
font-weight: 400;
font-size: 16px;
color: #FFFFFF;
line-height: 18px;
text-shadow: 0px 4px 5px rgba(0,0,0,0.77);
text-stroke: 1px #FFFFFF;
background: linear-gradient(0deg, #246BBB 0%, #FFFFFF 59.2529296875%, #246BBB 100%);
-webkit-text-stroke: 1px #FFFFFF;
-webkit-background-clip: text;
-webkit-text-fill-color: transparent;
}

/* 底部详细统计区域 */
.bottom-stats {
  flex: 1;
  padding: 20px 35px 35px 35px;
  box-sizing: border-box;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 15px;
  height: 100%;
}

.grid-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0, 46, 44, 0.6);
  border: 1px solid rgba(0, 240, 230, 0.3);
  border-radius: 8px;
  padding: 15px;
  box-shadow: 0 0 10px rgba(0, 240, 230, 0.2);
  transition: all 0.3s ease;
}

.grid-item:hover {
  border-color: rgba(0, 240, 230, 0.6);
  box-shadow: 0 0 15px rgba(0, 240, 230, 0.4);
  transform: translateY(-2px);
}

.grid-item {
  /* entrance animation */
  animation: fadeUp 0.6s ease both;
}

.stats-grid > .grid-item:nth-child(1) { animation-delay: 0.05s; }
.stats-grid > .grid-item:nth-child(2) { animation-delay: 0.1s; }
.stats-grid > .grid-item:nth-child(3) { animation-delay: 0.15s; }
.stats-grid > .grid-item:nth-child(4) { animation-delay: 0.2s; }

.icon-wrapper {
  position: relative;
  width: 100px;
  height: 66px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
  background: none;
  background-size: 100% 100%;
  overflow: visible;
}
.icon-wrapper::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(0, 240, 230, 0.4) 0%, rgba(0, 240, 230, 0.1) 50%, transparent 70%);
  transform: translate(-50%, -50%);
  animation: ripple 3s infinite ease-out;
}

@keyframes ripple {
  0% {
    width: 0;
    height: 0;
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
  100% {
    width: 200px;
    height: 200px;
    opacity: 0;
  }
}

.stat-icon {
  width: 44px;
  height: 44px;
  object-fit: contain;
  position: absolute;
  top: 0;
}

.grid-value {
background: linear-gradient(0deg, #73FFD0 5.8837890625%, #0ADEF7 100%);
  /* 2. 裁剪背景到文字区域（webkit前缀兼容Chrome/Safari） */
  -webkit-background-clip: text;
  background-clip: text;
  /* 3. 文字透明，显示背景渐变（webkit前缀+通用写法） */
  -webkit-text-fill-color: transparent;
  text-fill-color: transparent;
  /* 可选：如果text-fill-color不生效，用color: transparent兜底 */
  color: transparent;
  
  /* 可选：补充文字样式（按需调整） */
  font-size: 24px;
  font-weight: bold;
  /* shimmer + gradient movement for lively effect */
  background-size: 200% 100%;
  background-position: 0% 50%;
  animation: shine 3s linear infinite;
}

.grid-label {
  font-family: Microsoft YaHei;
  font-weight: 400;
  font-size: 16px;
  color: #FFFFFF;
}

/* icon glow pulse */
.icon-wrapper::before{
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%) scale(0.9);
  width: 80%;
  height: 70%;
  border-radius: 8px;
  background: radial-gradient(circle at center, rgba(34,240,217,0.28) 0%, rgba(34,240,217,0.06) 40%, rgba(34,240,217,0) 70%);
  filter: blur(8px);
  opacity: 0.9;
  pointer-events: none;
  animation: pulse 2.8s ease-in-out infinite;
  z-index: 0;
}

.icon-wrapper .stat-icon{ z-index: 2; transform-origin: center; animation: float 3.2s ease-in-out infinite; }

/* Animations */
@keyframes pulse {
  0% { transform: translate(-50%, -50%) scale(0.92); opacity: 0.85; }
  50% { transform: translate(-50%, -50%) scale(1.05); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(0.92); opacity: 0.85; }
}

@keyframes float {
  0% { transform: translateY(0) rotate(-2deg); }
  50% { transform: translateY(-6px) rotate(2deg); }
  100% { transform: translateY(0) rotate(-2deg); }
}

@keyframes shine {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

@keyframes fadeUp {
  0% { opacity: 0; transform: translateY(10px) scale(0.995); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

/* 扩散旋转的背景层（在 ::before 之上，但在图标下方） */
.icon-wrapper::after{
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%) scale(0.8) rotate(0deg);
  width: 72px;
  height: 48px;
  border-radius: 12px;
  background: radial-gradient(closest-side, rgba(34,240,217,0.32) 0%, rgba(34,240,217,0.12) 30%, rgba(34,240,217,0.02) 60%, rgba(34,240,217,0) 100%);
  filter: blur(6px);
  pointer-events: none;
  z-index: 1;
  opacity: 0.9;
  /* animation: expand + rotate and fade out, repeat with slight pause */
  animation: expandRotate 3.2s cubic-bezier(.2,.8,.2,1) infinite;
}

@keyframes expandRotate {
  0% {
    transform: translate(-50%, -50%) scale(0.7) rotate(0deg);
    opacity: 0.9;
  }
  60% {
    transform: translate(-50%, -50%) scale(1.25) rotate(220deg);
    opacity: 0.22;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.9) rotate(360deg);
    opacity: 0;
  }
}

/* simple background image pulse for dizuo using an inner span */
.dizuo-bg {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 100px;
  height: 66px;
  transform: translate(-50%, -50%) scale(1);
  background: url('@/assets/images/dizuo.png') no-repeat center center;
  background-size: 100% 100%;
  z-index: 0;
  pointer-events: none;
  filter: drop-shadow(0 8px 18px rgba(0,0,0,0.45));
  animation: bgPulse 3s ease-in-out infinite;
  will-change: transform, opacity;
}

@keyframes bgPulse {
  0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
  50% { transform: translate(-50%, -50%) scale(1.12); opacity: 0.98; }
  100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
}
</style>