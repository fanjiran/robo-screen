<template>
    <div class="vehicle-monitor-container">
      <!-- 主内容区域 -->
      <div class="main-content">
        <!-- 左侧3D场景 -->
        <div class="scene-container">
          <div ref="threeContainer" class="three-canvas"></div>
<!--   
          <div class="xuznze">
            <el-select @change="changeDevice" v-model="currentVehicleId" placeholder="请选择状态">
              <el-option
                v-for="item in deviceLists"
                :key="item.vehicleId"
                :label="item.vehicleNumber"
                :value="item.vehicleId"
              />
            </el-select>
          </div> -->
          <div class="scene-controls">
            <!-- 新增视角切换按钮 -->
            <div class="view-controls">
              <button @click="switchView('follow')" class="control-btn" :class="{ active: currentView === 'follow' }" title="随车视角">
                <i class="el-icon-video-camera"></i>
              </button>
              <button @click="switchView('driver')" class="control-btn" :class="{ active: currentView === 'driver' }" title="驾驶员视角">
                <i class="el-icon-user"></i>
              </button>
              <button @click="switchView('top')" class="control-btn" :class="{ active: currentView === 'top' }" title="俯视视角">
                <i class="el-icon-sort"></i>
              </button>
            </div>
            <!-- <button @click="resetCamera" class="control-btn" title="重置视角">
              <i class="el-icon-aim"></i>
            </button>
            <button @click="toggleAutoRotate" class="control-btn" :class="{ active: autoRotate }" title="加载点云图">
              <i class="el-icon-refresh"></i>
            </button> -->
            <!-- <button @click="toggleGrid" class="control-btn" :class="{ active: showGrid }" title="显示网格">
              <i class="el-icon-s-grid"></i>
            </button> -->
  
          </div>
  
          <!-- 视角状态显示 -->
          <div class="view-indicator">
            <span v-if="currentView === 'follow'">随车视角</span>
            <span v-if="currentView === 'driver'">驾驶员视角</span>
            <span v-if="currentView === 'top'">俯视视角</span>
          </div>
        </div>
  
       
      </div>
      <el-dialog :visible.sync="vehicleSimOpen">
        <VehicleSimulator :currentVehicleId = "this.currentVehicleId"></VehicleSimulator>
      </el-dialog>
    </div>
  </template>
  
  <script>
  import * as THREE from 'three';
  import { PCDLoader } from 'three/examples/jsm/loaders/PCDLoader';
  import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
  import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
  import {vehiclePosInfo,deviceInfoList} from "@/api/work/plan"
  import { MapParser } from '@/utils/mapParser.js';
  import {getCurrentDateTime} from '@/utils/date.js'
  // 引入ECharts
  import * as echarts from 'echarts';
  
  export default {
    name: 'HomeworkMonitoring',
    // components :{VehicleSimulator},
    data() {
      return {
        // Three.js相关
        scene: null,
        camera: null,
        renderer: null,
        controls: null,
        pointCloud: null,
        vehicleModel: null,
        vehicleObject: null,
        
        // 场景控制
        autoRotate: false,
        showGrid: true,
        currentView: 'follow', // 当前视角: follow, driver, top
        
        // 视角控制参数（优化后）
        viewParams: {
          follow: { 
            distance: 3,     // 跟车距离
            height: 0.3,       // 跟车高度
            lookAhead: 0.5     // 看向车辆前方距离
          },
          driver: { 
            offsetX: 0.05,    // 驾驶员横向偏移
            height: 0.12,     // 驾驶员视角高度
            lookAhead: 1    // 驾驶员看向前方距离
          },
          top: { 
            height: 1.5,      // 俯视高度
            distance: 0      // 俯视偏移
          }
        },
        
        // 标签页状态
        activeUpperTab: 0,
        activeLowerTab: 0,
        upperTabs: ['作业信息', '车辆信息'],
        lowerTabs: ['仪表信息', '监控信息'],
        
        
        // 任务信息
        taskInfo: {
          currentTimes: 1,
          totalTimes: 2,
          startTime: '2023-11-15 08:30:00',
          elapsedTime: '05:54:36',
          estimatedEndTime: '2023-11-15 16:30:00',
          totalDistance: '3.00',
          completedDistance: '1.80',
          progress: '1.8/3KM',
          dailyTotalDistance: '240',
          dailyWorkDistance: '200',
          dailyIdleDistance: '40'
        },
        
        // WebSocket状态
        websocketStatus: 'disconnected', // disconnected, connecting, connected, error
        websocket: null,
        currentVehicleId:3,
        isConnected: false,
        isConnecting: false,
        connectionState: 'disconnected', // disconnected, connecting, connected
        // 消息相关
        messages: [],
        autoScroll: true,
        filterType: '',
        lastMessageTime: null,
        vehicleDatas:[],
        
        // 调试相关
        showDebugInfo: process.env.NODE_ENV === 'development',
        listenerCount: 0,
        
        // 车辆数据
        vehicleData: {},
        // 电池数据
        batteryDatas:{},
        
        // 其他数据
        gears: ['P', 'N', 'D', 'R'],
        lights: [
          { id: 'turnLLAmpSt', text: '左转', icon: 'el-icon-arrow-left' },
          { id: 'headLampSt', text: '大灯', icon: 'el-icon-light' },
          { id: 'turnRLampSt', text: '右转', icon: 'el-icon-arrow-right' },
          { id: 'brkLampSt', text: '制动', icon: 'el-icon-warning' },
          { id: 'dblFlashLampSt', text: '双闪', icon: 'el-icon-star-off' },
          { id: 'widthLampSt', text: '示廓灯', icon: 'el-icon-lightning' }
        ],
        
        // 动画相关
        animationId: null,
        targetPosition: new THREE.Vector3(0, 0, 0),
        currentPosition: new THREE.Vector3(0, 0, 0),
        targetRotation: 0,
        currentRotation: 0,
        pointcloudBounds: null,
        vehiclePosInfoDatas:null,
        vehicleSimOpen:false,
        actionTypeMap: {
          "SHUT_DOWN": "关机",
          "BOOTING_UP": "开机过程",
          "BOOT_SUCCESSFUL": "开机成功",
          "STANDBY": "待机中",
          "GO_TO_STARTING_POINT_THE_TASK": "前往任务起点中",
          "ARRIVING_THE_STARTING_POINT_THE_TASK": "到达任务起点",
          "OPEN_UPPER_GARMENT": "打开上装",
          "IN_HOMEWORK": "作业中",
          "ARRIVING_THE_END_THE_TASK": "到达任务终点",
          "CLOSE_UPPER_GARMENT": "关闭上装",
          "GO_TO_CHARGING_POINT": "前往充电点",
          "ARRIVING_THE_CHARGING_POINT": "到达充电点位",
          "START_CHARGE": "开始充电",
          "CHARGE": "充电中",
          "END_CHARGE": "充电完毕",
          "GO_TO_ADD_WATER_POINT": "前往加水点",
          "ARRIVING_THE_ADD_WATER_POINT": "到达加水点位",
          "START_ADD_WATER": "开始加水",
          "ADDING_WATER": "加水中",
          "END_ADD_WATER": "加水完毕",
          "GO_TO_GARBAGE_DUMPING_SITE": "前往垃圾倾倒点",
          "ARRIVED_THE_GARBAGE_DUMPING_SITE": "到达垃圾倾倒点位",
          "START_GARBAGE_DUMPING": "开始倾倒",
          "GARBAGE_DUMPING": "垃圾倾倒中",
          "END_GARBAGE_DUMPING": "垃圾倾倒完毕",
          "GO_TO_PARKING_SPOT": "前往泊车点",
          "ARRIVED_THE_PARKING_SPOT": "到达泊车点",
          "START_PARKING": "开始泊车",
          "PARKING": "泊车中",
          "END_PARKING": "完成泊车"
        },
        // 新增：路线点位配置
        routeGroup: null, // 路线点位总容器
        laneData: null,   // 解析后的地图lane数据
        pointSizeConfig: { // 不同类型点的大小配置
          center: 0.1,    // 中心线点大小
          boundary: 0.08, // 边界点大小
          sample: 0.12    // 贴边采样点大小
        },
        ispdc:false,
        lastRenderTime: 0,
        deviceLists:[],
        connectedVehicleId:4,
        
        // ECharts实例
        rpmChart: null,
        speedChart: null
      };
    },
    computed: {
      vehicleStatus() {
        if (this.vehicleData.drivingSpeed > 0) {
          return '作业中';
        } else if (this.vehicleData.drivingSpeed === 0 && this.vehicleData.gear !== 'N') {
          return '暂停中';
        } else {
          return '待命状态';
        }
      },
      statusClass() {
        if (this.vehicleData.drivingSpeed > 0) return 'working';
        if (this.vehicleData.drivingSpeed === 0 && this.vehicleData.gear !== 'N') return 'paused';
        return 'standby';
      },
      websocketStatusText() {
        const statusMap = {
          'disconnected': '未连接',
          'connecting': '连接中...',
          'connected': '已连接',
          'error': '连接错误'
        };
        return statusMap[this.websocketStatus] || '未知状态';
      }
    },
    created(){
      this._vehiclePosInfo()
      this.$eventBus.$on('data-update', async (data) => {
        // 处理数据
        console.log(data,'data-update');
        if (data.vehicleId && data.vehicleId !== this.currentVehicleId) {
          this.currentVehicleId = data.vehicleId;
          // 确保异步调用完成
          try {
            await this.changeDevice();
          } catch (error) {
            console.error('车辆切换失败:', error);
          }
        }
      });
    },
    mounted() {
      this._deviceList()
      this.initThreeJS();
      // this.loadPointCloud();
      this.loadVehicleModel();
      this.animate();
      // 初始化ECharts仪表盘（如果refs尚未渲染则重试几次）
      this.initEchartsGauges();
      // 连接websocket
      this.initializeComponent()
      this.loadAllPoints();
      // 窗口大小变化时调整渲染器
      window.addEventListener('resize', this.onWindowResize);
      // 监听标签页切换，更新ECharts大小
      window.addEventListener('resize', this.resizeEcharts);
    },
    beforeDestroy() {
      // 清理资源
      if (this.animationId) {
        cancelAnimationFrame(this.animationId);
      }
      if (this.websocket) {
        this.websocket.close();
      }
      this.disconnectVehicle()
      window.removeEventListener('resize', this.onWindowResize);
      window.removeEventListener('resize', this.resizeEcharts);
      
      // 销毁ECharts实例
      if (this.rpmChart) {
        this.rpmChart.dispose();
      }
      if (this.speedChart) {
        this.speedChart.dispose();
      }
      
      // 清理Three.js资源
      if (this.renderer) {
        this.renderer.dispose();
      }
    },
    watch: {
      // 监听标签页切换，更新ECharts
      activeLowerTab(newVal) {
        if (newVal === 0) {
          this.$nextTick(() => {
            this.resizeEcharts();
            this.updateEchartsData();
          });
        }
      }
    },
    methods: {
      // 初始化ECharts仪表盘（带重试，避免refs未就绪导致报错）
      initEchartsGauges() {
        if (!this._echartsInitAttempts) this._echartsInitAttempts = 0;
        this._echartsInitAttempts++;

        this.$nextTick(() => {
          const rpmEl = this.$refs.speedRpmChart;
          const speedEl = this.$refs.speedKmChart;

          if (!rpmEl || !speedEl) {
            if (this._echartsInitAttempts <= 5) {
              console.warn('ECharts refs 未就绪，延迟初始化尝试次数：', this._echartsInitAttempts);
              setTimeout(() => this.initEchartsGauges(), 200);
            } else {
              console.error('ECharts 初始化失败：refs 缺失，已停止重试');
            }
            return;
          }

          try {
            // 初始化转速仪表盘
            this.rpmChart = echarts.init(rpmEl);
            // 初始化车速仪表盘
            this.speedChart = echarts.init(speedEl);

            // 设置仪表盘配置
            this.setEchartsOption();
            // 初始更新数据
            this.updateEchartsData();
          } catch (e) {
            console.error('ECharts 初始化异常：', e);
          }
        });
      },
      
      // 设置ECharts仪表盘配置
     setEchartsOption() {
    // 通用轴心配置（抽离复用）
    // const getAxisCenterConfig = (color) => ({
    //   type: 'circle',
    //   position: ['50%', '50%'],
    //   shape: { r: 10 },
    //   style: {
    //     fill: color,
    //     shadowBlur: 8,
    //     shadowColor: `${color}80`
    //   },
    //   z: 30,
    //   origin: ['50%', '50%']
    // });
  
    // 转速仪表盘配置（重点：splitNumber 设置为 3，实现4个刻度值）
    const rpmOption = {
      backgroundColor: 'transparent',
      tooltip: { formatter: '{a} <br/>{b} : {c} rpm' },
      series: [
        {
          name: '转速',
          type: 'gauge',
          startAngle: 90,
          endAngle: -270,
          radius: '90%',
          center: ['50%', '50%'],
          min: 0, // 最小值（必设，否则默认从0开始但分割数不对）
          max: 3000, // 最大值（示例：0-6000转）
          splitNumber: 2, // 分割数=3 → 刻度值数量=分割数+1=4个（0、2000、4000、6000）
          pointer: {
            show: true,
            length: '70%',
            width: 6,
            color: '#00ffff',
            shadowBlur: 0,
            itemStyle: {
              borderWidth: 0,
              shadowBlur: 0,
              clipPath: 'polygon(0 50%, 100% 30%, 100% 70%)'
            }
          },
          progress: {
            show: true,
            overlap: false,
            roundCap: true,
            clip: true,
            itemStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 1,
                y2: 0,
                colorStops: [{ offset: 0, color: '#0066ff' }, { offset: 1, color: '#00ffff' }]
              }
            }
          },
          axisLine: {
            lineStyle: {
              width: 10,
              color: [[1, 'rgba(0, 102, 255, 0.2)']],
              shadowBlur: 0
            }
          },
          splitLine: {
            show: true,
            length: '12%',
            lineStyle: { width: 2, color: '#00ffff' }
          },
          axisTick: {
            show: true,
            length: '6%',
            lineStyle: { width: 2, color: '#00ffff' }
          },
          axisLabel: {
            show: true,
            color: '#00ffff',
            fontSize: 12,
            distance: 20
            // 如需自定义刻度值显示（比如非均分），可开启formatter：
            // formatter: function (value) {
            //   // 只显示0、2000、4000、6000，其他隐藏
            //   const showValues = [0, 2000, 4000, 6000];
            //   return showValues.includes(value) ? value : '';
            // }
          },
          title: { show: false },
          detail: {
            valueAnimation: true,
            fontSize: 20,
            color: '#00ffff',
            fontWeight: 'bold',
            offsetCenter: [0, '70%'],
            formatter: '{value}',
            shadowBlur: 0
          },
          data: [{ value: 0, name: '转速' }]
        }
      ]
    };
  
    // 车速仪表盘配置（同理设置splitNumber=3，实现4个刻度值）
    const speedOption = {
      backgroundColor: 'transparent',
      tooltip: { formatter: '{a} <br/>{b} : {c} km/h' },
      series: [
        {
          name: '车速',
          type: 'gauge',
          startAngle: 90,
          endAngle: -270,
          radius: '90%',
          center: ['50%', '50%'],
          min: 0, // 最小值
          max: 120, // 最大值（示例：0-120km/h）
          splitNumber: 3, // 分割数=3 → 刻度值：0、40、80、120（共4个）
          pointer: {
            show: true,
            length: '70%',
            width: 6,
            color: '#ff6600',
            shadowBlur: 0,
            itemStyle: {
              borderWidth: 0,
              shadowBlur: 0,
              clipPath: 'polygon(0 50%, 100% 30%, 100% 70%)'
            }
          },
          progress: {
            show: true,
            overlap: false,
            roundCap: true,
            clip: true,
            itemStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 1,
                y2: 0,
                colorStops: [{ offset: 0, color: '#ff6600' }, { offset: 1, color: '#ffcc00' }]
              }
            }
          },
          axisLine: {
            lineStyle: {
              width: 10,
              color: [[1, 'rgba(255, 102, 0, 0.2)']],
              shadowBlur: 0
            }
          },
          splitLine: {
            show: true,
            length: '12%',
            lineStyle: { width: 2, color: '#ff6600' }
          },
          axisTick: {
            show: true,
            length: '6%',
            lineStyle: { width: 2, color: '#ff6600' }
          },
          axisLabel: {
            show: true,
            color: '#ff6600',
            fontSize: 12,
            distance: 20
          },
          title: { show: false },
          detail: {
            valueAnimation: true,
            fontSize: 20,
            color: '#ff6600',
            fontWeight: 'bold',
            offsetCenter: [0, '70%'],
            formatter: '{value}',
            shadowBlur: 0
          },
          data: [{ value: 0, name: '车速' }]
        }
      ]
    };
  
    this.rpmChart.setOption(rpmOption);
    this.speedChart.setOption(speedOption);
  },
      
      // 更新ECharts数据
      updateEchartsData() {
        if (!this.rpmChart || !this.speedChart) return;
        
        // 获取转速数据
        let rpmValue = 0;
        if (this.getChassisInfo() && this.getChassisInfo().data) {
          rpmValue = parseFloat(this.getChassisInfo().data.motorSpeed.toFixed(2)) || 0;
        }
        
        // 获取车速数据
        let speedValue = 0;
        if (this.getChassisInfo() && this.getChassisInfo().data) {
          speedValue = parseFloat(Math.round(this.getChassisInfo().data.drivingSpeed * 10) / 10) || 0;
        }
        
        // 更新转速仪表盘
        this.rpmChart.setOption({
          series: [{
            data: [{
              value: rpmValue
            }]
          }]
        });
        
        // 更新车速仪表盘
        this.speedChart.setOption({
          series: [{
            data: [{
              value: speedValue
            }]
          }]
        });
      },
      
      // 调整ECharts大小
      resizeEcharts() {
        if (this.rpmChart) {
          this.rpmChart.resize();
        }
        if (this.speedChart) {
          this.speedChart.resize();
        }
      },
      
      _deviceList(){
        deviceInfoList({}).then(res=>{
          this.deviceLists = res.data
        })
      },
      // 切换车状态
      async changeDevice() {
        // 1. 前置校验：避免重复操作或无效切换
        if (this.isConnecting) {
          this.$message.warning('当前正在连接车辆，请稍候');
          return;
        }
        
        const newVehicleId = this.currentVehicleId;
        if (!newVehicleId || newVehicleId === this.connectedVehicleId) {
          this.$message.info('未选择新车辆或车辆未变更');
          return;
        }
  
        try {
          // 2. 显示加载状态
          this.isConnecting = true;
          this.connectionState = 'connecting';
          this.$message.info(`正在切换至车辆 ${newVehicleId}...`);
          
          console.group(`🚗 切换车辆：${this.connectedVehicleId || '无'} → ${newVehicleId}`);
  
          // 3. 清理原有连接（核心：保证单车辆连接）
          await this.cleanupVehicleConnection();
  
          // 4. 重置车辆相关数据（避免数据污染）
          this.resetVehicleRelatedData();
  
          // 5. 加载新车辆基础数据
          await this.loadNewVehicleBasicData(newVehicleId);
  
          // 6. 建立新车辆连接
          await this.establishNewVehicleConnection(newVehicleId);
  
          // 7. 更新连接状态标识
          this.connectedVehicleId = newVehicleId;
          this.connectionState = 'connected';
          
          // 8. 更新车辆相关数据
          await this._vehiclePosInfo();

          // 9. 成功反馈
          this.$message.success(`已成功切换至车辆 ${newVehicleId}`);
          console.log(`✅ 车辆切换完成：${newVehicleId}`);
  
        } catch (error) {
          // 9. 异常处理
          console.error(`❌ 车辆切换失败：`, error);
          this.connectionState = 'disconnected';
          this.$message.error(`切换车辆失败：${error.message || '未知错误'}`);
          
          // 兜底：重置所有连接状态
          this.resetVehicleRelatedData();
          this.connectedVehicleId = null;
  
        } finally {
          // 10. 最终清理
          this.isConnecting = false;
          console.groupEnd();
          // 更新ECharts数据
          this.updateEchartsData();
        }
      },
      _vehiclePosInfo(){
        vehiclePosInfo(this.currentVehicleId).then(res=>{
          this.vehiclePosInfoDatas = res.data
        })
      },
  
      resetVehicleRelatedData() {
        // 1. 核心数据重置
        this.vehicleData = {};
        
        // 2. WebSocket相关重置
        this.websocketStatus = 'disconnected';
        this.isConnected = false;
        this.messages = [];
        this.lastMessageTime = null;
        
        // 3. 其他车辆数据重置
        this.vehicleDatas = {};
        this.batteryDatas = {};
        this.vehiclePosInfoDatas = null;
        
        // 4. 连接状态重置
        this.connectionState = 'disconnected';
        
        // 重置ECharts数据
        this.updateEchartsData();
      },
      async loadNewVehicleBasicData(vehicleId) {
        try {
          console.log(`📥 加载车辆 ${vehicleId} 基础数据`);
          
          // 1. 获取车辆位置信息
          const posRes = await vehiclePosInfo(vehicleId);
          if (posRes && posRes.data) {
            this.vehiclePosInfoDatas = posRes.data;
          }
  
        } catch (error) {
          console.warn(`⚠️ 加载车辆基础数据警告：`, error);
          // 非致命错误，不中断连接流程
        }
      },
      async establishNewVehicleConnection(vehicleId) {
        try {
          // 1. 建立WebSocket连接
          console.log(`🔌 连接新车辆 ${vehicleId}`);
          await this.$connectToVehicle(vehicleId);
  
          // 2. 等待连接确认（超时5秒）
          await this.waitForConnection(5000);
  
          // 3. 设置消息监听器
          this.setupMessageListeners();
  
          // 4. 标记连接状态
          this.isConnected = true;
          this.websocketStatus = 'connected';
  
          // 5. 重启动画循环
          if (!this.animationId) {
            this.animate();
          }
          
          // 6. 更新ECharts数据
          this.updateEchartsData();
  
        } catch (error) {
          throw new Error(`连接车辆 ${vehicleId} 失败：${error.message}`);
        }
      },
      // 初始化Three.js场景
      initThreeJS() {
        // 创建场景
        this.scene = new THREE.Scene();
        // 使用系统主色深色作为场景背景，增强整体风格一致性
        this.scene.background = new THREE.Color(0x002920);
        this.scene.fog = new THREE.Fog(0x002920, 10, 100);
        
        // 创建相机
        this.camera = new THREE.PerspectiveCamera(
          60, 
          this.$refs.threeContainer.clientWidth / this.$refs.threeContainer.clientHeight, 
          0.1, 
          1000
        );
        this.camera.position.set(15, 10, 15);
        this.camera.lookAt(0, 0, 0);
        
        // 创建渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(
          this.$refs.threeContainer.clientWidth,
          this.$refs.threeContainer.clientHeight
        );
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.$refs.threeContainer.appendChild(this.renderer.domElement);
        
        // 添加轨道控制器
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.autoRotate = this.autoRotate;
        this.controls.autoRotateSpeed = 0.5;
        
        // 添加光源
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
        
        // 添加网格地面
        // this.addGrid();
      },
  
      // 添加参考网格
      addGrid() {
        const gridHelper = new THREE.GridHelper(50, 50, 0x2a2a3a, 0x1a1a2a);
        gridHelper.position.y = -0.1;
        this.scene.add(gridHelper);
        
        // 添加坐标轴辅助
        // const axesHelper = new THREE.AxesHelper(5);
        // this.scene.add(axesHelper);
      },
      
      // 加载点云数据 - 修改为2D显示
      loadPointCloud() {
        const loader = new PCDLoader();
        loader.load('/3dMoudel/sample_map.pcd', (points) => {
          // 将3D点云转换为2D：固定Z轴为0
          const geometry = points.geometry;
          const positions = geometry.attributes.position.array;
          
          // 创建新的几何体，只保留X、Y坐标，Z坐标设为0
          const flattenedPositions = [];
          for (let i = 0; i < positions.length; i += 3) {
            flattenedPositions.push(positions[i]);     // X
            flattenedPositions.push(positions[i + 1]); // Y
            flattenedPositions.push(0);               // Z固定为0
          }
          
          // 创建新的BufferGeometry
          const flattenedGeometry = new THREE.BufferGeometry();
          flattenedGeometry.setAttribute('position', new THREE.Float32BufferAttribute(flattenedPositions, 3));
          
          // 创建新的点云对象
          const flattenedPoints = new THREE.Points(flattenedGeometry, new THREE.PointsMaterial({
            // 使用系统青绿色高亮点，配合整体界面色系
            color: 0x22F0D9,
            size: 0.06,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.2,
            vertexColors: false
          }));
          
          // 调整点云位置和旋转
          flattenedPoints.rotation.x = -Math.PI / 2;
          flattenedPoints.scale.set(0.1, 0.1, 0.1);
          flattenedPoints.position.set(0, 0, 0);
          
          this.pointCloud = flattenedPoints;
          this.scene.add(flattenedPoints);
          
          // 计算点云边界
          this.calculatePointcloudBounds(flattenedPoints);
          
          console.log('2D点云加载成功');
        }, undefined, (error) => {
          console.error('点云加载失败:', error);
          this.createTestPointCloud2D(); // 创建2D测试点云
        });
      },
      
      // 创建2D测试点云（备用方案）
      createTestPointCloud2D() {
        const points = [];
        const geometry = new THREE.BufferGeometry();
        
        // 创建平面上的随机点（Z轴固定为0）
        for (let i = 0; i < 5000; i++) {
          const x = (Math.random() - 0.5) * 50;
          const y = (Math.random() - 0.5) * 50;
          const z = 0; // 固定Z轴为0
          points.push(x, y, z);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        
        const material = new THREE.PointsMaterial({
          color: 0x22F0D9,
          size: 0.08,
          transparent: true,
          opacity: 0.9
        });
        
        this.pointCloud = new THREE.Points(geometry, material);
        this.scene.add(this.pointCloud);
        
        console.log('使用2D测试点云数据');
      },
      
      // 计算点云边界
      calculatePointcloudBounds(points) {
        if (!points) return;
        
        points.geometry.computeBoundingBox();
        this.pointcloudBounds = points.geometry.boundingBox;
        
        console.log('2D点云边界计算完成:', this.pointcloudBounds);
      },
      
    //   // 验证车辆位置
    //   validateVehiclePosition(data) {
    //     if (!this.pointCloud || !this.pointcloudBounds) {
    //       return false;
    //     }
        
    //     try {
    //       // 将车辆坐标转换为点云坐标系
    //       const vehiclePos = new THREE.Vector3(
    //             data.locatePose.x*0.1, 
    //             data.locatePose.z*0.1,  // Z转Y
    //             -data.locatePose.y*0.1   // Y转Z（注意符号）
    //         );
          
    //       return false;
    //     } catch (error) {
    //       console.error('坐标验证错误:', error);
    //       return false;
    //     }
    //   },
      
      // 加载车辆模型
      loadVehicleModel() {
        const loader = new GLTFLoader();
        loader.load('/3dMoudel/hongmi150.glb', (gltf) => {
          this.vehicleModel = gltf.scene;
          
          // 调整车辆模型大小和方向
          this.vehicleModel.scale.set(0.1, 0.1, 0.1);
          this.vehicleModel.rotation.y = Math.PI; // 旋转180度
  
          // 计算模型包围盒，获取底部高度
          this.vehicleModel.geometry?.computeBoundingBox();
          const box = new THREE.Box3().setFromObject(this.vehicleModel);
          const wheelYHeight = Math.abs(box.min.y); // 模型底部到原点的距离
          console.log('车轮实际高度（模型内）：', wheelYHeight);
  
          // 校准模型Y轴
          this.vehicleModel.position.y = wheelYHeight+0.05;
  
          // 创建车辆容器对象，用于平滑移动
          this.vehicleObject = new THREE.Group();
          this.vehicleObject.add(this.vehicleModel);
          this.scene.add(this.vehicleObject);
          
          // 设置初始位置
          this.vehicleObject.position.set(0, 0, 0);
          console.log('车辆模型加载成功');
        }, undefined, (error) => {
          console.error('车辆模型加载失败:', error);
          // 如果模型加载失败，创建立方体作为替代
          this.createTestVehicle();
        });
      },
      
      // 创建立方体作为测试车辆（备用方案）
      createTestVehicle() {
        const geometry = new THREE.BoxGeometry(2, 1, 4);
        const material = new THREE.MeshPhongMaterial({ 
          color: 0x4caf50,
          shininess: 30
        });
        
        const vehicle = new THREE.Mesh(geometry, material);
        vehicle.castShadow = true;
        
        // 添加车轮
        const wheelGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 8);
        const wheelMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
        
        const positions = [
          [1, -0.5, 1.5], [1, -0.5, -1.5],
          [-1, -0.5, 1.5], [-1, -0.5, -1.5]
        ];
        
        positions.forEach(pos => {
          const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(pos[0], pos[1], pos[2]);
          vehicle.add(wheel);
        });
        
        this.vehicleModel = vehicle;
        this.vehicleObject = new THREE.Group();
        this.vehicleObject.add(this.vehicleModel);
        this.vehicleModel.scale.set(0.1, 0.1, 0.1);
        this.scene.add(this.vehicleObject);
        
        console.log('使用测试车辆模型');
      },
      
      // 更新车辆数据
      updateVehicleData(data) {
        // 更新车辆位置和方向
        if (data.locatePose) {
          // 坐标系转换：Z-up 转 Y-up
          this.targetPosition.set(
            data.locatePose.x*0.1, 
            data.locatePose.z*0.1,  // Z转Y
            -data.locatePose.y*0.1   // Y转Z（注意符号）
          );
          this.targetRotation = data.locatePose.theta;
        }
        
        // 根据当前视角更新相机位置
        this.updateCameraPosition();
        
        // 更新ECharts数据
        this.updateEchartsData();
  
  
      
        this.vehicleData.lastUpdate = getCurrentDateTime();
      },
      
      updateCameraPosition() {
        if (!this.vehicleObject || this.targetRotation === undefined) return;
  
        // 1. 统一参数配置
        const viewParams = {
          follow: {
            followDist: 0.8,     
            followHeight: 0.3,   
            followSide: 0,       
            targetOffset: 0.5,   
            smoothFactor: 0.2,
            upY: 1
          },
          driver: {
            offsetX: 0,       
            offsetZ: 0.5,       
            height: 0.2,        
            lookAhead: 3.0,      
            smoothFactor: 0.15,
            upY: 1,
            lookOffsetZ: -0.2 
          }
        };
  
        // 2. 基础数据
        const vehiclePos = this.currentPosition;
        const theta = this.targetRotation;
        const forwardX = Math.cos(theta);
        const forwardZ = -Math.sin(theta);
        const lookDir = new THREE.Vector3(forwardX, 0, forwardZ).normalize();
  
        // 3. 跟车视角逻辑
        if (this.currentView === 'follow') {
          const params = viewParams.follow;
          const cameraTx = vehiclePos.x - forwardX * params.followDist + params.followSide;
          const cameraTy = vehiclePos.y + params.followHeight;
          const cameraTz = vehiclePos.z - forwardZ * params.followDist;
          this.camera.position.lerp(new THREE.Vector3(cameraTx, cameraTy, cameraTz), params.smoothFactor);
          const lookAtPos = vehiclePos.clone().add(lookDir.multiplyScalar(params.targetOffset));
          this.camera.lookAt(lookAtPos);
        }
  
        // 4. 驾驶员视角逻辑
        if (this.currentView === 'driver') {
          const params = viewParams.driver;
          const cameraTx = vehiclePos.x + forwardX * params.offsetZ + params.offsetX;
          const cameraTy = vehiclePos.y + params.height;
          const cameraTz = vehiclePos.z + forwardZ * params.offsetZ;
          this.camera.position.lerp(new THREE.Vector3(cameraTx, cameraTy, cameraTz), params.smoothFactor);
          const lookAtPos = vehiclePos.clone().add(lookDir.multiplyScalar(params.lookAhead));
          this.camera.lookAt(lookAtPos);
        }
  
        this.camera.up.set(0, viewParams.follow.upY, 0);
        this.camera.updateMatrixWorld();
      },
      switchView(viewType) {
        this.currentView = viewType;
        
        // 根据视角类型调整控制器
        switch (viewType) {
          case 'follow':
          case 'driver':
            // 随车视角和驾驶员视角禁用轨道控制，使用固定视角
            this.controls.enabled = true;
            break;
            
          case 'top':
            // 俯视视角启用轨道控制
            this.controls.enabled = true;
            break;
        }
        
        // 立即更新相机位置
        this.updateCameraPosition();
      },
     
      // 动画循环
      animate() {
        this.animationId = requestAnimationFrame(this.animate);
        // 限制帧率为30fps
        const now = performance.now();
        if (this.lastRenderTime && now - this.lastRenderTime < 1000 / 30) return;
        this.lastRenderTime = now;
        
        // 平滑移动车辆
        if (this.vehicleObject) {
          // 位置插值
          this.currentPosition.lerp(this.targetPosition, 0.1);
          this.vehicleObject.position.copy(this.currentPosition);
          
          const delta = this.getShortestAngleDelta(this.currentRotation, this.targetRotation);
          this.currentRotation += delta * 0.1;
          this.currentRotation = this.normalizeAngle(this.currentRotation);
          this.vehicleObject.rotation.y = this.currentRotation;
        }
        
        // 更新控制器
        this.controls.autoRotate = this.autoRotate;
        this.controls.update();
        
        // 仅在跟随/驾驶员视角下更新相机
        if (this.currentView === 'follow' || this.currentView === 'driver') {
          this.updateCameraPosition();
        }
        
        // 渲染场景
        this.renderer.render(this.scene, this.camera);
      },
      
      // 工具函数1：将角度归一化到 [-π, π] 范围
      normalizeAngle(angle) {
        angle = angle % (2 * Math.PI);
        if (angle > Math.PI) {
          angle -= 2 * Math.PI;
        }
        return angle;
      },
  
      // 工具函数2：计算两个角度之间的最短差值
      getShortestAngleDelta(current, target) {
        current = this.normalizeAngle(current);
        target = this.normalizeAngle(target);
        
        let delta = target - current;
        
        if (Math.abs(delta) > Math.PI) {
          delta = delta > 0 ? delta - 2 * Math.PI : delta + 2 * Math.PI;
        }
        
        return delta;
      },
      
      // 窗口大小变化处理
      onWindowResize() {
        if (!this.camera || !this.renderer) return;
        
        this.camera.aspect = this.$refs.threeContainer.clientWidth / this.$refs.threeContainer.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(
          this.$refs.threeContainer.clientWidth,
          this.$refs.threeContainer.clientHeight
        );
      },
      
      // 场景控制方法
      resetCamera() {
        this.camera.position.set(15, 10, 15);
        this.camera.lookAt(0, 0, 0);
        this.controls.reset();
        this.currentView = 'follow';
        this.controls.enabled = false;
      },
      
      toggleAutoRotate() {
        if(this.ispdc){
          // this.loadPointCloud
        }
      },
      
      toggleGrid() {
        this.showGrid = !this.showGrid;
        this.vehicleSimOpen = true;
      },
  
      // websocket相关方法
      initializeComponent() {
        try {
          console.log('🔧 初始化组件...')
          this.setupErrorHandling()
          this.connectVehicle()
        } catch (error) {
          console.error('❌ 组件初始化失败:', error)
        }
      },
      
      /**
       * 清理原有车辆连接
       */
      async cleanupVehicleConnection() {
        try {
          // 1. 断开原有WebSocket连接
          if (this.connectedVehicleId) {
            console.log(`🔌 断开原有车辆 ${this.connectedVehicleId} 连接`);
            await this.$disconnectVehicle(this.connectedVehicleId);
            await this.$disconnectVehicleWithWait(this.connectedVehicleId)
            
            // 清理监听器
            this.cleanupListeners();
            
            // 等待连接断开完成
            await new Promise(resolve => setTimeout(resolve, 300));
          }
  
          // 2. 停止车辆动画
          if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
          }
  
          // 3. 重置车辆位置
          if (this.vehicleObject) {
            this.vehicleObject.position.set(0, 0, 0);
            this.targetPosition.set(0, 0, 0);
            this.currentPosition.set(0, 0, 0);
            this.targetRotation = 0;
            this.currentRotation = 0;
          }
  
        } catch (error) {
          console.warn(`⚠️ 清理原有连接时警告：`, error);
        }
      },
      
      async connectVehicle() {
        if (this.isConnecting) return
        // 若已有连接，先清理
        if (this.connectedVehicleId && this.connectedVehicleId !== this.currentVehicleId) {
          await this.cleanupVehicleConnection();
        }
        this.isConnecting = true
        try {
          console.group(`🔌 连接车辆 ${this.currentVehicleId}`)
          
          // 清理现有连接
          await this.cleanupExistingConnection()
          
          // 建立新连接
          await this.$connectToVehicle(this.currentVehicleId)
  
          
          // 等待连接确认
          await this.waitForConnection(5000)
          
          this.isConnected = true
          this.isConnecting = false
  
          
          console.log('✅ 连接成功')
  
          // 自定义心跳配置
           this.$setHeartbeatConfig({
            interval: 15000, // 15秒一次心跳
            timeout: 30000    // 8秒超时
          });
          // 监听心跳消息
           this.$onVehicleMessageType(this.vehicleId, 'HEARTBEAT', (data) => {
            console.log('心跳响应:', data);
          });
          // 定时获取心跳状态
           this.heartbeatTimer = setInterval(() => {
              this.heartbeatStatus = this.$getVehicleHeartbeatStatus(this.vehicleId);
            }, 1000);
          // 设置消息监听器
          this.setupMessageListeners()
          
          // this.$message.success(`车辆 ${this.currentVehicleId} 连接成功`)
          
        } catch (error) {
          console.error('❌ 连接失败:', error)
          this.handleConnectionError(error)
        } finally {
          console.groupEnd()
        }
      },
  
      
      
      waitForConnection(timeout = 5000) {
        return new Promise((resolve, reject) => {
          const startTime = Date.now()
          const checkInterval = 100
          
          const checkConnection = () => {
            const status = this.$getVehicleStatus(this.currentVehicleId)
            
            if (status && status.isConnected) {
              console.log('✅ 连接状态确认: 已连接')
              resolve(true)
              return
            }
            
            if (Date.now() - startTime > timeout) {
              reject(new Error(`连接超时 (${timeout}ms)`))
              return
            }
            
            setTimeout(checkConnection, checkInterval)
          }
          
          checkConnection()
        })
      },
      
      async cleanupExistingConnection() {
        try {
          const status = this.$getVehicleStatus(this.currentVehicleId)
          if (status && status.isConnected) {
            console.log('🔌 清理现有连接...')
            await this.$disconnectVehicle(this.currentVehicleId)
            await new Promise(resolve => setTimeout(resolve, 500))
          }
        } catch (error) {
          console.warn('清理连接时警告:', error)
        }
      },
      
      setupMessageListeners() {
        console.log('🎧 设置消息监听器...')
        
        // 清理旧的监听器
        this.cleanupListeners()
        
        try {
          // 监听特定车辆的所有消息
          this.$onVehicleMessages(this.currentVehicleId, (data, vehicleId) => {
            this.handleVehicleMessage(data, vehicleId)
          })
          this.listenerCount++
          
          // 监听所有消息
          this.$onAllMessages((data, vehicleId, messageType) => {
            this.handleAllMessages(data, vehicleId, messageType)
          })
          this.listenerCount++
          
          console.log(`✅ 监听器设置完成，共 ${this.listenerCount} 个监听器`)
          
        } catch (error) {
          console.error('❌ 设置监听器失败:', error)
        }
      },
      
      handleVehicleMessage(data, vehicleId) {
        this.processIncomingMessage('车辆监听器', data, vehicleId)
      },
      
      handleAllMessages(data, vehicleId, messageType) {
        this.processIncomingMessage('全局监听器', data, vehicleId, messageType)
      },
      
      processIncomingMessage(source, data, vehicleId, messageType = null) {
        const timestamp = new Date().toLocaleTimeString()
        
        try {
          // 确定消息类型
          const actualMessageType = messageType || data.websocketType
          
          if (!actualMessageType) {
            console.warn('⚠️ 消息缺少websocketType字段')
            return
          }
          
      
          
          // 更新最后消息时间
          this.lastMessageTime = timestamp
          
          // 更新车辆数据
          this.updateWebsoketData(actualMessageType, data)
          
        } catch (error) {
          console.error('❌ 消息处理错误:', error)
        }
      },
      
      updateWebsoketData(messageType, data) {
        if (!data) {
          console.warn('updateWebsoketData called with undefined data, ignoring');
          return;
        }
        if (!this.vehicleDatas[messageType]) {
          this.$set(this.vehicleDatas, messageType, {})
        }

        this.$set(this.vehicleDatas[messageType], 'data', {
          ...data,
          receivedAt: Date.now(),
          formattedTime: new Date().toLocaleTimeString()
        });

        if (data.websocketType === 'VEHICLE_POSITIONING_INFORMATION') {
          this.updateVehicleData(data);
          // 广播车辆定位信息给其他组件（例如 MapChart）使用
          try {
            // this.$eventBus?.$emit('vehicle-position', data);
            // console.log('emit vehicle-position', data);
            this.$eventBus?.$emit('vehicle-position', data);
          } catch (e) {
            console.warn('EventBus emit failed', e);
          }
        }
        if (data.websocketType === 'VEHICLE_ACTION_INFORMATION') {
          try {
            console.log('emit vehicle-VEHICLE_ACTION', data);
            this.$eventBus?.$emit('VEHICLE_ACTION', data);
          } catch (e) {
            console.warn('EventBus emit failed', e);
          }
        }


        // 更新ECharts数据
        this.updateEchartsData();

        // 向父组件上报关键遥测数据（供 RightAside 渲染）
        try {
          const chassis = this.getChassisInfo();
          const batterry = this.getBatteryLevel()
          if (chassis && chassis.data) {
            const speed = parseFloat(Math.round(chassis.data.drivingSpeed * 10) / 10) || 0;
            const accumulatedMileage = chassis.data.accumulatedMileage || 0;
            const vehicleWater = chassis.data.vehicleWater || 0;
            // const vehicleGarbage = chassis.data.vehicleGarbage || 0;
            const power = batterry.data.bmsBatsoc
            const payload = { speed, accumulatedMileage, vehicleWater,power }
            // console.log('上报遥测 telemetry:', payload)
            this.$emit('telemetry', payload)

          }
        } catch (e) {
          // 不阻塞主流程
          console.warn('上报遥测数据失败：', e)
        }
      },
      
      // 获取电池信息
      getBatteryLevel() {
        return this.vehicleDatas?.VEHICLE_BATTERY_INFORMATION
      },
      
      // 获取底盘信息
      getChassisInfo() {
        const chassData = this.vehicleDatas?.VEHICLE_CHASSIS_INFORMATION
        return chassData 
      },
      
      // 获取挡位信息
      getGearInfo(){
        const chassData= this.vehicleDatas?.VEHICLE_CHASSIS_INFORMATION
        if(chassData && chassData.data.gear){
          const gear = chassData.data.gear
          return gear.split('_')[1]
        }
        return 'N';
      },
      
      // 获取灯光信息
      getLightInfo(){
        const lightDatas = this.vehicleDatas?.VEHICLE_LIGHT_INFORMATION
        return lightDatas
      },
      
      // 获取作业信息
      getActtionInformation(){
        const actionType = this.vehicleDatas?.VEHICLE_ACTION_INFORMATION
        return actionType
      },
      
      // 断开连接
      async disconnectVehicle() {
        try {
          await this.$disconnectVehicle(this.currentVehicleId)
          this.isConnected = false
          this.connectionState = 'disconnected'
          this.$message.info('连接已断开')
          
          this.cleanupListeners()
          
        } catch (error) {
          console.error('断开连接失败:', error)
          this.$message.error('断开连接失败')
        }
      },
      
      // 清理监听器
      cleanupListeners() {
        this.listenerCount = 0
      },
      
      // 处理连接错误
      handleConnectionError(error) {
        this.isConnecting = false
        this.connectionState = 'disconnected'
        this.$message.error(`连接失败: ${error.message}`)
      },
      
      // 设置全局错误处理
      setupErrorHandling() {
        window.addEventListener('unhandledrejection', (event) => {
          console.error('未处理的 Promise 拒绝:', event.reason)
        })
      },
      
      goInstruct(){
        this.$router.push({ path: '/jobSchduling/instructionsManage/commandDelivery', query: {  } });
      },
      
      // 清理资源
      cleanup() {
        this.cleanupListeners()
        
        if (this.isConnected) {
          this.disconnectVehicle()
        }
      },
      
      // 清空消息
      clearMessages() {
        this.messages = []
        this.$message.info('消息已清空')
      },
      
      // 加载所有点位
      async loadAllPoints() {
        try {
          const threePoints = await MapParser.parseAllPoints('/3dMoudel/base_map.txt');
          
          this.routeGroup = new THREE.Group();
          this.scene.add(this.routeGroup);
  
          const pointModel = this.createPointsModel(
            threePoints, 
            0xffffff,
            0.01
          );
          this.routeGroup.add(pointModel);
  
          console.log('✅ 渲染所有point完成，共', threePoints.length, '个点位');
  
        } catch (error) {
          console.error('渲染point失败：', error);
        }
      },
      
      /**
       * 创建点模型
       */
      createPointsModel(points, color = 0xffff00, size = 0.1) {
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.PointsMaterial({
          color: color,
          size: size,
          sizeAttenuation: true,
          transparent: true,
          opacity: 1
        });
        return new THREE.Points(geometry, material);
      },
    }
  };
  </script>
  
  <style scoped>
  .vehicle-monitor-container {
    width: 880px;
    height: 538px; 
    border-radius: 30px;
    background: linear-gradient(135deg, #052F29 0%, #022824 100%);
    color: #e6fff9;
    font-family: 'Helvetica Neue', Arial, sans-serif;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-width: 320px;
    
  }
  
  .main-content {
    flex: 1;
    display: flex;
    overflow: hidden;
    flex-direction: row;
    min-height: 0;
  }
  
  @media (max-width: 1024px) {
    .main-content {
      flex-direction: column;
    }
  }
  
  .scene-container {
    flex: 1;
    position: relative;
    border-right: 1px solid rgba(255, 255, 255, 0.1);
    min-height: 400px;
  }
  
  @media (max-width: 1024px) {
    .scene-container {
      border-right: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      height: 50vh;
      min-height: 300px;
    }
  }
  
  .three-canvas {
    width: 100%;
    height: 100%;
    display: block;
  }
  .xuznze{
    position: absolute;
    top: 15px;
    left: 15px;
    display: flex;
    z-index: 10;
  }
  .xuanze  .el-input--medium .el-input__inner{
   background: rgba(0, 0, 0, 0.5);
   color: #fff;
   border: none;
  }
  .xuanze .el-select-dropdown__list{
    background: rgba(0, 0, 0, 0.5);
  }
  .el-select-dropdown__item{
    background: transparent;
    color: #dffaf3;
    padding: 6px 12px;
  }
  .scene-controls {
    position: absolute;
    top: 15px;
    right: 15px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    z-index: 10;
  }
  
  .view-controls {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 10px;
    background: rgba(0, 0, 0, 0.5);
    padding: 8px;
    border-radius: 8px;
  }
  
  @media (max-width: 768px) {
    .scene-controls {
      top: 10px;
      right: 10px;
      gap: 8px;
    }
    
    .view-controls {
      flex-direction: row;
      margin-bottom: 0;
    }
  }
  
  .control-btn {
    width: 30px;
    height: 30px;
    border: none;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.5);
    color: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s;
    font-size: 16px;
  }
  
  @media (max-width: 480px) {
    .control-btn {
      width: 36px;
      height: 36px;
      font-size: 14px;
    }
  }
  
  .control-btn:hover {
    background: rgba(34, 240, 217, 0.12);
    transform: scale(1.05);
  }
  
  .control-btn.active {
    background: #22F0D9;
    color: #042822;
    transform: scale(1.05);
  }
  
  .view-indicator {
    position: absolute;
    bottom: 15px;
    left: 15px;
    background: rgba(0, 0, 0, 0.7);
    padding: 8px 12px;
    border-radius: 4px;
    font-size: 14px;
    color: #22F0D9;
    z-index: 10;
  }
  
  .info-panel {
    width: 400px;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, rgba(3,20,19,0.35), rgba(3,20,19,0.15));
    min-width: 300px;
  }
  
  @media (max-width: 1024px) {
    .info-panel {
      width: 100%;
      height: 50vh;
    }
  }
  
  @media (max-width: 768px) {
    .info-panel {
      min-width: unset;
    }
  }
  
  .upper-panel, .lower-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    min-height: 0;
  }
  
  .lower-panel {
    border-bottom: none;
  }
  
  .tabs-header {
    display: flex;
    background: rgba(0, 0, 0, 0.3);
    min-height: 44px;
  }
  
  .tab-item {
    flex: 1;
    padding: 12px 15px;
    text-align: center;
    cursor: pointer;
    transition: all 0.3s;
    border-bottom: 2px solid transparent;
    font-size: 14px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  @media (max-width: 480px) {
    .tab-item {
      padding: 10px 8px;
      font-size: 12px;
      min-height: 40px;
    }
  }
  
  .tab-item:hover {
    background: rgba(34,240,217,0.06);
  }
  
  .tab-item.active {
    border-bottom-color: #22F0D9;
    color: #22F0D9;
  }
  .isOnline{
    display: inline-block;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #bbb;
    border: none;
  }
  .isOnline.active{
    background: #13ce66;
  }
  
  .tab-content {
    flex: 1;
    padding: 15px;
    overflow-y: auto;
    min-height: 0;
  }
  
  @media (max-width: 480px) {
    .tab-content {
      padding: 10px;
    }
  }
  
  .info-content, .gauge-content, .monitor-content {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  
  .info-section {
    margin-bottom: 20px;
  }
  
  @media (max-width: 480px) {
    .info-section {
      margin-bottom: 15px;
    }
  }
  
  .info-section h3 {
    margin: 0 0 15px 0;
    padding-bottom: 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    color: #22F0D9;
    font-size: 16px;
    font-weight: 500;
  }
  
  @media (max-width: 480px) {
    .info-section h3 {
      font-size: 14px;
      margin-bottom: 10px;
    }
  }
  
  .info-grid, .vehicle-status-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  
  @media (max-width: 768px) {
    .info-grid, .vehicle-status-grid {
      grid-template-columns: 1fr;
      gap: 8px;
    }
  }
  
  .info-item, .status-item {
    display: flex;
    justify-content: space-between;
    /* padding: 8px 0; */
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    font-size: 13px;
    align-items: center;
    min-height: 32px;
  }
  
  @media (max-width: 480px) {
    .info-item, .status-item {
      font-size: 12px;
      padding: 6px 0;
      min-height: 28px;
    }
  }
  
  .info-item label, .status-item label {
    color: #aaa;
    flex-shrink: 0;
    margin-right: 8px;
  }
  
  .info-item span, .status-item span {
    font-weight: 500;
    text-align: right;
    word-break: break-word;
  }
  
  .speed-value {
    color: #13ce66;
    font-weight: bold;
  }
  
  .battery-indicator {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    justify-content: flex-end;
  }
  
  .battery-level {
    height: 8px;
    background: linear-gradient(90deg, #22F0D9, #13ce66);
    border-radius: 4px;
    transition: width 0.5s;
    min-width: 40px;
    flex-shrink: 0;
  }
  
  .sensor-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  
  @media (max-width: 480px) {
    .sensor-grid {
      grid-template-columns: 1fr;
    }
  }
  
  .sensor-item {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    font-size: 13px;
  }
  
  .sensor-name {
    color: #aaa;
  }
  
  .sensor-status {
    font-weight: 500;
  }
  
  .sensor-status.normal {
    color: #4caf50;
  }
  
  .sensor-status.warning {
    color: #ff9800;
  }
  
  .gauges-container {
    display: flex;
    justify-content: space-around;
    /* margin-bottom: 20px; */
    flex-wrap: wrap;
    gap: 15px;
  }
  
  .gauge {
    text-align: center;
    flex: 1;
    min-width: 100px;
    max-width: 200px;
  }
  
  .gauge h4 {
    margin: 0 0 10px 0;
    color: #22F0D9;
    font-size: 14px;
  }
  
  @media (max-width: 480px) {
    .gauge h4 {
      font-size: 13px;
    }
  }
  
  .gauge-circle {
    width: 70px;
    height: 70px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.3);
    border: 3px solid #22F0D9;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    margin: 0 auto;
  }
  
  @media (max-width: 480px) {
    .gauge-circle {
      width: 80px;
      height: 80px;
    }
  }
  
  .gauge-value {
    font-size: 18px;
    font-weight: bold;
    color: #22F0D9;
  }
  
  @media (max-width: 480px) {
    .gauge-value {
      font-size: 20px;
    }
  }
  
  .gauge-unit {
    font-size: 12px;
    color: #aaa;
    margin-top: 5px;
  }
  
  /* .gear-indicator {
    margin-top: 20px;
  } */
  
  .gear-indicator h4 {
    margin: 0 0 10px 0;
    color: #4cc9f0;
    font-size: 14px;
  }
  
  .gear-buttons {
    display: flex;
    justify-content: space-around;
    flex-wrap: wrap;
    gap: 5px;
  }
  
  .gear-btn {
    width: 30px;
    height: 30px;
    border: 2px solid #22F0D9;
    background: transparent;
    color: #22F0D9;
    border-radius: 50%;
    font-size: 16px;
    font-weight: bold;
    cursor: default;
    flex-shrink: 0;
  }
  
  @media (max-width: 480px) {
    .gear-btn {
      width: 36px;
      height: 36px;
      font-size: 14px;
    }
  }
  
  .gear-btn.active {
    background: #22F0D9;
    color: #012823;
  }
  
  .light-status {
    margin-top: 10px;
  }
  
  .light-status h4 {
    margin: 0 0 10px 0;
    color: #4cc9f0;
    font-size: 14px;
  }
  
  .light-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 10px;
  }
  
  @media (max-width: 480px) {
    .light-grid {
      grid-template-columns: 1fr;
    }
  }
  
  .light-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px;
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.2);
    transition: all 0.3s;
    font-size: 13px;
  }
  
  .light-item.active {
    background: rgba(34,240,217,0.12);
    border-left: 3px solid #22F0D9;
  }
  
  .light-icon {
    font-size: 18px;
    flex-shrink: 0;
  }
  
  .light-text {
    font-size: 13px;
  }
  
  .monitor-content {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  
  .alert-panel {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.1);
    border-radius: 4px;
    overflow: hidden;
  }
  
  .alert-panel video {
    width: 100%;
    height: 100%;
    max-height: 300px;
    object-fit: contain;
    background: #000;
  }
  
  .tab-content::-webkit-scrollbar {
    width: 6px;
  }
  
  .tab-content::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
  }
  
  .tab-content::-webkit-scrollbar-thumb {
    background: rgba(34,240,217,0.5);
    border-radius: 3px;
  }
  
  .tab-content::-webkit-scrollbar-thumb:hover {
    background: rgba(34,240,217,0.8);
  }
  
  @media (max-width: 768px) {
    .vehicle-monitor-container {
      font-size: 14px;
    }
  }
  
  @media (max-width: 480px) {
    .vehicle-monitor-container {
      font-size: 13px;
    }
  }
  
  @media (hover: none) and (pointer: coarse) {
    .control-btn, .tab-item, .gear-btn {
      min-height: 44px;
    }
    
    .control-btn:hover, .tab-item:hover, .gear-btn:hover {
      transform: none;
    }
  }
  
  @media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
    .control-btn, .gear-btn {
      border-width: 1.5px;
    }
  }
  
  @media print {
    .scene-controls, .control-btn {
      display: none;
    }
    
    .vehicle-monitor-container {
      background: white;
      color: black;
    }
  }
  
  /* 完整样式 - 可直接复制到 Vue 单文件组件的 style 标签中 */
  .three-demo-wrapper {
    position: relative;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
  }
  
  /* Three.js 容器 */
  .three-container {
    width: 100%;
    height: 100%;
  }
  
  /* 加载状态提示 */
  .loading-tip {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    color: #333;
    font-size: 16px;
    z-index: 10;
    background: rgba(255, 255, 255, 0.8);
    padding: 24px 32px;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  }
  
  /* 加载动画 */
  .loading-spinner {
    width: 40px;
    height: 40px;
    border: 4px solid rgba(255,255,255,0.06);
    border-top: 4px solid #22F0D9;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }
  
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  
  /* 交互提示 */
  .interaction-tip {
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.7);
    color: #fff;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 14px;
    z-index: 10;
    pointer-events: none; /* 不影响Three.js交互 */
  }
  
  /* 响应式适配 */
  @media (max-width: 768px) {
    .loading-tip {
      padding: 16px 24px;
      font-size: 14px;
    }
    
    .loading-spinner {
      width: 32px;
      height: 32px;
    }
    
    .interaction-tip {
      font-size: 12px;
      padding: 6px 12px;
      bottom: 15px;
    }
  }
  
  /* 防止容器闪烁 */
  .three-container canvas {
    display: block;
  }
  
  
  /* 仪表盘容器 - 紧凑布局 */
  .echarts-gauges-container {
    display: flex;
    justify-content: space-around; /* 均匀分布 */
    padding: 10px 0;
    height: 180px; /* 匹配图表尺寸 */
  }
  
  /* 单个仪表盘项 - 精准控制尺寸 */
  .echarts-gauge-item {
    width: 140px; /* 固定宽度，避免挤压 */
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  
  /* 仪表盘标题 - 固定高度 */
  .echarts-gauge-item h4 {
    color: #4cc9f0;
    font-size: 14px;
    margin: 0 0 5px 0; /* 减少底部间距 */
    height: 20px; /* 固定高度，避免布局跳动 */
  }
  
  /* 仪表盘图表容器 - 适配数字显示 */
  .echarts-gauge-chart {
    width: 120px; 
    height: 120px; /* 增大容器，确保数字完整显示 */
  }
  
  </style>