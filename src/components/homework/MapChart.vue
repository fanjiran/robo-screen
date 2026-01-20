<template>
  <div class="wrap">
     <div class="project-map" ref="mapContainer"></div>

    <!-- 表单面板：页面右上角浮层，用于筛选/定位 -->
    <form class="map-form" @submit.prevent="onSearch">
      <div class="form-row">
        <label class="form-label">项目</label>
        <select
          class="form-input"
          v-model="selectedProject"
          @change="onProjectChange"
          :disabled="loading"
        >
          <option value="">全部</option>
          <option
            v-for="project in projects"
            :key="project.id"
            :value="project.id"
          >
            {{ project.name }}
          </option>
        </select>
      </div>
      <div class="form-row">
        <label class="form-label">线路</label>
        <select
          class="form-input"
          v-model="selectedLine"
          @change="onLineChange"
          :disabled="loading || !selectedProject"
        >
          <option value="">全部</option>
          <option
            v-for="line in lines"
            :key="line.lineId"
            :value="line.lineId"
          >
            {{ line.lineName }}
          </option>
        </select>
      </div>
      <div class="form-row">
        <label class="form-label">车辆</label>
        <select
          class="form-input"
          v-model="selectedVehicle"
          @change="_taskPercentage"
          :disabled="loading || !selectedLine"
        >
          <option value="">全部</option>
          <option
            v-for="vehicle in vehicles"
            :key="vehicle.vehicleId"
            :value="vehicle"
          >
            {{ vehicle.vehicleNumber }}
          </option>
        </select>
      </div>
      <!-- <div class="form-actions">
        <button type="button" class="btn btn-ghost" @click="onReset" :disabled="loading">
          重置
        </button>
        <button type="submit" class="btn btn-primary" :disabled="loading">
          搜索
        </button>
      </div> -->
    </form>
  </div>

</template>

<script>
// 仅保留设计图指定的3种图标（删除蓝色图标）
import redIcon from '@/assets/project/hong.png';
import greenIcon from '@/assets/project/lv.png';
import defaultIcon from '@/assets/project/marker.png';
import { projectList, lineInfoList, vehicleList,lineInfoDetail,taskPercentage } from '@/api/work/plan';
import CoordTransform from '@/utils/coordTransform'
import baiduMapConvert from '@/utils/baiduMapConvert';
const BAIDU_MAP_AK = '2xn0lRsm9D9UUl6AzO6l7xoszeLdvql1';

