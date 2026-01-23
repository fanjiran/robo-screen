<template>
  <div class="wrap">
    <div class="project-map" ref="mapContainer"></div>
  <div class="map-legend" aria-hidden="false">
      <!-- <div class="legend-title">图例</div> -->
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
// import baiduMapConvert from '@/utils/baiduMapConvert';

import { projectVehicleList,lineInfoList } from '@/api/work/plan'
const BAIDU_MAP_AK = '2xn0lRsm9D9UUl6AzO6l7xoszeLdvql1';

export default {
  name: 'ProjectMap',
  props: {
    // 打点数据：[{ coord: [经度, 纬度], status: 状态, label: 标记文本（支持百分比） }]
    // points: {
    //   type: Array,
    //   default: () => []
    // },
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
      vehicles:[],
      lineInfoLists:[],
      routes: [],
      projectTimer: null,
      points:[],
      icons: {
        red: redIcon,
        green: greenIcon,
        yellow: yellowIcon,
        blue: blueIcon,
        gray: grayIcon,
        default: defaultIcon
      },
    };
  },
  mounted() {
    this.initBaiduMap();
    this.onProjectChange()
    this.getLineInfoList()
    this.projectTimer = setInterval(() => {
      this.onProjectChange();
    }, 60000);
  },
  beforeDestroy() {
    if (this.projectTimer) {
      clearInterval(this.projectTimer);
      // 清空定时器实例，避免残留引用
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
  watch: {
    // points: {
    //   handler: 'renderMarkers',
    //   deep: true,
    //   immediate: true
    // }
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
              "stylers": { "color": "#002920", "lightness": -100 }
            },
            {
              "featureType": "water", // 水域（深黑青色）
              "elementType": "all",
              "stylers": { "color": "#031F1B", "lightness": -90 }
            },
            {
              "featureType": "highway", // 高速路（浅青蓝）
              "elementType": "all",
              "stylers": { "color": "#255148", "lightness": 10 }
            },
            {
              "featureType": "arterial", // 主干道（深青绿）
              "elementType": "all",
              "stylers": { "color": "#255148", "lightness": -20 }
            },
            {
              "featureType": "local", // 小路（浅青绿）
              "elementType": "all",
              "stylers": { "color": "#255148", "lightness": -10 }
            },
            {
              "featureType": "road", // 道路文字（亮青色）
              "elementType": "label",
              "stylers": { "visibility": "on", "color": "#00F0D0" }
            },
            {
              "featureType": "building", // 建筑（深黑绿）
              "elementType": "all",
              "stylers": { "color": "#255148" }
            },
            {
              "featureType": "poi", // 隐藏无关POI
              "elementType": "all",
              "stylers": { "visibility": "off" }
            },
            {
              "featureType": "boundary", // 行政边界（浅青绿）
              "elementType": "all",
              "stylers": { "color": "#255148", "lightness": -30 }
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

    /** 根据状态匹配设计图指定的图标（仅绿/红/默认） */
    getIconByStatus(status) {
      // if (!status) return defaultIcon;
      const s = String(status).toLowerCase();
      // 匹配状态关键词：green/正常/online → 绿色；red/异常/offline → 红色
      if (['0', 'green', '正常'].includes(s)) return greenIcon;
      if (['3', 'red', '异常'].includes(s)) return redIcon;
      if (['2', 'yellow', '充电中'].includes(s)) return yellowIcon;
      if (['1', 'bulue', '作业中'].includes(s)) return blueIcon;
      if (['4', 'hui', '离线'].includes(s)) return defaultIcon;

      return defaultIcon; // 其他状态用默认图标
    },
    getActionType(actionType){
      if (actionType == null) return '';
      const key = String(actionType).toUpperCase();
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
      return map[key] || actionType;
    },
    async onProjectChange() {
      try {
        this.loading = true;
        const response = await projectVehicleList(1);
        this.vehicles = response.data || [];
        this.points = response.data.map(item=>{
          const iconPath = this.getIconByStatus(item.status);
          const actionType = this.getActionType(item.actionType) 
          return{
            coord:[item.longitude,item.latitude],
            status:item.status,
            label:item.vehicleNumber,
            icon: iconPath,
            actionType:actionType
          }

        })
        // 获取车辆数据后立即在地图上打点
        this.renderMarkers();
      } catch (error) {
        console.error('获取车辆信息：', error);
        this.$message?.error('获取车辆信息失败');
      } finally {
        this.loading = false;
      }
    },
    // 
    async getLineInfoList() {
      try {
        this.loading = true;
        const response = await lineInfoList(1);
        this.lineInfoLists = response.data || [];
        // 解析并绘制每条线路的 mapRoute（兼容字符串/对象/数组）
        if (Array.isArray(this.lineInfoLists) && this.lineInfoLists.length > 0) {
          this.lineInfoLists.forEach(item => {
            try {
              item.mapRoute = this.parseMapRoute(item.mapRoute);
            } catch (e) {
              item.mapRoute = [];
              console.warn('parse mapRoute failed for line', item, e);
            }
          });
          // 在地图上绘制所有线路
          this.drawAllRoutes();
        }
      } catch (error) {
        console.error('获取车辆信息：', error);
        this.$message?.error('获取车辆信息：');
      } finally {
        this.loading = false;
      }
    },
    /** 将不同格式的 mapRoute 规范为 [{lng, lat}, ...] 或 [[lng, lat], ...] */
    parseMapRoute(raw) {
      if (!raw) return [];
      let parsed = raw;
      if (typeof raw === 'string') {
        try {
          parsed = JSON.parse(raw);
        } catch (e) {
          // 可能是双重 stringify，尝试二次解析
          try { parsed = JSON.parse(JSON.parse(raw)); } catch (e2) { parsed = raw; }
        }
      }
      // 支持对象包装 { points: [...] } 或 { mapRoute: [...] }
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (Array.isArray(parsed.points)) return parsed.points;
        if (Array.isArray(parsed.mapRoute)) return parsed.mapRoute;
        // find first array-valued prop
        for (const k of Object.keys(parsed)) {
          if (Array.isArray(parsed[k])) return parsed[k];
        }
        return [];
      }
      // 如果是数组，返回原样
      if (Array.isArray(parsed)) return parsed;
      return [];
    },

    /** 清除已绘制的线路 polyline */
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
        console.warn('clearRoutes failed', e);
      }
    },

    /** 绘制所有线路（从 this.lineInfoLists） */
    drawAllRoutes() {
      if (!this.map || !Array.isArray(this.lineInfoLists)) return;
      this.clearRoutes();
      const BMapGL = window.BMapGL;
      this.lineInfoLists.forEach((line, idx) => {
        const route = line.mapRoute || [];
        if (!route || !route.length) return;
        // route may be array of [lng, lat] or objects {lng, lat} or {lon, lat}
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
        // pick color from preset palette (cycle)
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
          console.warn('add route polyline failed', e);
        }
      });
    },
    /** 渲染自定义标记（修复图标不显示 + 匹配截图标签样式） */
    renderMarkers() {
      if (!this.map) return;
      this.clearMarkers();

      const BMapGL = window.BMapGL;
      this.points.forEach(point => {
        if (!point.coord || point.coord.length !== 2) return;

        // 1. 创建坐标点
        const markerPoint = new BMapGL.Point(point.coord[0], point.coord[1]);
        // 2. 获取对应状态图标路径
        const iconPath = point.icon;

        // ========== 修复：改用Icon类创建自定义图标（解决图片不显示） ==========
        const markerIcon = new BMapGL.Icon(iconPath, 
          new BMapGL.Size(44, 64), { // 图标大小
            anchor: new BMapGL.Size(22, 64), // 锚点（图标底部中点对齐坐标）
            imageSize: new BMapGL.Size(44, 64) // 图片渲染尺寸
          }
        );

        // 3. 创建基础Marker
        const marker = new BMapGL.Marker(markerPoint, {
          icon: markerIcon,
          enableClicking: true
        });

        // 4. 匹配截图的百分比标签样式（红色背景 + 白色文字 + 阴影）
        // if (point.label) {
        //   const labelStyle = `
        //     position: absolute;
        //     top: -28px;
        //     left: 50%;
        //     transform: translateX(-50%);
        //     background: linear-gradient(90deg, #FF3A5A, #FF6B88);
        //     color: #FFFFFF;
        //     font-size: 12px;
        //     font-weight: 600;
        //     padding: 2px 8px;
        //     border-radius: 4px;
        //     text-shadow: 0 0 4px #000000;
        //     white-space: nowrap;
        //     z-index: 999;
        //     box-shadow: 0 0 6px rgba(255, 58, 90, 0.8);
        //   `;
        //   const labelContent = `<div style="${labelStyle}">${point.label}</div>`;
          
        //   // 创建自定义标签
        //   const label = new BMapGL.Label(labelContent, {
        //     position: markerPoint,
        //     offset: new BMapGL.Size(0, -10) // 标签偏移（相对Marker）
        //   });
        //   label.setStyle({ border: 'none', background: 'transparent' }); // 清空默认样式
        //   this.map.addOverlay(label);
        //   this.markers.push(label); // 加入标记列表，方便后续清理
        // }

        // 5. 标记点击事件
        marker.addEventListener('click', () => {
          this.$emit('marker-click', point);
        });

        // 6. 添加到地图
        this.map.addOverlay(marker);
        this.markers.push(marker);
      });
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
  }
.project-map {
  width: 820px;
   border-radius: 30px;
  height: 100%;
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

/* Legend (left-bottom) */
.map-legend {
  position: absolute;
  /* left: 12px; */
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
.map-legend .legend-list {
  display: flex;
  flex-direction: row;
  gap: 6px;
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