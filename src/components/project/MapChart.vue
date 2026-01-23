<template>
  <div class="wrap">
    <div class="project-map" ref="mapContainer"></div>
    <div class="map-legend" aria-hidden="false">
      <div class="legend-item"><img class="legend-icon" :src="icons.green" alt="在线"><span class="legend-label">在线</span></div>
      <div class="legend-item"><img class="legend-icon" :src="icons.blue" alt="作业中"><span class="legend-label">作业</span></div>
      <div class="legend-item"><img class="legend-icon" :src="icons.yellow" alt="充电中"><span class="legend-label">补能</span></div>
      <div class="legend-item"><img class="legend-icon" :src="icons.red" alt="异常告警"><span class="legend-label">告警</span></div>
      <div class="legend-item"><img class="legend-icon" :src="icons.gray" alt="离线"><span class="legend-label">离线</span></div>
    </div>
  </div>
</template>

<script>
import redIcon from '@/assets/project/hong.png';
import greenIcon from '@/assets/project/lv.png';
import yellowIcon from '@/assets/project/huang.png';
import grayIcon from '@/assets/project/hui.png';
import blueIcon from '@/assets/project/lan.png';
import defaultIcon from '@/assets/project/marker.png';
import baiduMapConvert from '@/utils/baiduMapConvert';

import { projectVehicleList, lineInfoList } from '@/api/work/plan'
const BAIDU_MAP_AK = '2xn0lRsm9D9UUl6AzO6l7xoszeLdvql1';