export default {
  name: 'ProjectMap',
  props: {
    // 打点数据：[{ coord: [经度, 纬度], status: 状态, label: 标记文本（支持百分比） }]
    points: {
      type: Array,
      default: () => []
    },
    // 地图中心点（BD09经纬度）
    center: {
      type: Array,
      default: () => [120.671344, 31.108121]
    },
    // 地图缩放级别
    zoom: {
      type: Number,
      default: 19
    }
  },
  data() {
    return {
      map: null,
      markers: [],
      // 下拉选择框数据
      projects: [], // 项目列表
      lines: [], // 线路列表
      vehicles: [], // 车辆列表
      selectedProject: '', // 选中的项目
      selectedLine: '', // 选中的线路
      selectedVehicle: '', // 选中的车辆
      jsWorkInstructionsId:'',
      vehicleId:null,
      loading: false,
      mapRoute:[], // 路线坐标点
      routePolyline: null, // 路线折线对象（保留兼容）
      routePathPoints: [], // 存储转换后的百度坐标点数组（BMapGL.Point）
      traveledPolyline: null, // 已行驶折线
      remainingPolyline: null, // 未行驶折线
      routePointMarkers: [], // 路线点位 markers
      tbLinePointList:[],//点位信息
      // { value: '1', label: '起点' },
      //   { value: '4', label: '终点' },
      //   { value: '3', label: '途径点' },
      //   { value: '2', label: '必经点' },
    };
  },
  mounted() {
    this.initBaiduMap();
    this.loadProjects(); // 加载项目数据
    
    // 订阅来自 WorkContent 的 websocket 定位消息
    if (this.$eventBus && typeof this.$eventBus.$on === 'function') {
      this._vehiclePositionHandler = (data) => {
        try {
          // 仅在选中车辆匹配时更新
          const vid = this.selectedVehicle && this.selectedVehicle.vehicleId;
          const incomingId = data?.vehicleId || data?.vehicleID || data?.vehicleid || data?.deviceId;
          if (vid && incomingId && String(vid) === String(incomingId)) {
            this.updateVehiclePosition(vid, data);
          }
        } catch (e) {
          console.warn('vehicle-position handler error', e);
        }
      };
      this.$eventBus.$on('vehicle-position', this._vehiclePositionHandler);
    }
  },
  beforeUnmount() {
    try {
      this.map?.destroy();
      this.map = null;
    } catch (e) {
      console.warn('地图销毁失败：', e);
    }
    this.clearMarkers();
    this.clearRoute(); // 清空路线
    window.removeEventListener('resize', this.onResize);
    // 取消订阅 vehicle-position
    if (this._vehiclePositionHandler && this.$eventBus && typeof this.$eventBus.$off === 'function') {
      this.$eventBus.$off('vehicle-position', this._vehiclePositionHandler);
      this._vehiclePositionHandler = null;
    }
  },
  watch: {
    mapRoute: {
      handler: 'drawRoute',
      deep: true,
      immediate: false
    },
    selectedVehicle: {
      handler() {
        // 当选中车辆变化时，在起点显示一个默认车辆点（如果有路线或点位）
        try {
          // 清除旧 vehicle marker
          if (this.vehicleMarker) {
            try {
              this.map.removeOverlay(this.vehicleMarker);
            } catch (err) {
              console.warn('removeOverlay vehicleMarker failed', err);
            }
            this.vehicleMarker = null;
          }

          let startLng = null;
          let startLat = null;

          // 优先使用线路点中的 type==1 起点
          if (Array.isArray(this.tbLinePointList) && this.tbLinePointList.length) {
            const sp = this.tbLinePointList.find(p => Number(p.type) === 1) || this.tbLinePointList[0];
            if (sp) {
              startLng = parseFloat(sp.longitude);
              startLat = parseFloat(sp.latitude);
            }
          }

          // 其次使用 mapRoute 的第一个点
          if ((startLng === null || startLat === null) && Array.isArray(this.mapRoute) && this.mapRoute.length) {
            const p = this.mapRoute[0];
            if (p && (p.lng !== undefined || p.longitude !== undefined)) {
              startLng = parseFloat(p.lng ?? p.longitude ?? p.lon);
              startLat = parseFloat(p.lat ?? p.latitude);
            } else if (Array.isArray(p) && p.length >= 2) {
              startLng = parseFloat(p[0]);
              startLat = parseFloat(p[1]);
            }
          }

          if (startLng !== null && !Number.isNaN(startLng) && startLat !== null && !Number.isNaN(startLat)) {
            // 显示默认车辆点（不启动轮询，这里仅设初始位置，后续由 websocket 更新）
            this.updateVehicleMarker({ lng: startLng, lat: startLat });
          }
        } catch (e) {
          console.warn('selectedVehicle watcher error', e);
        }
      },
      immediate: false,
      deep: false
    }
  },
  methods: {
    /** 加载百度地图脚本（修复异步加载逻辑） */
    loadBaiduMapScript() {
      return new Promise((resolve, reject) => {
        if (window.BMapGL) {
          resolve();
          return;
        }
        window.initBaiduMap = () => {
          resolve();
          delete window.initBaiduMap;
        };
        const script = document.createElement('script');
        // 百度WebGL版API + 回调 + 你的AK
        script.src = `https://api.map.baidu.com/api?v=3.0&type=webgl&ak=${BAIDU_MAP_AK}&callback=initBaiduMap`;
        script.onerror = () => reject(new Error('百度地图加载失败，请检查AK是否正确'));
        document.head.appendChild(script);
      });
    },

    /** 初始化百度地图（核心：设计图风格配置） */
    async initBaiduMap() {
      try {
        await this.loadBaiduMapScript();
        const BMapGL = window.BMapGL;

        // 创建地图实例
        this.map = new BMapGL.Map(this.$refs.mapContainer, {
          enableMapClick: true,
          mapType: BMapGL.NORMAL_MAP
        });

        // 设置中心点和缩放
        const centerPoint = new BMapGL.Point(this.center[0], this.center[1]);
        this.map.centerAndZoom(centerPoint, this.zoom);

        // 启用交互
        this.map.enableScrollWheelZoom(true);
        this.map.enableDragging(true);
        this.map.enableKeyboard(true);

        // ========== 核心：匹配截图的青绿色系深色科技风 ==========
        this.map.setMapStyleV2({
          styleJson: [
            {
              "featureType": "land", // 陆地底色（深青绿色）
              "elementType": "all",
              "stylers": { "color": "#0C4358", "lightness": -100 }
            },
            {
              "featureType": "water", // 水域（深黑青色）
              "elementType": "all",
              "stylers": { "color": "#031F1B", "lightness": -90 }
            },
            {
              "featureType": "highway", // 高速路（浅青蓝）
              "elementType": "all",
              "stylers": { "color": "#2186B9", "lightness": 10 }
            },
            {
              "featureType": "arterial", // 主干道（深青绿）
              "elementType": "all",
              "stylers": { "color": "#2186B9", "lightness": -20 }
            },
            {
              "featureType": "local", // 小路（浅青绿）
              "elementType": "all",
              "stylers": { "color": "#2186B9", "lightness": -10 }
            },
            {
              "featureType": "road", // 道路文字（亮青色）
              "elementType": "label",
              "stylers": { "visibility": "on", "color": "#00F0D0" }
            },
            {
              "featureType": "building", // 建筑（深黑绿）
              "elementType": "all",
              "stylers": { "color": "#042822" }
            },
            {
              "featureType": "poi", // 隐藏无关POI
              "elementType": "all",
              "stylers": { "visibility": "off" }
            },
            {
              "featureType": "boundary", // 行政边界（浅青绿）
              "elementType": "all",
              "stylers": { "color": "#2186B9", "lightness": -30 }
            },
            {
              "featureType": "label", // 全局文字（除道路外隐藏）
              "elementType": "all",
              "stylers": { "visibility": "off" }
            }
          ]
        });

        window.addEventListener('resize', this.onResize);
        this.renderMarkers();
        this.drawRoute(); // 绘制路线
      } catch (err) {
        console.error('地图初始化失败：', err);
      }
    },

    /** 窗口缩放适配 */
    onResize() {
      this.map?.resize();
    },

    /** 清空标记 */
    clearMarkers() {
      this.markers.forEach(marker => {
        try {
          this.map.removeOverlay(marker);
        } catch (e) { /* 忽略移除失败 */ }
      });
      this.markers = [];
      this.clearRoute(); // 同时清空路线
    },

    /** 清空路线 */
    clearRoute() {
      // 移除主折线（兼容旧逻辑）
      if (this.routePolyline) {
        try {
          this.map.removeOverlay(this.routePolyline);
        } catch (err) {
          console.warn('removeOverlay routePolyline failed', err);
        }
        this.routePolyline = null;
      }
      // 移除已行驶/未行驶折线
      if (this.traveledPolyline) {
        try {
          this.map.removeOverlay(this.traveledPolyline);
        } catch (err) {
          console.warn('removeOverlay traveledPolyline failed', err);
        }
        this.traveledPolyline = null;
      }
      if (this.remainingPolyline) {
        try {
          this.map.removeOverlay(this.remainingPolyline);
        } catch (err) {
          console.warn('removeOverlay remainingPolyline failed', err);
        }
        this.remainingPolyline = null;
      }
      // 移除线路点位 markers
      if (this.routePointMarkers && this.routePointMarkers.length) {
        this.routePointMarkers.forEach(m => {
          try {
            this.map.removeOverlay(m);
          } catch (err) {
            console.warn('removeOverlay routePointMarker failed', err);
          }
        });
        this.routePointMarkers = [];
      }
      this.routePathPoints = [];
    },

    /** 绘制路线 */
    drawRoute() {
      console.log(this.mapRoute,'this.mapRoute ' )
      if (!this.map || !this.mapRoute || this.mapRoute.length === 0) return;

      this.clearRoute(); // 先清空现有路线

      const BMapGL = window.BMapGL;

      try {
        // 将 mapRoute 转换为百度地图坐标点数组（兼容字符串、双重字符串、对象包裹等）
        let routePoints = this.mapRoute;

        if (typeof routePoints === 'string') {
          // 尝试解析 JSON；部分接口可能对字符串进行了双重 stringify
          try {
            routePoints = JSON.parse(routePoints);
          } catch (e1) {
            // 如果解析失败，尝试去掉首尾多余引号再解析
            const trimmed = routePoints.trim();
            const maybe = (trimmed.startsWith('"') && trimmed.endsWith('"')) ? trimmed.slice(1, -1) : trimmed;
            try {
              routePoints = JSON.parse(maybe);
            } catch (e2) {
              console.error('解析路线数据失败（尝试两次）：', e2, '原始数据：', routePoints);
              return;
            }
          }
        }

        // 如果解析后得到的是对象包裹，尝试寻找常见字段
        if (routePoints && !Array.isArray(routePoints) && typeof routePoints === 'object') {
          if (Array.isArray(routePoints.mapRoute)) routePoints = routePoints.mapRoute;
          else if (Array.isArray(routePoints.route)) routePoints = routePoints.route;
          else if (Array.isArray(routePoints.data)) routePoints = routePoints.data;
        }

        if (!Array.isArray(routePoints) || routePoints.length === 0) {
          console.warn('路线数据为空或格式不正确：', routePoints);
          return;
        }

        // 转换为百度地图 Point 对象
        const pathPoints = routePoints.map(point => {
          if (!point) return null;
          if (point.lng !== undefined && point.lat !== undefined) {
            return new BMapGL.Point(point.lng, point.lat);
          } else if (point.lon !== undefined && point.lat !== undefined) {
            return new BMapGL.Point(point.lon, point.lat);
          } else if (point.coord && Array.isArray(point.coord)) {
            return new BMapGL.Point(point.coord[0], point.coord[1]);
          } else if (Array.isArray(point) && point.length >= 2) {
            return new BMapGL.Point(point[0], point[1]);
          }
          return null;
        }).filter(point => point !== null);

        if (pathPoints.length < 2) {
          console.warn('路线点数不足，无法绘制路线');
          return;
        }

        // 清理旧路线与点位
        this.clearRoute();
        // 存储转换后的百度点，供进度计算使用
        this.routePathPoints = pathPoints;

        // 未行驶折线（初始为整条路线）
        this.remainingPolyline = new BMapGL.Polyline(pathPoints, {
          strokeColor: '#22F0D9',
          strokeWeight: 4,
          strokeOpacity: 0.6,
          strokeStyle: 'solid',
          enableEditing: false,
          enableClicking: false
        });
        this.map.addOverlay(this.remainingPolyline);

        // 已行驶折线（初始包含起点，避免传入空数组导致内部错误）
        this.traveledPolyline = new BMapGL.Polyline([pathPoints[0]], {
          strokeColor: '#FFA500',
          strokeWeight: 4,
          strokeOpacity: 0.95,
          strokeStyle: 'solid',
          enableEditing: false,
          enableClicking: false
        });
        try {
          this.map.addOverlay(this.traveledPolyline);
        } catch (err) {
          console.error('addOverlay traveledPolyline failed', err);
        }

        // 绘制线路点位（起点/必经/途径/终点）
        this.renderLinePoints();

        // 调整地图视野以显示完整路线
        this.adjustMapViewToRoute(pathPoints);

        console.log('路线绘制完成，共', pathPoints.length, '个点');

      } catch (error) {
        console.error('绘制路线失败：', error);
      }
    },

    /** 调整地图视野以显示完整路线 */
    adjustMapViewToRoute(pathPoints) {
      if (!this.map || pathPoints.length === 0) return;

      try {
        const BMapGL = window.BMapGL;

        if (pathPoints.length === 1) {
          // 只有一个点，设置中心点
          this.map.centerAndZoom(pathPoints[0], 15);
        } else {
          // 多个点，计算边界并调整视野
          const bounds = new BMapGL.Bounds(pathPoints[0], pathPoints[0]);

          pathPoints.forEach(point => {
            bounds.extend(point);
          });

          // 设置地图视野包含整个路线，添加一些边距
          this.map.setViewport(pathPoints);
        }
      } catch (error) {
        console.error('调整地图视野失败：', error);
      }
    },

    /** 在路线点位上打点（起点/必经/途径/终点） */
    renderLinePoints() {
      if (!this.map || !this.tbLinePointList || !Array.isArray(this.tbLinePointList)) return;
      // 先清空已有点位
      if (this.routePointMarkers && this.routePointMarkers.length) {
        this.routePointMarkers.forEach(m => {
          try {
            this.map.removeOverlay(m);
          } catch (err) {
            console.warn('removeOverlay routePointMarker failed', err);
          }
        });
        this.routePointMarkers = [];
      }

      const BMapGL = window.BMapGL;
      this.tbLinePointList.forEach(pt => {
        const lng = parseFloat(pt.longitude);
        const lat = parseFloat(pt.latitude);
        if (Number.isNaN(lng) || Number.isNaN(lat)) return;
        const p = new BMapGL.Point(lng, lat);

        // 小圆点样式依据 type 区分
        let color = '#9fffe9';
        if (pt.type === 1) color = '#00FF7A'; // 起点
        if (pt.type === 2) color = '#FFD200'; // 必经点
        if (pt.type === 3) color = '#9fffe9'; // 途径点
        if (pt.type === 4) color = '#FF3A5A'; // 终点

        const html = `<div style="
          width:14px;height:14px;border-radius:50%;
          background:${color};box-shadow:0 0 6px ${color};
          border:2px solid rgba(0,0,0,0.2);
        "></div>`;

        const label = new BMapGL.Label(html, { position: p, offset: new BMapGL.Size(-7, -7) });
        label.setStyle({ border: 'none', background: 'transparent' });
        this.map.addOverlay(label);
        this.routePointMarkers.push(label);
      });
    },

    /** 返回点数组中距离指定点最近的下标（使用经纬度平方距离估算） */
    getClosestIndex(pathPoints, vehiclePoint) {
      if (!Array.isArray(pathPoints) || pathPoints.length === 0) return -1;
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < pathPoints.length; i++) {
        const p = pathPoints[i];
        const dx = (p.lng || p.lng === 0 ? p.lng : p.lng) - vehiclePoint.lng;
        const dy = (p.lat || p.lat === 0 ? p.lat : p.lat) - vehiclePoint.lat;
        const d = dx * dx + dy * dy;
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      }
      return bestIdx;
    },

    /** 根据车辆位置更新已行驶/未行驶折线 */
    updateProgress(vehicle) {
      try {
        if (!this.routePathPoints || this.routePathPoints.length === 0) return;
        const BMapGL = window.BMapGL;
        // vehicle: { lng, lat }
        const vPoint = new BMapGL.Point(vehicle.lng, vehicle.lat);

        // 找到最近的路径点索引（基于经纬度平方距离）
        let bestIdx = -1;
        let bestDist = Infinity;
        for (let i = 0; i < this.routePathPoints.length; i++) {
          const rp = this.routePathPoints[i];
          const dx = rp.lng - vehicle.lng;
          const dy = rp.lat - vehicle.lat;
          const d = dx * dx + dy * dy;
          if (d < bestDist) { bestDist = d; bestIdx = i; }
        }
        if (bestIdx < 0) return;

        // 构建已行驶与未行驶路径
        const traveled = this.routePathPoints.slice(0, bestIdx + 1).concat([vPoint]);
        const remaining = this.routePathPoints.slice(bestIdx + 1);

        if (this.traveledPolyline) this.traveledPolyline.setPath(traveled);
        if (this.remainingPolyline) this.remainingPolyline.setPath(remaining);
      } catch (e) {
        console.error('更新进度失败：', e);
      }
    },

    /** 在地图上更新/创建车辆marker（使用自定义 icon，根据状态显示不同图标） */
    updateVehicleMarker(arg) {
      if (!this.map) return;
      const BMapGL = window.BMapGL;

      // 解析输入：可以是 {lng,lat,status} 或 vehicleId
      let vehicle = null;
      if (arg && typeof arg === 'object' && arg.lng !== undefined && arg.lat !== undefined) {
        vehicle = arg;
      } else if (arg) {
        // 尝试从 vehicles 列表中查找信息（可能包含状态等）
        vehicle = this.vehicles.find(v => String(v.vehicleId) === String(arg)) || null;
        // 如果车辆对象没有经纬度，则无法定位，直接返回
        if (vehicle && (vehicle.lng === undefined && vehicle.longitude === undefined && !vehicle.coord)) {
          // 没有位置信息可用，忽略
          return;
        }
      } else {
        return;
      }

      // 获取经纬度
      let lng = parseFloat(vehicle.lng ?? vehicle.longitude ?? (Array.isArray(vehicle.coord) ? vehicle.coord[0] : undefined));
      let lat = parseFloat(vehicle.lat ?? vehicle.latitude ?? (Array.isArray(vehicle.coord) ? vehicle.coord[1] : undefined));
      if (Number.isNaN(lng) || Number.isNaN(lat)) return;

      const p = new BMapGL.Point(lng, lat);

      // 选择图标路径（使用 status 字段或 selectedVehicle 的状态）
      const status = (vehicle.status) || (this.selectedVehicle && this.selectedVehicle.status) || '';
      const iconPath = this.getIconByStatus(status);

      // 创建 Icon（与 renderMarkers 使用的相同规格）
      const markerIcon = new BMapGL.Icon(iconPath,
        new BMapGL.Size(44, 64), {
          anchor: new BMapGL.Size(22, 32),
          imageSize: new BMapGL.Size(44, 64)
        }
      );

      try {
        if (!this.vehicleMarker) {
          const marker = new BMapGL.Marker(p, { icon: markerIcon, enableClicking: true });
          marker.addEventListener('click', () => {
            this.$emit('vehicle-marker-click', { vehicle: this.selectedVehicle || vehicle });
          });
          this.map.addOverlay(marker);
          this.vehicleMarker = marker;
        } else {
          // 更新图标（若支持）和位置
          if (typeof this.vehicleMarker.setIcon === 'function') {
            this.vehicleMarker.setIcon(markerIcon);
          }
          if (typeof this.vehicleMarker.setPosition === 'function') {
            this.vehicleMarker.setPosition(p);
          } else {
            // 回退：重建 marker
            try { this.map.removeOverlay(this.vehicleMarker); } catch (err) { console.warn('removeOverlay vehicleMarker failed', err); }
            const marker = new BMapGL.Marker(p, { icon: markerIcon, enableClicking: true });
            this.map.addOverlay(marker);
            this.vehicleMarker = marker;
          }
        }
      } catch (err) {
        console.error('updateVehicleMarker failed', err);
      }
    },
    /** 根据状态匹配设计图指定的图标（仅绿/红/默认） */
    getIconByStatus(status) {
      if (!status) return defaultIcon;
      const s = String(status).toLowerCase();
      // 匹配状态关键词：green/正常/online → 绿色；red/异常/offline → 红色
      if (['online', 'green', '正常'].includes(s)) return greenIcon;
      if (['offline', 'red', '异常'].includes(s)) return redIcon;
      return defaultIcon; // 其他状态用默认图标
    },

    /** 渲染自定义标记：仅在有选中车辆时在地图上放置该车辆初始点（其余由 websocket 更新） */
    renderMarkers() {
      if (!this.map) return;
      // 清空以前的 markers（不包含 vehicleMarker，它单独管理）
      this.clearMarkers();

      // 如果没有选中车辆，则不在地图上绘制任何业务点（只保留路线）
      if (!this.selectedVehicle) {
        // 仍绘制路线（如果有）
        this.drawRoute();
        return;
      }

      // 计算选中车辆的初始坐标：优先使用线路点位（type==1），其次使用 mapRoute 第一点
      let startLng = null;
      let startLat = null;
      if (Array.isArray(this.tbLinePointList) && this.tbLinePointList.length) {
        const sp = this.tbLinePointList.find(p => Number(p.type) === 1) || this.tbLinePointList[0];
        if (sp) {
          startLng = parseFloat(sp.longitude);
          startLat = parseFloat(sp.latitude);
        }
      }
      if ((startLng === null || startLat === null) && Array.isArray(this.mapRoute) && this.mapRoute.length) {
        const p = this.mapRoute[0];
        if (p && (p.lng !== undefined || p.longitude !== undefined)) {
          startLng = parseFloat(p.lng ?? p.longitude ?? p.lon);
          startLat = parseFloat(p.lat ?? p.latitude);
        } else if (Array.isArray(p) && p.length >= 2) {
          startLng = parseFloat(p[0]);
          startLat = parseFloat(p[1]);
        }
      }

      // 如果找到了初始坐标，则创建车辆 marker（后续由 websocket 更新位置）
      if (startLng !== null && !Number.isNaN(startLng) && startLat !== null && !Number.isNaN(startLat)) {
        this.updateVehicleMarker({ lng: startLng, lat: startLat });
      }

      // 绘制路线（确保路线也显示）
      this.drawRoute();
    },

    /** 加载项目列表 */
    async loadProjects() {
      try {
        this.loading = true;
        const response = await projectList();
        this.projects = response.data || [];
      } catch (error) {
        console.error('加载项目列表失败：', error);
        this.$message?.error('加载项目列表失败');
      } finally {
        this.loading = false;
      }
    },

    /** 当选择项目时加载对应线路 */
    async onProjectChange() {
      if (!this.selectedProject) {
        this.lines = [];
        this.vehicles = [];
        this.selectedLine = '';
        this.selectedVehicle = '';
        return;
      }

      try {
        this.loading = true;
        const response = await lineInfoList(this.selectedProject);
        this.lines = response.data || [];
        // 重置下级选择
        this.vehicles = [];
      
        this.selectedVehicle = '';
      } catch (error) {
        console.error('加载线路列表失败：', error);
        this.$message?.error('加载线路列表失败');
      } finally {
        this.loading = false;
      }
    },

    /** 当选择线路时加载对应车辆 */
    async onLineChange() {
      console.log(this.selectedLine,'获取线路')


      try {
        this.loading = true;
        const response = await vehicleList(this.selectedLine);
        this.vehicles = response.data || [];
        const response2 = await lineInfoDetail(this.selectedLine);
        this.lineInfo = response2.data || [];
        this.tbLinePointList = response2.data.tbLinePointList || [];
        // 解析 mapRoute，兼容字符串/对象/数组三种返回格式
        let rawRoute = response2.data?.mapRoute ?? response2.data?.route ?? response2.data?.mapRouteStr ?? null;
        if (!rawRoute && response2.data && Array.isArray(response2.data)) {
          // 有时接口直接返回数组
          rawRoute = response2.data;
        }
        if (typeof rawRoute === 'string') {
          try {
            rawRoute = JSON.parse(rawRoute);
          } catch (e1) {
            const trimmed = rawRoute.trim();
            const maybe = (trimmed.startsWith('"') && trimmed.endsWith('"')) ? trimmed.slice(1, -1) : trimmed;
            try {
              rawRoute = JSON.parse(maybe);
            } catch (e2) {
              console.warn('线路详情 mapRoute 解析失败，将作为空处理', e2);
              rawRoute = [];
            }
          }
        }
        // 如果 rawRoute 是对象且包含 mapRoute 字段，再取一次
        if (rawRoute && !Array.isArray(rawRoute) && typeof rawRoute === 'object') {
          if (Array.isArray(rawRoute.mapRoute)) rawRoute = rawRoute.mapRoute;
          else if (Array.isArray(rawRoute.route)) rawRoute = rawRoute.route;
          else rawRoute = [];
        }
        this.mapRoute = Array.isArray(rawRoute) ? rawRoute : [];
        // 重置车辆选择
        this.selectedVehicle = '';
      } catch (error) {
        console.error('加载车辆列表失败：', error);
        this.$message?.error('加载车辆列表失败');
      } finally {
        this.loading = false;
      }
    },
    // 选择车辆获取当前车辆id 任务完成度等信息传给父组件
    // taskPercentage
    async _taskPercentage() {
      if (!this.selectedVehicle) {
        this.taskPercentageData = [];
        return;
      }
      try {
        this.loading = true;
        this.vehicleId = this.selectedVehicle.vehicleId
        this.vehicleStatus = 'online'
        this.$eventBus.$emit('data-update', {vehicleId:this.vehicleId});
        const response = await taskPercentage(this.selectedVehicle.vehicleId,this.selectedLine,this.selectedVehicle.jsWorkInstructionsId);
        this.taskPercentageData = response.data || 0
        // EventBus.$emit('data-update', {taskPercentageData:this.taskPercentageData,vehicleId:this.vehicleId});
       
      } catch (error) {
        console.error('加载任务完成度失败：', error);
        this.$message?.error('加载任务完成度失败');
      } finally {
        this.loading = false;
      }
    },




    /**
     * 更新车辆位置
     */
     async updateVehiclePosition(vehicleId, data) {
      const vehicle = {lng:'',lat:''}
      console.log(data)
      if ( data.gpsPose) {
         const result= CoordTransform.wgs84ToBd09(
          data.gpsPose.longitude, 
          data.gpsPose.latitude
        )
        console.log('gpsPose',data.gpsPose)
        console.log('result',result)
        // vehicle.lng = result[0]
        // vehicle.lat =result[1]

        const results = await baiduMapConvert.wgs84ToBd09(data.gpsPose.longitude, data.gpsPose.latitude);
        console.log('results',results)
         vehicle.lng = results.lng
         vehicle.lat = results.lat

         // 更新已行驶/未行驶折线（如果有路线）
         this.updateProgress(vehicle);

         // 批量转换坐标
         //this.bd09Points = CoordTransform.transformPoints([{lng:,lat:''}])

       
        // const point = {lng:data.gpsPose.longitude,lat:data.gpsPose.latitude}
        //  await  this.getAddress(point)
        // vehicle.position = '江苏省苏州市吴江区五方路'
        
        // 更新地图标记
        this.updateVehicleMarker(vehicle)
        
      }
    },
    

    /** 搜索/筛选功能 */
    onSearch() {
      // TODO: 实现搜索筛选逻辑
      console.log('搜索条件：', {
        project: this.selectedProject,
        line: this.selectedLine,
        vehicle: this.selectedVehicle
      });
      // 这里可以发射事件给父组件，或者直接过滤地图标记
      this.$emit('filter-change', {
        projectId: this.selectedProject,
        lineId: this.selectedLine,
        vehicleId: this.selectedVehicle
      });
    },

    /** 重置选择 */
    onReset() {
      this.selectedProject = '';
      this.selectedLine = '';
      this.selectedVehicle = '';
      this.lines = [];
      this.vehicles = [];
      this.$emit('filter-change', null);
    }
  }
};
</script>

