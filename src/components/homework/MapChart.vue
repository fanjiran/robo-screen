<template>
  <div class="wrap">
     <div class="project-map" ref="mapContainer"></div>
     <div class="map-legend" aria-hidden="false">
      <div class="legend-list">
        <div class="legend-item"><img class="legend-icon" :src="icons.green" alt="在线"><span class="legend-label">在线</span></div>
        <div class="legend-item"><img class="legend-icon" :src="icons.blue" alt="作业中"><span class="legend-label">作业</span></div>
        <div class="legend-item"><img class="legend-icon" :src="icons.yellow" alt="充电中"><span class="legend-label">补能</span></div>
        <div class="legend-item"><img class="legend-icon" :src="icons.red" alt="紧急停车"><span class="legend-label">告警</span></div>
        <div class="legend-item"><img class="legend-icon" :src="icons.gray" alt="离线"><span class="legend-label">离线</span></div>
      </div>
    </div>
    <form class="map-form" @submit.prevent="onSearch">
      <div class="form-row">
        <select
          class="form-input"
          v-model="selectedProject"
          @change="onProjectChange"
          :disabled="loading"
        >
          <option value="">选择项目</option>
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
       
        <select
          class="form-input"
          v-model="selectedLine"
          @change="onLineChange"
          :disabled="loading || !selectedProject"
        >
          <option value="">选择项目</option>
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
        <select
          class="form-input"
          v-model="selectedVehicle"
          @change="_taskPercentage"
          :disabled="loading || !selectedLine"
        >
          <option value="">选择车辆</option>
          <option
            v-for="vehicle in vehicles"
            :key="vehicle.vehicleId"
            :value="vehicle"
          >
            {{ vehicle.vehicleNumber }}
          </option>
        </select>
      </div>
    </form>
  </div>
</template>

<script>
import redIcon from '@/assets/project/hong.png';
import greenIcon from '@/assets/project/lv.png';
import yellowIcon from '@/assets/project/huang.png';
import grayIcon from '@/assets/project/hui.png';
import blueIcon from '@/assets/project/lan.png';
import defaultIcon from '@/assets/project/hui.png';
import { projectList, lineInfoList, vehicleList,lineInfoDetail,taskPercentage ,workingInfo,vehicleInfoByid} from '@/api/work/plan';
import CoordTransform from '@/utils/coordTransform'
import baiduMapConvert from '@/utils/baiduMapConvert';
import qidianIcon from '@/assets/images/qidian.png';
import tujingIcon from '@/assets/images/tujingdian.png';
import zhongdianIcon from '@/assets/images/zhongdian.png';
import passIcon from '@/assets/images/P.png';
const BAIDU_MAP_AK = '2xn0lRsm9D9UUl6AzO6l7xoszeLdvql1';

