<template>
  <div class="dashboard-container">
    <div class="gauge-group">
      <div class="gauge-item" ref="speedGauge" data-label="车速"></div>
      <div class="gauge-item" ref="mileageGauge" data-label="里程"></div>
      <div class="gauge-item" ref="powerGauge" data-label="电量"></div>
      <div class="gauge-item" ref="waterGauge" data-label="水量"></div>
    </div>
    <div class="progress-section">
      <div class="progress-label">作业任务及进度</div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: '45%' }"></div>
        <div class="progress-text">45%</div>
      </div>
    </div>
  </div>
</template>

<script>
import echarts from 'echarts' // 4.9版本默认导入方式

export default {
  name: 'OperationMonitorDashboard',
  mounted() {
    this.$nextTick(() => {
      this.initGauges()
      window.addEventListener('resize', this.resizeGauges)
    })
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resizeGauges)
    this.gaugeInstances.forEach(instance => instance && !instance.isDisposed && instance.dispose())
  },
  data() {
    return {
      gaugeInstances: [],
      values: { speed: 50, mileage: 393, power: 78, water: 86 }
    }
  },
  methods: {
    // 初始化仪表盘（适配4.9版本）
    initGauges() {
      const gaugeConfigs = [
        // 车速：蓝色主题
        {
          ref: this.$refs.speedGauge,
          name: '车速',
          value: this.values.speed,
          max: 100,
          axisColor: [[1, new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#18c2f5' },
            { offset: 1, color: '#59e6ff' }
          ])]],
          pointerColor: '#59e6ff',
          detailBg: 'radial-gradient(circle at 35% 30%, #59e6ff 0%, #18c2f5 35%, #0da3c8 70%)'
        },
        // 里程：绿色主题
        {
          ref: this.$refs.mileageGauge,
          name: '里程',
          value: this.values.mileage,
          max: 500,
          axisColor: [[1, new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#36e282' },
            { offset: 1, color: '#72f1b3' }
          ])]],
          pointerColor: '#72f1b3',
          detailBg: 'radial-gradient(circle at 35% 30%, #72f1b3 0%, #36e282 35%, #1db46b 70%)'
        },
        // 电量：蓝紫主题
        {
          ref: this.$refs.powerGauge,
          name: '电量',
          value: this.values.power,
          max: 100,
          axisColor: [[1, new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#4fb0ff' },
            { offset: 1, color: '#6b6bff' }
          ])]],
          pointerColor: '#9ad1ff',
          detailBg: 'radial-gradient(circle at 35% 30%, #9ad1ff 0%, #4fb0ff 35%, #6b6bff 70%)'
        },
        // 水量：黄橙主题
        {
          ref: this.$refs.waterGauge,
          name: '水量',
          value: this.values.water,
          max: 100,
          axisColor: [[1, new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#ffb64a' },
            { offset: 1, color: '#fff4cc' }
          ])]],
          pointerColor: '#fff4cc',
          detailBg: 'radial-gradient(circle at 35% 30%, #fff4cc 0%, #ffb64a 35%, #ffd86a 70%)'
        }
      ]

      this.gaugeInstances = gaugeConfigs.map(config => {
        if (!config.ref) return null
        const instance = echarts.init(config.ref)
        instance.setOption(this.getGaugeOption(config))
        return instance
      }).filter(Boolean)
    },

    // 封装4.9版本兼容的仪表盘配置
   getGaugeOption(config) {
  const { name, value, max, axisColor, pointerColor, detailBg, detailColor = '#fff' } = config
  return {
    backgroundColor: 'transparent',
    tooltip: { show: false },
    // 新增graphic系列：绘制中心背景圆+数字（固定在指针原点）
    graphic: [
      // 1. 中心背景圆（指针原点）
      {
        type: 'circle',
        shape: {
          cx: '50%', // 仪表盘中心x（指针原点）
          cy: '50%', // 仪表盘中心y（指针原点）
          r: 40      // 半径40 → 对应原80px宽高的圆
        },
        style: {
          fill: detailBg, // 复用原渐变背景
          stroke: 'none'
        },
        z: 10 // 层级高于指针，避免被遮挡
      },
      // 2. 中心数字（指针原点）
      {
        type: 'text',
        left: '40%',
        top: '45%',
        style: {
          text: value,
          fontSize: 32,
          fontWeight: 800,
          fill: detailColor, // 数字颜色
          textAlign: 'center',
          textVerticalAlign: 'middle'
        },
        // 强制居中到原点（抵消text自身的偏移）
        transform: [
          {
            translate: [-16, 0] // 32px字体的半宽补偿，确保绝对居中
          }
        ],
        z: 11 // 层级高于背景圆
      }
    ],
    series: [
      {
        type: 'gauge',
        radius: '80%',
        center: ['50%', '50%'], // 指针原点（和graphic对齐）
        startAngle: 180,
        endAngle: 0,
        min: 0,
        max: max,
        splitNumber: 10,
        axisLine: {
          lineStyle: {
            width: 12,
            color: axisColor
          }
        },
        axisTick: {
          length: 8,
          lineStyle: { color: '#fff', width: 1 }
        },
        splitLine: {
          length: 15,
          lineStyle: { color: '#fff', width: 2 }
        },
        axisLabel: {
          color: '#fff',
          fontSize: 12,
          distance: 5
        },
        pointer: {
          show: true,
          type: 'arrow',
          length: '80%',
          width: 3,
          itemStyle: { color: pointerColor },
          z: 9 // 层级低于graphic的背景/数字
        },
        // 关闭原detail（改用graphic实现）
        detail: { show: false },
        title: { show: false },
        data: [{ value: value, name: name }]
      }
    ]
  }
},

    // 自适应（4.9版本兼容）
    resizeGauges() {
      this.gaugeInstances.forEach(instance => {
        if (instance && !instance.isDisposed) {
          instance.resize()
        }
      })
    }
  }
}
</script>

