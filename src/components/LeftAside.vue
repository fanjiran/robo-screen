<template>
  <div class="left-aside">
    <!-- 顶部统计区域 -->
    <div class="top-stats">
      <div class="top-stats-content">
        <div class="top-stats-values">
              <!-- 左侧：当前在线 -->
          <div class="stat-item stat-left">
            <div class="stat-label">当前在线</div>
            <div class="stat-value">10,000<span class="stat-unit">辆</span></div>
          </div>
          
          <!-- 中间：累计接入设备数（大圆形） -->
          <div class="stat-item stat-center">
            <div class="circle-bg">
            
              <div class="circle-value">11000</div>
            </div>
            <div class="circle-label">累计接入设备数</div>
          </div>
          
          <!-- 右侧：当前离线 -->
          <div class="stat-item stat-right">
            <div class="stat-label">当前离线</div>
            <div class="stat-value">1000<span class="stat-unit">辆</span></div>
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
            <img src="@/assets/images/形状 1200.png" alt="人工驾驶车" class="stat-icon" />
          </div>
          <div class="grid-value">1000</div>
          <div class="grid-label">人工驾驶车(辆)</div>
        </div>
        
        <!-- 右上：机器人数量 -->
        <div class="grid-item">
          <div class="icon-wrapper">
            <img src="@/assets/images/机器人.png" alt="机器人" class="stat-icon" />
          </div>
          <div class="grid-value">3000</div>
          <div class="grid-label">机器人数量(辆)</div>
        </div>
        
        <!-- 左下：无人车数量 -->
        <div class="grid-item">
          <div class="icon-wrapper">
            <img src="@/assets/images/无人车订单.png" alt="无人车" class="stat-icon" />
          </div>
          <div class="grid-value">800</div>
          <div class="grid-label">无人车数量(辆)</div>
        </div>
        
        <!-- 右下：环卫工人 -->
        <div class="grid-item">
          <div class="icon-wrapper">
            <img src="@/assets/images/人员 拷贝 2.png" alt="环卫工人" class="stat-icon" />
          </div>
          <div class="grid-value">8000</div>
          <div class="grid-label">环卫工人</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'LeftAside',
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

.icon-wrapper {
  position: relative;
  width: 100px;
  height: 66px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
  background: url('@/assets/images/dizuo.png') no-repeat center center;  
  background-size: 100% 100%;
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
}

.grid-label {
  font-family: Microsoft YaHei;
  font-weight: 400;
  font-size: 16px;
  color: #FFFFFF;
}
</style>