<style scoped>
  .wrap{
    width: 100%;
    height: 100%;
    overflow: hidden;
  }
.project-map {
  width: 100%;
  height: 100%;
  min-height: 480px;
  background: #052F29; /* 截图同款深色背景（地图加载前兜底） */
  position: relative;
  opacity: 0.8;
 
}

/* 禁止地图标记图片拖拽/点击穿透 */
:deep(.BMapGL_Marker img) {
  pointer-events: none;
  -webkit-user-drag: none;
}

/* 修复地图容器层级 */
:deep(.BMapGL_canvas_container) {
  z-index: 1;
}

/* 清空标签默认样式 */
:deep(.BMapGL_label) {
  border: none !important;
  background: transparent !important;
}

/* 表单浮层样式：右上角半透明卡片，符合页面科技风格 */
.map-form {
  position: absolute;
  left: 18px;
  top: 18px;
  width: 240px;
  padding: 12px;
  box-sizing: border-box;
  background: linear-gradient(180deg, rgba(6,36,34,0.75), rgba(4,28,26,0.55));
  border: 1px solid rgba(34,240,217,0.12);
  border-radius: 8px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.6), 0 0 18px rgba(34,240,217,0.04) inset;
  color: #9fffe9;
  z-index: 40;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}
.map-form .form-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.map-form .form-row.small { margin-bottom: 6px; }
.map-form .form-label {
  width: 56px;
  font-size: 12px;
  color: #9fffe9;
}
.map-form .form-input {
  flex: 1;
  padding: 6px 8px;
  font-size: 13px;
  border-radius: 6px;
  border: 1px solid rgba(255,255,255,0.04);
  background: #002522;
  color: #e6fff9;
  outline: none;
  transition: box-shadow 0.18s ease, border-color 0.18s ease;
}
.map-form .form-input:focus {
  border-color: rgba(34,240,217,0.5);
  box-shadow: 0 0 8px rgba(34,240,217,0.08);
}
.map-form .form-actions {
  display:flex;
  gap:8px;
  justify-content:flex-end;
  margin-top:6px;
}
.map-form .btn {
  padding:6px 10px;
  border-radius:6px;
  font-size:13px;
  cursor:pointer;
  border:1px solid transparent;
  background: transparent;
  color: #dffaf3;
}
.map-form .btn-primary {
  background: linear-gradient(90deg, rgba(34,240,217,0.12), rgba(34,240,217,0.2));
  border-color: rgba(34,240,217,0.28);
  box-shadow: 0 4px 10px rgba(0,0,0,0.45);
}
.map-form .btn-ghost {
  opacity: 0.7;
  border-color: rgba(255,255,255,0.02);
}
</style>