<style scoped>
/* 样式完全保留，无需修改 */
.dashboard-container {
  position: relative;
  /* height: 538px; */
  border-radius: 12px;
  padding: 18px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
 
  overflow: hidden;
}

.gauge-group {
  height: 387px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  /* gap: 16px; */
  /* flex: 1; */
  /* margin-bottom: 22px; */
}

.gauge-item {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 140px;
  border-radius: 8px;
  box-sizing: border-box;
  padding: 10px 0; /* 让刻度居上 */
}

.gauge-item::after {
  content: attr(data-label);
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  bottom: 50px;
  padding: 4px 16px;
  border-radius: 4px;
  background: #0f2b46; /* 设计图按钮底色 */
  color: #dff8ff;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(0,0,0,0.4);
  border: 1px solid rgba(255,255,255,0.1);
  white-space: nowrap;
}

.progress-section {
  width: 100%;
  background: rgba(15, 43, 70, 0.8);
  border-radius: 8px;
  padding: 12px;
  box-sizing: border-box;
  border: 1px solid rgba(255,255,255,0.1);
}

.progress-label {
  color: #dff8ff;
  font-size: 14px;
  margin-bottom: 8px;
  padding-left: 24px;
  font-weight: 700;
  background: url("~@/assets/homework/aside-title.png") no-repeat left center;
  background-size: 20px 20px;
}

.progress-bar {
  width: 100%;
  height: 20px;
  background: #0f2b46;
  border-radius: 10px;
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,0.1);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #18c2f5 0%, #36e282 100%);
  border-radius: 10px;
  transition: width 0.5s ease;
}

.progress-text {
  position: absolute;
  right: 5px;
  top: 50%;
  transform: translateY(-50%);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  background: #36e282;
  padding: 2px 8px;
  border-radius: 50px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

@media (max-width: 480px) {
  .dashboard-container { 
    padding: 10px; 
    height: auto; 
    min-height: 400px;
  }
  .gauge-group { gap: 8px; }
  .gauge-item { min-height: 120px; }
  .gauge-item::after { font-size: 12px; padding: 3px 12px; }
  .progress-bar { height: 16px; }
  .progress-text { font-size: 10px; padding: 1px 6px; }
}
</style>