export default {
  name: 'ProjectMap',
  props: {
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
      vehicles: [],
      lineInfoLists: [],
      routes: [],
      projectTimer: null,
      points: [],
      icons: {
        red: redIcon,
        green: greenIcon,
        yellow: yellowIcon,
        blue: blueIcon,
        gray: grayIcon,
        default: defaultIcon
      },
      loading: false // 新增：定义loading，避免未定义报错
    };
  },
  mounted() {
    this.initBaiduMap();
    this.onProjectChange();
    this.getLineInfoList();
    this.projectTimer = setInterval(() => {
      this.onProjectChange();
    }, 60000);
  },
  beforeDestroy() {
    if (this.projectTimer) {
      clearInterval(this.projectTimer);
      this.projectTimer = null;
    }
    try {
      this.map?.destroy();
      this.map = null;
    } catch (e) {
      console.warn('地图销毁失败：', e);
    }
    this.clearMarkers();
    window.removeEventListener('resize', this.onResize);
  },
  methods: {
    /** 加载百度地图脚本 */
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

    /** 初始化百度地图 */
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

        // 地图风格配置
        this.map.setMapStyleV2({
          styleJson: [
            {
              "featureType": "land",
              "elementType": "all",
              "stylers": { "color": "#002920", "lightness": -100 }
            },
            {
              "featureType": "water",
              "elementType": "all",
              "stylers": { "color": "#031F1B", "lightness": -90 }
            },
            {
              "featureType": "highway",
              "elementType": "all",
              "stylers": { "color": "#255148", "lightness": 10 }
            },
            {
              "featureType": "arterial",
              "elementType": "all",
              "stylers": { "color": "#255148", "lightness": -20 }
            },
            {
              "featureType": "local",
              "elementType": "all",
              "stylers": { "color": "#255148", "lightness": -10 }
            },
            {
              "featureType": "road",
              "elementType": "label",
              "stylers": { "visibility": "on", "color": "#00F0D0" }
            },
            {
              "featureType": "building",
              "elementType": "all",
              "stylers": { "color": "#255148" }
            },
            {
              "featureType": "poi",
              "elementType": "all",
              "stylers": { "visibility": "off" }
            },
            {
              "featureType": "boundary",
              "elementType": "all",
              "stylers": { "color": "#255148", "lightness": -30 }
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
    },

    /** 修复后：根据状态匹配图标（修正拼写错误+空值处理） */
    getIconByStatus(status) {
      // 处理status为null/undefined/空的情况
      if (status === null || status === undefined || status === '') return this.icons.default;
      // 统一转为字符串并去空格，兼容数字/字符串状态
      const s = String(status).toLowerCase().trim();
      // 匹配状态：数字/英文/中文都支持
      if (['0', 'green', '正常', 'online'].includes(s)) return this.icons.green; // 在线
      if (['1', 'blue', '作业中', 'inwork'].includes(s)) return this.icons.blue; // 作业中（修复bulue→blue）
      if (['2', 'yellow', '充电中', 'charge'].includes(s)) return this.icons.yellow; // 补能
      if (['3', 'red', '异常告警', 'error'].includes(s)) return this.icons.red; // 告警
      if (['4', 'gray', '离线', 'offline'].includes(s)) return this.icons.gray; // 离线（修复hui→gray）
      return this.icons.default; // 其他状态用默认图标
    },

    /** 修复后：根据actionType匹配状态文本（空值处理+友好兜底） */
    getActionType(actionType) {
      // 处理null/undefined/空字符串
      if (actionType === null || actionType === undefined || actionType === '') return '未知状态';
      // 统一转为大写并去空格，兼容各种格式
      const key = String(actionType).toUpperCase().trim();
      const map = {
        'BOOT_SUCCESSFUL': '在线',
        'IN_HOMEWORK': '作业中',
        'CHARGE': '充电中',
        'ADDING_WATER': '加水中',
        'GARBAGE_DUMPING': '倒垃圾中',
        'EXCEPTION_ALARM': '异常告警',
        'EMERGENCY_STOP': '紧急停车',
        'SHUT_DOWN': '离线',
      };
      // 无匹配项返回「未知状态」，而非原字段，更友好
      return map[key] || '未知状态';
    },

    /** 修复后：获取车辆数据（严格判空+调试日志+移除冗余_this） */
    async onProjectChange() {
      try {
        this.loading = true;
        const response = await projectVehicleList(1);
        // 调试日志：确认接口返回结构（后续可根据需要删除）
        console.log('车辆接口完整返回：', response);
        console.log('车辆接口数据体：', response.data);
        // 严格判空：确保vehicleData是数组，避免map报错
        const vehicleData = Array.isArray(response.data) ? response.data : [];
        this.vehicles = vehicleData;
        console.log('待处理车辆数据：', vehicleData);

        // 处理数据：过滤无经纬度的无效数据，确保打点有效
        this.points = vehicleData.map(item => {
          // 过滤无经度/纬度的项，避免无效打点
          if (!item.longitude || !item.latitude) return null;
          console.log('单个车辆数据：', item, 'status：', item.status, 'actionType：', item.actionType);
          // 直接使用this，移除冗余的_this = this（箭头函数绑定组件this）
          const iconPath = this.getIconByStatus(item.status);
          const actionType = this.getActionType(item.actionType);
          console.log('匹配结果：', '图标路径：', iconPath, '状态文本：', actionType);
          return {
            coord: [item.longitude, item.latitude],
            status: item.status,
            label: item.vehicleNumber,
            icon: iconPath,
            actionType: actionType
          };
        }).filter(Boolean); // 过滤null项，保留有效打点数据

        // 立即渲染标记
        this.renderMarkers();
      } catch (error) {
        console.error('获取车辆信息失败：', error);
        this.$message?.error('获取车辆信息失败');
      } finally {
        this.loading = false;
      }
    },

    /** 获取线路信息 */
    async getLineInfoList() {
      try {
        this.loading = true;
        const response = await lineInfoList(1);
        this.lineInfoLists = Array.isArray(response.data) ? response.data : [];
        // 解析并绘制每条线路的 mapRoute
        if (this.lineInfoLists.length > 0) {
          this.lineInfoLists.forEach(item => {
            try {
              item.mapRoute = this.parseMapRoute(item.mapRoute);
            } catch (e) {
              item.mapRoute = [];
              console.warn('解析线路失败：', item, e);
            }
          });
          this.drawAllRoutes();
        }
      } catch (error) {
        console.error('获取线路信息失败：', error);
        this.$message?.error('获取线路信息失败');
      } finally {
        this.loading = false;
      }
    },

    /** 解析线路坐标 */
    parseMapRoute(raw) {
      if (!raw) return [];
      let parsed = raw;
      if (typeof raw === 'string') {
        try {
          parsed = JSON.parse(raw);
        } catch (e) {
          try { parsed = JSON.parse(JSON.parse(raw)); } catch (e2) { parsed = raw; }
        }
      }
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (Array.isArray(parsed.points)) return parsed.points;
        if (Array.isArray(parsed.mapRoute)) return parsed.mapRoute;
        for (const k of Object.keys(parsed)) {
          if (Array.isArray(parsed[k])) return parsed[k];
        }
        return [];
      }
      if (Array.isArray(parsed)) return parsed;
      return [];
    },

    /** 清除已绘制线路 */
    clearRoutes() {
      try {
        const BMapGL = window.BMapGL;
        if (!this.map || !BMapGL) return;
        if (Array.isArray(this.routes)) {
          this.routes.forEach(r => {
            try { this.map.removeOverlay(r); } catch (e) { /* ignore */ }
          });
        }
        this.routes = [];
      } catch (e) {
        console.warn('清除线路失败：', e);
      }
    },

    /** 绘制所有线路 */
    drawAllRoutes() {
      if (!this.map || !Array.isArray(this.lineInfoLists)) return;
      this.clearRoutes();
      const BMapGL = window.BMapGL;
      this.lineInfoLists.forEach((line, idx) => {
        const route = line.mapRoute || [];
        if (!route || !route.length) return;
        const path = route.map(pt => {
          if (Array.isArray(pt)) return new BMapGL.Point(pt[0], pt[1]);
          if (pt && typeof pt === 'object') {
            const lng = pt.lng ?? pt.lon ?? pt.longitude;
            const lat = pt.lat ?? pt.latitude;
            return new BMapGL.Point(lng, lat);
          }
          return null;
        }).filter(p => p && !Number.isNaN(p.lng) && !Number.isNaN(p.lat));
        if (path.length < 2) return;
        const palette = ['#00f0d0', '#ff8a5c', '#6ad0ff', '#ffd66a', '#9eff8f'];
        const color = palette[idx % palette.length];
        const polyline = new BMapGL.Polyline(path, {
          strokeColor: color,
          strokeWeight: 4,
          strokeOpacity: 0.9,
          strokeStyle: 'solid'
        });
        try {
          this.map.addOverlay(polyline);
          this.routes.push(polyline);
        } catch (e) {
          console.warn('绘制线路失败：', e);
        }
      });
    },

    /** 渲染自定义标记 */
   /** 渲染自定义标记（修复await报错 + 坐标参数错误） */
async renderMarkers() {
  if (!this.map) return;
  this.clearMarkers();

  const BMapGL = window.BMapGL;
  // 把forEach改成for...of，支持在async函数中使用await
  for (const point of this.points) {
    if (!point.coord || point.coord.length !== 2) continue; // 用continue代替return（for...of中用continue跳过当前项）
    
    // 等待坐标转换完成（这里可以正常用await了）
    const results = await baiduMapConvert.wgs84ToBd09(point.coord[0], point.coord[1]);
    // 修正：lat应该取results.lat（不是point.lat）
    const markerPoint = new BMapGL.Point(results.lng, results.lat);
    const iconPath = point.icon;

    // 创建自定义图标
    const markerIcon = new BMapGL.Icon(iconPath,
      new BMapGL.Size(44, 64), {
        anchor: new BMapGL.Size(22, 64),
        imageSize: new BMapGL.Size(44, 64)
      }
    );

    // 创建Marker
    const marker = new BMapGL.Marker(markerPoint, {
      icon: markerIcon,
      enableClicking: true
    });

    // 标记点击事件
    marker.addEventListener('click', () => {
      this.$emit('marker-click', point);
    });

    // 添加到地图
    this.map.addOverlay(marker);
    this.markers.push(marker);
  }
}
  }
};
</script>

<style scoped>
.wrap{
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 30px;
  position: relative; /* 新增：让图例绝对定位生效 */
  width: 100%; /* 新增：适配容器宽度 */
  height: 100vh; /* 可根据实际需求调整高度 */
}
.project-map {
  width: 820px;
  border-radius: 30px;
  height: 100%;
  background: #052F29;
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

/* Legend (left-bottom) */
.map-legend {
  position: absolute;
  top: 10px;
  right: 20px;
  z-index: 5;
  color: #e6f7ff;
  padding: 8px 10px;
  border-radius: 6px;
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
.map-legend .legend-item {
  display: flex;
  align-items: center;
  gap: 5px; /* 优化：图标和文字间距 */
}
.map-legend .legend-icon {
  width: 18px;
  height: 18px;
  display: inline-block;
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