<template>
  <div class="left-aside">
    <div class="title-bar">
        <img src="@/assets/project/left-right-top.png" alt="标题-bg" class="title-bg" />
        <div class="title-text">客户服务</div>
    </div>

    <div class="content-wrap">
      <!-- 中间卡片（设备汇总） -->
      <div class="device-card">
        <div class="device-box">
          <!-- four corner stats -->
          <div class="stat corner top-left">
            <div class="stat-value">{{ deviceDatas.onlineEquipment }}</div>
            <div class="stat-label">在线数</div>
          </div>
          <div class="stat corner top-right">
            <div class="stat-value">{{ deviceDatas.offlineEquipment }}</div>
            <div class="stat-label">离线数</div>
          </div>
          <div class="stat corner bottom-left">
            <div class="stat-value">{{ deviceDatas.workingEquipment }}</div>
            <div class="stat-label">作业中</div>
          </div>
          <div class="stat corner bottom-right">
            <div class="stat-value">{{ deviceDatas.idleEquipment }}</div>
            <div class="stat-label">空闲数</div>
          </div>

          <!-- center circle -->
          <div class="circle-inner center-circle">
            <div class="big-number">{{ deviceDatas.totalEquipment }}</div>
            <div class="small-label">设备数</div>
          </div>
        </div>
      </div>
      <div class="facilities">
        <div class="fac-card">
          <div class="fac-icon">
            <img src="@/assets/project/left-bottom1-1.png" alt="icon" class="iconicon" />
          </div>
          <div class="fac-value">{{ deviceDatas.waterPileTotal }}</div>
          <div class="fac-label">加水桩</div>
        </div>
        <div class="fac-card">
          <div class="fac-icon">
            <img src="@/assets/project/left-bottom2-1.png" alt="icon" class="iconicon" />
          </div>
          <div class="fac-value">{{ deviceDatas.chargingPileTotal }}</div>
          <div class="fac-label">充电桩</div>
        </div>
        <div class="fac-card">
          <div class="fac-icon">
            <img src="@/assets/project/left-bottom3-1.png" alt="icon" class="iconicon" />
          </div>
          <div class="fac-value">{{ deviceDatas.trashCanTotal }}</div>
          <div class="fac-label">垃圾箱</div>
        </div>
      </div>
    </div>
  </div>
</template>
 

<script>


export default {
  name: 'ProjectLeftAside',
  data() {
    return {
      countTimers: [],
    };
  },
  props: {
    stats: {
      type: Object,
      default: () => ({
        total: 500,
        online: 490,
        offline: 10,
        working: 400,
        idle: 100
      })
    },
    deviceDatas:{
      type: Object,
      default:()=>{
        
      }
    }
  }
  ,
  mounted() {
    this.animateCount();
  },
  beforeUnmount() {
    // clear any running timers
    if (this.countTimers && this.countTimers.length) {
      this.countTimers.forEach(t => clearInterval(t));
      this.countTimers = [];
    }
  },
  methods: {
    animateCount() {
      const selectors = ['.big-number', '.stat-value', '.fac-value'];
      const nodes = [];
      selectors.forEach(s => nodes.push(...Array.from(this.$el.querySelectorAll(s))));
      nodes.forEach(node => {
        const text = (node.innerText || '').replace(/[^\d]/g, '');
        const target = parseInt(text, 10);
        if (isNaN(target) || target <= 0) return;

        let current = 0;
        const steps = 30;
        const step = Math.max(1, Math.floor(target / steps));
        const timer = setInterval(() => {
          current += step;
          const displayValue = Math.min(current, target).toLocaleString();
          node.innerText = displayValue;
          if (current >= target) {
            clearInterval(timer);
          }
        }, 30);
        this.countTimers.push(timer);
      });
    }
  }
};
</script>

<style lang="scss" scoped>
.left-aside {
  /* bottom card tuning variables */
  --fac-card-width: 128px;
  --fac-card-height: 176px;
  --fac-icon-top: 36px;    /* icon distance from top of card */
  --fac-value-top: 107px;  /* value distance from top of card (pixel-precise) */
  --fac-icon-offset-x: 0;  /* horizontal offset if needed (px) */
  --fac-value-offset-x: 0;

  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center; /* ensure content centered horizontally in parent */
  box-sizing: border-box;

}

.title-bar{
    position:relative;
    width: 392px;
    height:48px;
    display:flex;
    align-items:center;
    justify-content:center;
    margin-top:39px;
}
.title-bg{
    position:absolute;
    left:0;
    right:0;
    top:0;
    bottom:0;
    width:100%;
    height:100%;
    object-fit:cover;
    opacity:0.98;
    pointer-events:none;
}
.title-text{
    position:relative;
    z-index:2;
    font-size:20px;
    font-weight:700;
    color:#fff;
    text-align:center;
    letter-spacing:2px;
    text-shadow:0 2px 8px rgba(0,0,0,0.6);
}

