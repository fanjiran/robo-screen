<template>
  <div class="dashboard-container">
    <div class="gauge-group">
      <div class="gauge-item" ref="speedGauge" data-label="车速（km/h）"></div>
      <div class="gauge-item" ref="mileageGauge" data-label="里程(km)"></div>
      <div class="gauge-item" ref="powerGauge" data-label="电量(%)"></div>
      <div class="gauge-item" ref="waterGauge" data-label="水量(%)"></div>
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
  props: {
    telemetry: {
      type: Object,
      default: null
    },
    autoInit: {
      type: Boolean,
      default: true
    }
  },
  mounted() {
    // 初始化时先触发一次数据更新（确保初始值是父组件的）
    if (this.telemetry) {
      this.updateValues(this.mapTelemetryToValues(this.telemetry));
    }
    // Only auto-init when allowed by parent
    if (this.autoInit) {
      this.$nextTick(() => {
        this.initGauges()
      })
    }
    this.$eventBus.$on('data-update', (data) => {
      // 处理数据
      console.log(data,'data-update');
    });
  },
  beforeDestroy() {
    if (this._rightAsideResizeHandler) {
      try {
        window.removeEventListener('resize', this._rightAsideResizeHandler)
      } catch (e) {
        console.warn('移除 resize 监听失败：', e)
      }
      this._rightAsideResizeHandler = null
    }
    this.gaugeInstances.forEach(instance => instance && !instance.isDisposed && instance.dispose())
    this.$eventBus.$off('data-update', this.handleEvent);
  },
  data() {
    return {
      gaugeInstances: [],
      values: { speed: 0, mileage: 0, power: 0, water: 0 },
      gaugeInitAttempts: 0,
      pendingValues: null,
      // 新增：缓存仪表盘配置，避免更新时丢失样式
      gaugeConfigsCache: []
    }
  },
  methods: {
    handleDataUpdate(data){
      console.log(data,'handleDataUpdate')
    },
    // 新增：映射telemetry到values格式，确保拿到原始数据
    mapTelemetryToValues(telemetry) {
      if (!telemetry) return {};
      // 彻底剥离Vue响应式代理，获取原始数据
      const rawData = telemetry.__ob__ ? telemetry.__ob__.value : telemetry;
      return {
        speed: rawData.speed ? Math.round(rawData.speed * 3.6) : this.values.speed, // m/s 转换为 km/h
        mileage: rawData.accumulatedMileage ?? this.values.mileage,
        power: rawData.power ?? this.values.power,
        water: rawData.vehicleWater ?? this.values.water
      };
    },

    // 初始化仪表盘（适配4.9版本）
    initGauges() {
      if (!this.gaugeInitAttempts) this.gaugeInitAttempts = 0;
      this.gaugeInitAttempts++;

      this.$nextTick(() => {
        const speedRef = this.$refs.speedGauge;
        const mileageRef = this.$refs.mileageGauge;
        const powerRef = this.$refs.powerGauge;
        const waterRef = this.$refs.waterGauge;

        if (!speedRef || !mileageRef || !powerRef || !waterRef) {
          console.debug('当前 refs 状态:', { speedRef, mileageRef, powerRef, waterRef })
          if (this.gaugeInitAttempts <= 10) {
            console.warn('ECharts refs 未就绪，延迟初始化尝试次数：', this.gaugeInitAttempts);
            setTimeout(() => this.initGauges(), 300);
          } else {
            console.error('ECharts 初始化失败： refs 缺失，已停止重试');
          }
          return;
        }
        
        const gaugeConfigs = [
          { ref: speedRef, name: '车速（km/h）', value: this.values.speed, max: 20, axisColor: [[1, new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#18c2f5' }, { offset: 1, color: '#59e6ff' }])]], pointerColor: '#59e6ff', detailBg: 'radial-gradient(circle at 35% 30%, #59e6ff 0%, #18c2f5 35%, #0da3c8 70%)' },
          { ref: mileageRef, name: '里程', value: this.values.mileage, max: 500, axisColor: [[1, new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#36e282' }, { offset: 1, color: '#72f1b3' }])]], pointerColor: '#72f1b3', detailBg: 'radial-gradient(circle at 35% 30%, #72f1b3 0%, #36e282 35%, #1db46b 70%)' },
          { ref: powerRef, name: '电量', value: this.values.power, max: 100, axisColor: [[1, new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#4fb0ff' }, { offset: 1, color: '#6b6bff' }])]], pointerColor: '#9ad1ff', detailBg: 'radial-gradient(circle at 35% 30%, #9ad1ff 0%, #4fb0ff 35%, #6b6bff 70%)' },
          { ref: waterRef, name: '水量', value: this.values.water, max: 100, axisColor: [[1, new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#ffb64a' }, { offset: 1, color: '#fff4cc' }])]], pointerColor: '#fff4cc', detailBg: 'radial-gradient(circle at 35% 30%, #fff4cc 0%, #ffb64a 35%, #ffd86a 70%)' }
        ];

        // 缓存配置，用于更新时复用完整样式
        this.gaugeConfigsCache = gaugeConfigs;

        this.gaugeInstances = gaugeConfigs.map(config => {
          try {
            const instance = echarts.init(config.ref);
            instance.setOption(this.getGaugeOption(config));
            // add resize listener for chart responsiveness
            try {
              if (!this._rightAsideResizeHandler) {
                this._rightAsideResizeHandler = () => {
                  try {
                    // 修复：resize所有实例，而非单个
                    this.gaugeInstances.forEach(inst => inst && !inst.isDisposed && inst.resize());
                  } catch (e) { /* ignore */ }
                }
                window.addEventListener('resize', this._rightAsideResizeHandler);
              }
            } catch (e) { /* ignore */ }
            return instance;
          } catch (e) {
            console.error('ECharts 实例化失败：', e);
            return null;
          }
        }).filter(Boolean);

        // 如果有待处理的值，应用一次
        if (this.pendingValues) {
          const pending = this.pendingValues;
          this.pendingValues = null;
          this.updateValues(pending);
        }
      });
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
        splitNumber: 5,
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
    },

    // 对外接口：更新仪表数值（修复响应式+更新逻辑）
    updateValues(newValues = {}) {
    // 先把可能的响应式对象转为纯数据，避免 Vue Observer 干扰
    let safeValues = newValues
    try {
      safeValues = (newValues && typeof newValues === 'object') ? JSON.parse(JSON.stringify(newValues)) : newValues
    } catch (e) {
      safeValues = Object.assign({}, newValues)
    }
    // 合并新值
    // console.log('RightAside.updateValues called with', safeValues)
    this.values = Object.assign({}, this.values, {
      speed: safeValues.speed !== undefined ? safeValues.speed : this.values.speed,
      mileage: safeValues.mileage !== undefined ? safeValues.mileage : this.values.mileage,
      power: safeValues.power !== undefined ? safeValues.power : this.values.power,
      water: safeValues.water !== undefined ? safeValues.water : this.values.water
    })

    // 核心修复：销毁旧实例，重新初始化（强制刷新）
    if (this.gaugeInstances && this.gaugeInstances.length > 0) {
      this.gaugeInstances.forEach(instance => {
        if (instance && !instance.isDisposed) {
          instance.dispose(); // 销毁旧实例
        }
      });
      this.gaugeInstances = []; // 清空实例数组
    }

    // 重新初始化（立即渲染最新值）
    this.$nextTick(() => {
      this.initGauges();
    });
  }
},

  // 修复：深度监听+立即执行，确保响应式生效
  watch: {
    telemetry: {
      deep: true, // 监听对象内部属性变化
      immediate: true, // 初始化时立即执行
      handler(newVal) {
        // console.log(newVal,'newVal')
        if (!newVal) return
        try {
          // clone to plain object to avoid Vue Observer proxy interference
          let payload
          try {
            payload = JSON.parse(JSON.stringify(newVal))
          } catch (err) {
            payload = Object.assign({}, newVal)
          }
          // 映射数据格式，确保字段对应
          this.updateValues({
            speed: payload.speed ? Math.round(payload.speed * 3.6) : this.values.speed, // m/s 转换为 km/h
            mileage: payload.accumulatedMileage,
            power: payload.power,
            water: payload.vehicleWater
          })
        } catch (e) {
          console.warn('watch telemetry 更新失败：', e)
        }
      }
    }
  }
}
</script>

<style scoped>
/* 样式完全保留，无需修改 */
.dashboard-container {
  position: relative;
  height: 100%;
  /* border-radius: 12px; */
  padding: 15px;
  padding-bottom: 30px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  
  overflow: hidden;
}

.gauge-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  /* gap: 16px; */
  flex: 1;
  /* margin-bottom: 22px; */
}

.gauge-item {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 140px;
  border-radius: 8px;
  box-sizing: border-box;
  /* padding: 10px 0;  */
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