export default {
  name: 'ProjectMap',
  props: {
    points: {
      type: Array,
      default: () => []
    },
    center: {
      type: Array,
      default: () => [120.671344, 31.108121]
    },
    zoom: {
      type: Number,
      default: 19
    }
  },
  data() {
    return {
      map: null,
      markers: [],
      icons: {
        red: redIcon,
        green: greenIcon,
        yellow: yellowIcon,
        blue: blueIcon,
        gray: grayIcon,
        default: defaultIcon
      },
      pollTimer: null,
      projects: [],
      lines: [],
      vehicles: [],
      selectedProject: '',
      selectedLine: '',
      selectedVehicle: '',
      jsWorkInstructionsId:'',
      vehicleId:null,
      loading: false,
      mapRoute:[],
      routePolyline: null,
      routePathPoints: [],
      traveledPolyline: null,
      remainingPolyline: null,
      routePointMarkers: [],
      tbLinePointList:[],
      vehicleMarker: null,
      vehicleStatus: '',
      astConvertedLng: null,
      lastConvertedLat: null,
      lineInfo: {},
      // 新增：存储最新的车辆状态（确保全局可访问）
      latestVehicleStatus: ''
    };
  },
  mounted() {
    this.initBaiduMap();
    this.loadProjects();
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  },
  beforeUnmount() {
    try {
      this.map?.destroy();
      this.map = null;
    } catch (e) {
      console.warn('地图销毁失败：', e);
    }
    this.clearMarkers();
    this.clearRoute();
    window.removeEventListener('resize', this.onResize);
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  },
  watch: {
    mapRoute: {
      handler: 'drawRoute',
      deep: true,
      immediate: false
    },
    selectedVehicle: {
      async handler() {
        try {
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

          if (startLng !== null && !Number.isNaN(startLng) && startLat !== null && !Number.isNaN(startLat)) {
            // 修复：优先使用最新状态，确保初始化时状态正确
            const initStatus = this.selectedVehicle?.status || this.latestVehicleStatus || '';
            console.log('选中车辆初始化状态：', initStatus);
            this.updateVehicleMarker({ lng: startLng, lat: startLat, status: initStatus });
          }
          
          try {
            if (this.selectedVehicle) {
              // 始终更新当前 vehicleId 为选中车辆的 id（避免旧 id 被保留）
              if (this.selectedVehicle.vehicleId) this.vehicleId = this.selectedVehicle.vehicleId;
              // 强制先停止再重启轮询，确保轮询使用最新 vehicleId
              this.stopVehiclePoll();
              await this._vehicleInfoByid();
              this.startVehiclePoll();
            } else {
              this.stopVehiclePoll();
              this.vehicleId = null;
            }
          } catch (e) { /* ignore */ }
        } catch (e) {
          console.warn('selectedVehicle watcher error', e);
        }
      },
      immediate: false,
      deep: false
    },
    // 新增：监听最新状态变化，强制更新图标
    latestVehicleStatus: {
      handler(newVal) {
        if (this.vehicleMarker && this.selectedVehicle) {
          console.log('最新状态变化，强制更新图标：', newVal);
          this.updateVehicleMarker({
            lng: this.astConvertedLng || this.map.getCenter().lng,
            lat: this.lastConvertedLat || this.map.getCenter().lat,
            status: newVal
          });
        }
      },
      immediate: true
    }
  },
  methods: {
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
        script.src = `https://api.map.baidu.com/api?v=3.0&type=webgl&ak=${BAIDU_MAP_AK}&callback=initBaiduMap`;
        script.onerror = () => reject(new Error('百度地图加载失败，请检查AK是否正确'));
        document.head.appendChild(script);
      });
    },

    async initBaiduMap() {
      try {
        await this.loadBaiduMapScript();
        const BMapGL = window.BMapGL;

        this.map = new BMapGL.Map(this.$refs.mapContainer, {
          enableMapClick: true,
          mapType: BMapGL.NORMAL_MAP
        });

        const centerPoint = new BMapGL.Point(this.center[0], this.center[1]);
        this.map.centerAndZoom(centerPoint, this.zoom);

        this.map.enableScrollWheelZoom(true);
        this.map.enableDragging(true);
        this.map.enableKeyboard(true);

        this.map.setMapStyleV2({
          styleJson: [
            {
              "featureType": "land",
              "elementType": "all",
              "stylers": { "color": "#0C4358", "lightness": -100 }
            },
            {
              "featureType": "water",
              "elementType": "all",
              "stylers": { "color": "#031F1B", "lightness": -90 }
            },
            {
              "featureType": "highway",
              "elementType": "all",
              "stylers": { "color": "#2186B9", "lightness": 10 }
            },
            {
              "featureType": "arterial",
              "elementType": "all",
              "stylers": { "color": "#2186B9", "lightness": -20 }
            },
            {
              "featureType": "local",
              "elementType": "all",
              "stylers": { "color": "#2186B9", "lightness": -10 }
            },
            {
              "featureType": "road",
              "elementType": "label",
              "stylers": { "visibility": "on", "color": "#00F0D0" }
            },
            {
              "featureType": "building",
              "elementType": "all",
              "stylers": { "color": "#042822" }
            },
            {
              "featureType": "poi",
              "elementType": "all",
              "stylers": { "visibility": "off" }
            },
            {
              "featureType": "boundary",
              "elementType": "all",
              "stylers": { "color": "#2186B9", "lightness": -30 }
            },
            {
              "featureType": "label",
              "elementType": "all",
              "stylers": { "visibility": "off" }
            }
          ]
        });

        window.addEventListener('resize', this.onResize);
        this.renderMarkers();
        this.drawRoute();
      } catch (err) {
        console.error('地图初始化失败：', err);
      }
    },

    startVehiclePoll() {
      try {
        if (this.pollTimer) clearInterval(this.pollTimer);
        this.pollTimer = setInterval(() => {
          if (this.vehicleId) {
            this._vehicleInfoByid();
          }
        }, 20000);
        console.log('车辆状态轮询已启动，间隔20秒');
      } catch (e) {
        console.warn('startVehiclePoll failed', e);
      }
    },

    stopVehiclePoll() {
      try {
        if (this.pollTimer) {
          clearInterval(this.pollTimer);
          this.pollTimer = null;
          console.log('车辆状态轮询已停止');
        }
      } catch (e) {
        console.warn('stopVehiclePoll failed', e);
      }
    },

    onVisibilityChange() {
      try {
        if (document.hidden) {
          this.stopVehiclePoll();
        } else {
          if (this.selectedVehicle) {
            // 修复：页面显示时强制更新一次状态
            this._vehicleInfoByid().then(() => {
              this.startVehiclePoll();
            });
          }
        }
      } catch (e) {
        console.warn('onVisibilityChange error', e);
      }
    },

    onResize() {
      this.map?.resize();
    },

    clearMarkers() {
      this.markers.forEach(marker => {
        try {
          this.map.removeOverlay(marker);
        } catch (e) { /* 忽略移除失败 */ }
      });
      this.markers = [];
      this.clearRoute();
    },

    clearRoute() {
      if (this.routePolyline) {
        try {
          this.map.removeOverlay(this.routePolyline);
        } catch (err) {
          console.warn('removeOverlay routePolyline failed', err);
        }
        this.routePolyline = null;
      }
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

    drawRoute() {
      console.log(this.mapRoute,'this.mapRoute ' )
      if (!this.map || !this.mapRoute || this.mapRoute.length === 0) return;

      this.clearRoute();

      const BMapGL = window.BMapGL;

      try {
        let routePoints = this.mapRoute;

        if (typeof routePoints === 'string') {
          try {
            routePoints = JSON.parse(routePoints);
          } catch (e1) {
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

        if (routePoints && !Array.isArray(routePoints) && typeof routePoints === 'object') {
          if (Array.isArray(routePoints.mapRoute)) routePoints = routePoints.mapRoute;
          else if (Array.isArray(routePoints.route)) routePoints = routePoints.route;
          else if (Array.isArray(routePoints.data)) routePoints = routePoints.data;
        }

        if (!Array.isArray(routePoints) || routePoints.length === 0) {
          console.warn('路线数据为空或格式不正确：', routePoints);
          return;
        }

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

        this.clearRoute();
        this.routePathPoints = pathPoints;

        this.remainingPolyline = new BMapGL.Polyline(pathPoints, {
          strokeColor: '#22F0D9',
          strokeWeight: 4,
          strokeOpacity: 0.6,
          strokeStyle: 'solid',
          enableEditing: false,
          enableClicking: false
        });
        this.map.addOverlay(this.remainingPolyline);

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

        this.renderLinePoints();
        this.adjustMapViewToRoute(pathPoints);

        console.log('路线绘制完成，共', pathPoints.length, '个点');

      } catch (error) {
        console.error('绘制路线失败：', error);
      }
    },

    adjustMapViewToRoute(pathPoints) {
      if (!this.map || pathPoints.length === 0) return;

      try {
        const BMapGL = window.BMapGL;

        if (pathPoints.length === 1) {
          this.map.centerAndZoom(pathPoints[0], 15);
        } else {
          const bounds = new BMapGL.Bounds(pathPoints[0], pathPoints[0]);

          pathPoints.forEach(point => {
            bounds.extend(point);
          });

          this.map.setViewport(pathPoints);
        }
      } catch (error) {
        console.error('调整地图视野失败：', error);
      }
    },

    renderLinePoints() {
      if (!this.map || !this.tbLinePointList || !Array.isArray(this.tbLinePointList)) return;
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

        let iconSrc = tujingIcon;
        if (pt.type === 1) iconSrc = qidianIcon;
        if (pt.type === 2) iconSrc = passIcon;
        if (pt.type === 3) iconSrc = tujingIcon;
        if (pt.type === 4) iconSrc = zhongdianIcon;

        const html = `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;pointer-events:none;">
          <img src="${iconSrc}" style="width:48px;height:48px;display:block;"/>
        </div>`;
        const label = new BMapGL.Label(html, { position: p, offset: new BMapGL.Size(-32, -32) });
        label.setStyle({ border: 'none', background: 'transparent' });
        this.map.addOverlay(label);
        this.routePointMarkers.push(label);
      });
    },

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

    updateProgress(vehicle) {
      try {
        if (!this.routePathPoints || this.routePathPoints.length === 0) return;
        const BMapGL = window.BMapGL;
        const vPoint = new BMapGL.Point(vehicle.lng, vehicle.lat);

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

        const traveled = this.routePathPoints.slice(0, bestIdx + 1).concat([vPoint]);
        const remaining = this.routePathPoints.slice(bestIdx + 1);

        if (this.traveledPolyline) this.traveledPolyline.setPath(traveled);
        if (this.remainingPolyline) this.remainingPolyline.setPath(remaining);
      } catch (e) {
        console.error('更新进度失败：', e);
      }
    },

    updateVehicleMarker(arg) {
      if (!this.map) return;
      
      const BMapGL = window.BMapGL;

      let vehicle = null;
      if (arg && typeof arg === 'object' && arg.lng !== undefined && arg.lat !== undefined) {
        vehicle = arg;
      } else if (arg) {
        vehicle = this.vehicles.find(v => String(v.vehicleId) === String(arg)) || null;
        if (vehicle && (vehicle.lng === undefined && vehicle.longitude === undefined && !vehicle.coord)) {
          return;
        }
      } else {
        return;
      }

      let lng = parseFloat(vehicle.lng ?? vehicle.longitude ?? (Array.isArray(vehicle.coord) ? vehicle.coord[0] : undefined));
      let lat = parseFloat(vehicle.lat ?? vehicle.latitude ?? (Array.isArray(vehicle.coord) ? vehicle.coord[1] : undefined));
      if (Number.isNaN(lng) || Number.isNaN(lat)) return;

      const p = new BMapGL.Point(lng, lat);

      // 修复：优先级调整，确保拿到最新的状态
      const status = vehicle.status ?? this.latestVehicleStatus ?? this.selectedVehicle?.status ?? '';
      const iconPath = this.getIconByStatus(status);
      console.log('[更新车辆图标] 状态:', status, '匹配图标:', iconPath);

      const markerIcon = new BMapGL.Icon(iconPath,
        new BMapGL.Size(44, 64), {
          anchor: new BMapGL.Size(22, 64),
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
          console.debug('创建车辆Marker:', p);
        } else {
          // 修复：先验证marker是否还在地图上，再更新
          if (this.map.getOverlays().includes(this.vehicleMarker)) {
            this.vehicleMarker.setIcon(markerIcon);
            this.vehicleMarker.setPosition(p);
            console.debug('更新车辆Marker：位置=', p, '图标=', iconPath);
          } else {
            // 兜底：marker丢失后重建
            console.warn('车辆Marker已丢失，重建');
            this.map.removeOverlay(this.vehicleMarker);
            const marker = new BMapGL.Marker(p, { icon: markerIcon, enableClicking: true });
            marker.addEventListener('click', () => {
              this.$emit('vehicle-marker-click', { vehicle: this.selectedVehicle || vehicle });
            });
            this.map.addOverlay(marker);
            this.vehicleMarker = marker;
          }
        }
      } catch (err) {
        console.error('updateVehicleMarker失败:', err);
        try { 
          this.map.removeOverlay(this.vehicleMarker); 
          const marker = new BMapGL.Marker(p, { icon: markerIcon, enableClicking: true });
          marker.addEventListener('click', () => {
            this.$emit('vehicle-marker-click', { vehicle: this.selectedVehicle || vehicle });
          });
          this.map.addOverlay(marker);
          this.vehicleMarker = marker;
        } catch (e) {
          console.warn('重建vehicleMarker失败', e);
        }
      }
    },
 
getIconByStatus(status) {
  // 修复：若状态为空，强制设为"0"（可根据你的业务需求调整默认状态）
  if (!status) {
    console.warn('状态为空，强制使用默认状态"0"（在线-绿色）');
    status = "0";
  }
  
  const s = String(status).trim().toLowerCase();
  console.log('状态格式化后:', s);
  
  if (['0', 'green', 'online', '正常', '在线', 'normal'].includes(s)) {
    return this.icons.green;
  }
  if (['1', 'blue', 'working', '作业中', '工作中', 'onwork'].includes(s)) {
    return this.icons.blue;
  }
  if (['2', 'yellow', 'charging', '充电中', '加水中', '倒垃圾中', 'maintenance'].includes(s)) {
    return this.icons.yellow;
  }
  if (['3', 'red', 'error', 'exception', '异常', '异常告警', '紧急停车', 'alarm'].includes(s)) {
    return this.icons.red;
  }
  if (['4', 'gray', 'offline', '离线', 'disconnect'].includes(s)) {
    return this.icons.gray;
  }
  
  console.warn('未匹配到状态:', s, '使用默认绿色图标');
  return this.icons.green;
},

    renderMarkers() {
      if (!this.map) return;
      this.clearMarkers();

      if (!this.selectedVehicle && (!Array.isArray(this.vehicles) || this.vehicles.length === 0)) {
        this.drawRoute();
        return;
      }

      const renderList = this.selectedVehicle ? [this.selectedVehicle] : (this.vehicles || []);

      let startLng = null;
      let startLat = null;
      if (this.selectedVehicle) {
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
      }

      if (startLng !== null && !Number.isNaN(startLng) && startLat !== null && !Number.isNaN(startLat)) {
        const initStatus = this.selectedVehicle?.status || this.latestVehicleStatus || '';
        this.updateVehicleMarker({ lng: startLng, lat: startLat, status: initStatus });
      }

      const BMapGL = window.BMapGL;
      renderList.forEach(v => {
        try {
          const lng = parseFloat(v.lng ?? v.longitude ?? (Array.isArray(v.coord) ? v.coord[0] : undefined));
          const lat = parseFloat(v.lat ?? v.latitude ?? (Array.isArray(v.coord) ? v.coord[1] : undefined));
          if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
          const markerPoint = new BMapGL.Point(lng, lat);
          const vStatus = (v.status !== undefined && v.status !== null) ? v.status : this.latestVehicleStatus;
          const iconPath = this.getIconByStatus(vStatus);
          const FloatOverlay = function(point, icon, label) {
            this._point = point;
            this._icon = icon;
            this._label = label;
            this._dom = null;
          };
          FloatOverlay.prototype = new BMapGL.Overlay();
          FloatOverlay.prototype.initialize = function (map) {
            this._map = map;
            const wrap = document.createElement('div');
            this._dom = wrap;
            wrap.className = 'float-wrap';
            const img = document.createElement('img');
            img.src = this._icon;
            img.className = 'float-icon';
            wrap.appendChild(img);
            if (this._label) {
              const lbl = document.createElement('div');
              lbl.className = 'float-label';
              lbl.innerText = this._label;
              wrap.appendChild(lbl);
            }
            wrap.style.cursor = 'pointer';
            wrap.addEventListener('click', () => {
              this._map.dispatchEvent('marker-click', v);
            });
            map.getPanes().markerPane.appendChild(wrap);
            return wrap;
          };
          FloatOverlay.prototype.draw = function () {
            const pixel = this._map.pointToPixel(this._point);
            if (this._dom) {
              this._dom.style.left = pixel.x + 'px';
              this._dom.style.top  = pixel.y + 'px';
            }
          };
          const overlay = new FloatOverlay(markerPoint, iconPath, v.vehicleNumber || v.name || '');
          this.map.addOverlay(overlay);
          this.markers.push(overlay);
        } catch (e) { /* ignore per-vehicle errors */ }
      });

      this.drawRoute();
    },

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
        this.vehicles = [];
        this.selectedVehicle = '';
      } catch (error) {
        console.error('加载线路列表失败：', error);
        this.$message?.error('加载线路列表失败');
      } finally {
        this.loading = false;
      }
    },

    async onLineChange() {
      console.log(this.selectedLine,'获取线路')

      try {
        this.loading = true;
        const response = await vehicleList(this.selectedLine);
        this.vehicles = response.data || [];
        const response2 = await lineInfoDetail(this.selectedLine);
        this.lineInfo = response2.data || [];
        this.tbLinePointList = response2.data.tbLinePointList || [];
        let rawRoute = response2.data?.mapRoute ?? response2.data?.route ?? response2.data?.mapRouteStr ?? null;
        if (!rawRoute && response2.data && Array.isArray(response2.data)) {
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
        if (rawRoute && !Array.isArray(rawRoute) && typeof rawRoute === 'object') {
          if (Array.isArray(rawRoute.mapRoute)) rawRoute = rawRoute.mapRoute;
          else if (Array.isArray(rawRoute.route)) rawRoute = rawRoute.route;
          else rawRoute = [];
        }
        this.mapRoute = Array.isArray(rawRoute) ? rawRoute : [];
        this.selectedVehicle = '';
      } catch (error) {
        console.error('加载车辆列表失败：', error);
        this.$message?.error('加载车辆列表失败');
      } finally {
        this.loading = false;
      }
    },

    async _taskPercentage() {
      if (!this.selectedVehicle) {
        this.taskPercentageData = [];
        return;
      }
      try {
        this.loading = true;
        this.vehicleId = this.selectedVehicle.vehicleId
        this.vehicleStatus = this.selectedVehicle.status || 'online'
        this.$eventBus.$emit('data-update', {vehicleId:this.vehicleId});
        const response = await taskPercentage(this.selectedVehicle.vehicleId,this.selectedLine,this.selectedVehicle.jsWorkInstructionsId);
        this.taskPercentageData = response.data || 0
        // 修复：调用后强制更新状态
        await this._vehicleInfoByid();
      } catch (error) {
        console.error('加载任务完成度失败：', error);
        this.$message?.error('加载任务完成度失败');
      } finally {
        this.loading = false;
      }
    },

    /** 修复：异步函数返回Promise，确保状态更新完成后再执行后续操作 */
  async _vehicleInfoByid(){
  if (!this.vehicleId) return Promise.resolve();
  try {
    const response = await vehicleInfoByid({ vehicleId: this.vehicleId });
    const info = response.data || {};
    // 修复：1. 打印接口原始数据，确认状态字段名；2. 兼容更多可能的字段名；3. 无状态时默认设为"0"（对应在线-绿色）
    console.log('接口返回的车辆原始数据：', info);
    // 兼容字段名：status/statue/state，无则默认"0"
    const status = info.status ?? info.statue ?? info.state ?? "0";
    this.latestVehicleStatus = status;
    console.log('从接口获取/默认车辆状态：', status);
    
    const results = await baiduMapConvert.wgs84ToBd09(info.longitude, info.latitude);
    if (results && Number.isFinite(results.lng) && Number.isFinite(results.lat)) {
      const vehicle = { lng: results.lng, lat: results.lat, status };
      this.vehicleStatus = status;
      this.astConvertedLng = results.lng;
      this.lastConvertedLat = results.lat;
      this.updateVehicleMarker(vehicle);
      // this.updateProgress(vehicle);
    }
    return response;
  } catch (error) {
    console.error('获取车辆详情失败：', error);
    return Promise.reject(error);
  }
},

    async updateVehiclePosition(data) {
      if (!data?.gpsPose) return;
      
      const vehicle = {lng:'',lat:'', status: ''};
      // 修复：优先更新全局状态
      vehicle.status = data.status ?? data.statue ?? this.latestVehicleStatus ?? '';
      this.latestVehicleStatus = vehicle.status;

      try {
        const results = await baiduMapConvert.wgs84ToBd09(data.gpsPose.longitude, data.gpsPose.latitude);
        if (results && Number.isFinite(results.lng) && Number.isFinite(results.lat)) {
          vehicle.lng = results.lng;
          vehicle.lat = results.lat;
        } else {
          const rawLng = Number(data.gpsPose.longitude);
          const rawLat = Number(data.gpsPose.latitude);
          if (Number.isFinite(rawLng) && Number.isFinite(rawLat)) {
            const client = CoordTransform.wgs84ToBd09(rawLng, rawLat);
            if (client && client.length >= 2) {
              vehicle.lng = client[0];
              vehicle.lat = client[1];
            }
          }
        }

        if (!(Number.isFinite(vehicle.lng) && Number.isFinite(vehicle.lat))) {
          const center = this.map?.getCenter();
          if (center) {
            vehicle.lng = center.lng;
            vehicle.lat = center.lat;
            console.warn('无有效坐标，临时放置在地图中心');
          } else {
            return;
          }
        }

        // this.updateProgress(vehicle);
        this.updateVehicleMarker(vehicle);
        this.astConvertedLng = vehicle.lng;
        this.lastConvertedLat = vehicle.lat;

      } catch (err) {
        console.error('更新车辆位置失败：', err);
        const rawLng = Number(data.gpsPose.longitude);
        const rawLat = Number(data.gpsPose.latitude);
        if (Number.isFinite(rawLng) && Number.isFinite(rawLat)) {
          vehicle.lng = rawLng;
          vehicle.lat = rawLat;
          this.updateVehicleMarker(vehicle);
        }
      }
    },

    onSearch() {
      console.log('搜索条件：', {
        project: this.selectedProject,
        line: this.selectedLine,
        vehicle: this.selectedVehicle
      });
      this.$emit('filter-change', {
        projectId: this.selectedProject,
        lineId: this.selectedLine,
        vehicleId: this.selectedVehicle?.vehicleId || ''
      });
    },

    onReset() {
      this.selectedProject = '';
      this.selectedLine = '';
      this.selectedVehicle = '';
      this.lines = [];
      this.vehicles = [];
      this.$emit('filter-change', null);
    },

    _workingInfo(vehicleId) {
       const vid = vehicleId || this.vehicleId;
       if (!vid) return Promise.resolve(null);
       this.vehicleId = vid;
       return workingInfo({ vehicleId: vid })
         .then(async (res) => {
           if (!res || !res.data) return res;
           this.lineId = res.data.lineId;
           this.projectId = res.data.projectId;
           if (this.projectId) {
             this.selectedProject = this.projectId;
             try { await this.onProjectChange(); } catch (e) { /* ignore */ }
           }
           if (this.lineId) {
             this.selectedLine = this.lineId;
             try { await this.onLineChange(); } catch (e) { /* ignore */ }
           }
           if (vid && Array.isArray(this.vehicles) && this.vehicles.length) {
             const match = this.vehicles.find(v => String(v.vehicleId) === String(vid));
             if (match) {
               this.selectedVehicle = match;
               try { await this._taskPercentage(); } catch (e) { /* ignore */ }
             }
           }
           return res;
         })
         .catch(err => {
           console.warn('MapChart._workingInfo failed:', err);
           throw err;
         });
     }
  }
};
</script>