.content-wrap {
  width: 430px;
  height: auto;
  margin: 12px auto 0;
  // padding: 18px;
  box-sizing: border-box;
  // background-image: url('~@/assets/project/left-content.png');
  // background-repeat: no-repeat;
  // background-size: 430px 284px;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.device-card {
  width: 100%;
  height: 284px;
  box-sizing: border-box;

  background: url('~@/assets/project/left-content.png') center no-repeat;
  background-size: 100% 100%;
  position: relative;
  margin-top: 30px;
  .center-area {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .circle-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    width: 140px;
    height: 140px;
    position: absolute;
    left: 49.5%;
    top: 32%;
    transform: translate(-50%,-50%);
   
    z-index: 2;
    .big-number {
      color: #bffef1;
      font-size: 40px;
      font-weight: 700;
      line-height: 1;
    }
    .small-label {
      color: #9fe7d9;
      font-size: 20px;
      color: #fff;
      margin-top: 6px;
    }
  }

  .stat {
    position: absolute;
    max-width: 180px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    .stat-value {
      color: #ffffff;
      font-size: 20px;
      font-weight: 700;
    }
    .stat-label {
      color: #7fe1d7;
      font-size: 12px;
      margin-top: 6px;
    }
  }
  .corner.top-left { left: 70px; top: 15px; text-align: left; }
  .corner.top-right { right: 70px; top: 10px; text-align: right; align-items: flex-end; }
  .corner.bottom-left { left: 70px; top: 120px; text-align: left; }
  .corner.bottom-right { right: 70px; bottom: 120px; text-align: right; align-items: flex-end; }

}

.facilities {
  width: 100%;
  margin-top: 12px;
  display: flex;
  justify-content: space-between;
  .fac-card {
    width: var(--fac-card-width);
    height: var(--fac-card-height);
    border-radius: 6px;
    box-sizing: border-box;
    text-align: center;
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    padding-top: 0;
    background-color: transparent;
    .fac-icon {
      width: 82px;
      height: 60px;
      position: absolute;
      left: 20%;
      transform: translateX(-50%) translateX(var(--fac-icon-offset-x));
      top: var(--fac-icon-top);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2;
      // position: relative;
      img {
        width: 70px;
        height: 70px;
        display: block;
        position: absolute;
        left: 50%;
        transform: translateX(-50%);
        top: -20px;
        /* icon floating/pop animation */
        animation: iconFloat 3.6s ease-in-out infinite;
      }
      /* subtle pulse on inner overlay (background-size) */
      animation: overlayPulse 4s ease-in-out infinite;
      will-change: transform, background-size, opacity;
    }
    .fac-value {
      font-family: Helvetica Neue LT Pro;
      font-weight: normal;
      font-size: 26px;
      color: #FFFFFF;
      background: linear-gradient(0deg, #73FFD0 5.8837890625%, #0ADEF7 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      position: absolute;
      left: 50%;
      transform: translateX(-50%) translateX(var(--fac-value-offset-x));
      top: var(--fac-value-top);
      z-index: 2;
    }
    .fac-label {
      position: absolute;
      left: 50%;
      transform: translateX(-50%) translateX(var(--fac-value-offset-x));
      top: 140px;
      font-family: Microsoft YaHei;
      font-weight: 400;
      font-size: 16px;
      color: #FFFFFF;
    }
    /* outer/background per card */
    &:nth-child(1) {
      background-image: url('~@/assets/project/left-bottom1.png');
      background-repeat: no-repeat;
      background-position: center top;
      background-size: 100% 100%;
    }
    &:nth-child(2) {
      background-image: url('~@/assets/project/left-bottom2.png');
      background-repeat: no-repeat;
      background-position: center top;
      background-size: 100% 100%;
    }
    &:nth-child(3) {
      background-image: url('~@/assets/project/left-bottom3.png');
      background-repeat: no-repeat;
      background-position: center top;
      background-size: 100% 100%;
    }
    /* inner overlay placed on the .fac-icon element so it does not get covered */
    &:nth-child(1) .fac-icon {
      background-image: url('~@/assets/project/left-bottom1-2.png');
      background-repeat: no-repeat;
      background-position: center center;
      background-size: 82px 60px;
    }
    &:nth-child(2) .fac-icon {
      background-image: url('~@/assets/project/left-bottom2-2.png');
      background-repeat: no-repeat;
      background-position: center center;
      background-size: 82px 60px;
    }
    &:nth-child(3) .fac-icon {
      background-image: url('~@/assets/project/left-bottom3-2.png');
      background-repeat: no-repeat;
      background-position: center center;
      background-size: 82px 60px;
    }
  }
}

/* Animations for facility icons */
@keyframes iconFloat {
  0% { transform: translateX(-50%) translateX(var(--fac-icon-offset-x)) translateY(0) scale(1); }
  25% { transform: translateX(-50%) translateX(var(--fac-icon-offset-x)) translateY(-6px) scale(1.02); }
  50% { transform: translateX(-50%) translateX(var(--fac-icon-offset-x)) translateY(-10px) scale(1.04); }
  75% { transform: translateX(-50%) translateX(var(--fac-icon-offset-x)) translateY(-6px) scale(1.02); }
  100% { transform: translateX(-50%) translateX(var(--fac-icon-offset-x)) translateY(0) scale(1); }
}

@keyframes overlayPulse {
  0% { background-size: 82px 60px; opacity: 1; transform: translateY(0); }
  50% { background-size: 92px 68px; opacity: 0.95; transform: translateY(-4px); }
  100% { background-size: 82px 60px; opacity: 1; transform: translateY(0); }
}
</style>