<style scoped>
  .wrap{
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    overflow: hidden;
  }
.project-map {
  width: 430px;
  height: 490px;
  border-radius: 20px;
  /* min-height: 480px; */
  background: #052F29;
  position: relative;
  opacity: 0.8;

}

:deep(.BMapGL_Marker img) {
  pointer-events: none;
  -webkit-user-drag: none;
}

:deep(.BMapGL_canvas_container) {
  z-index: 1;
}

:deep(.BMapGL_label) {
  border: none !important;
  background: transparent !important;
}

.map-form {
  position: absolute;
  display: flex;
  left: 20px;
  top: 20px;
  width: 240px;
  padding: 12px;
  /* box-sizing: border-box;
  background: linear-gradient(180deg, rgba(6,36,34,0.75), rgba(4,28,26,0.55));
  border: 1px solid rgba(34,240,217,0.12);
  border-radius: 8px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.6), 0 0 18px rgba(34,240,217,0.04) inset; */
  color: #9fffe9;
  z-index: 40;
  /* backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px); */
}
.map-form .form-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  margin-right: 5px;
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
  background: linear-gradient(180deg, rgba(6,36,34,0.75), rgba(4,28,26,0.55));
  color: #e6fff9;
  outline: none;
  transition: box-shadow 0.18s ease, border-color 0.18s ease;
}
/* 下拉选项：去掉白色背景，匹配渐变风格 */
.form-row :deep(.form-input option) {
  background: #062422;
  color: #ffffff;
}

/* 选中项高亮（保留蓝色强调，可选） */
.form-row :deep(.form-input option:checked) {
   background: #1677ff;
  color: #ffffff;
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

.map-legend {
  position: absolute;
  top: 20px;
  z-index: 5;
  right: 20px;
  color: #e6f7ff;
  padding: 8px 10px;
  border-radius:0 6px;
  
  font-size: 13px;
  line-height: 1;
  pointer-events: auto;
  min-width: 120px;
}
.map-legend .legend-title {
  font-weight: 700;
  color: #dff8ff;
  margin-bottom: 6px;
  text-align: left;
}
.map-legend .legend-list {
  display: flex;
  flex-direction: column;
}
.map-legend .legend-item {
  display: flex;
  align-items: center;
  justify-content: end;
}
.map-legend .legend-icon {
  width: 18px;
  height: 18px;
  display: inline-block;
  margin-right: 8px;
  object-fit: contain;
  filter: drop-shadow(0 1px 4px rgba(0,0,0,0.5));
  border-radius: 3px;
  background: transparent;
  border: 1px solid rgba(255,255,255,0.03);
}
.map-legend .legend-label {
  color: #dff8ff;
  font-weight: 600;
}
</style>