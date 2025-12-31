<template>
  <div class="map-container">
    <div class="map-bg"></div>
    <div ref="mapContainer" class="map-chart"></div>
    <div ref="mapOverlay" class="map-overlay" />
  </div>
</template>

<script>
import * as echarts from 'echarts';
import 'echarts/map/js/china.js';
import 'echarts/map/js/world.js';
import makerIcon from '@/assets/images/maker.png';

export default {
  name: 'MapChart',
  props: {
    focusRegion: {
      type: String,
      default: 'china'
    },
    markers: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      chart: null,
      mapReadyEmitted: false,
      bgSize: { w: 860, h: 640 }, // 保持与背景图尺寸一致
      resizeHandler: null,
      overlayEls: []
    };
  },
  watch: {
    focusRegion(newVal) {
      this.chart && this.renderMap(newVal);
    },
    markers: {
      handler() {
        this.renderMarkers();
      },
      deep: true
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.initMap();
      this.renderMap(this.focusRegion);
    });
  },
    beforeUnmount() {
    if (this.chart) {
      this.chart.dispose();
      this.chart = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  },
  methods: {
    initMap() {
      const container = this.$refs.mapContainer;
      if (!container) return;
      this.chart = echarts.init(container, null, {
        renderer: 'canvas',
        useDirtyRect: false
      });

      // store resize handler so we can remove it later
      this.resizeHandler = () => {
        if (this.chart) {
          this.chart.resize();
          this.renderMap(this.focusRegion);
        }
      };
      window.addEventListener('resize', this.resizeHandler);
    },

    renderMap(region) {
      if (!this.chart) return;

      // 保持背景图比例适配逻辑
      const aspectScale = this.bgSize.h / this.bgSize.w;
      const container = this.$refs.mapContainer;
      const containerW = container.clientWidth;
      const containerH = container.clientHeight;
      const containerRatio = containerW / containerH;
      const bgRatio = this.bgSize.w / this.bgSize.h;
      let layoutSize = '95%';
      if (containerRatio > bgRatio) {
        layoutSize = `${(containerH / this.bgSize.h) * 95}%`;
      } else {
        layoutSize = `${(containerW / this.bgSize.w) * 95}%`;
      }

      const baseOption = {
        backgroundColor: 'transparent', // 透明，让底层3D背景图显示
        tooltip: { show: true, formatter: '{b}' }, // 可选：hover显示省份名
        title: { show: false }
      };

      const geo = {
        map: region === 'world' ? 'world' : 'china',
        roam: false,
        layoutCenter: ['50%', '50%'], // 与背景图居中对齐
        layoutSize: layoutSize,
        aspectScale: aspectScale,
        // 核心：微调缩放+中心，让ECharts边框与背景图省份边界对齐
        zoom: 1.12, // 比原代码稍放大，匹配背景图省份尺寸
        center: [103.6, 36.7], // 微调经纬度，对齐背景图省份
        itemStyle: {
          areaColor: 'transparent', // 完全透明，显示背景图纹理
          borderColor: 'rgba(0, 240, 230, 1)', // 与背景图发光色一致
          borderWidth: 2, // 加粗边框，增强视觉
          shadowColor: 'rgba(0, 240, 230, 0.6)', // 发光阴影色
          shadowBlur: 15, // 增大阴影模糊，模拟示例的发光效果
          shadowOffsetX: 0,
          shadowOffsetY: 0
        },
        emphasis: {
          itemStyle: {
            areaColor: 'rgba(0, 240, 230, 0.15)' // hover时轻微高亮，不遮挡背景
          }
        },
        label: { show: false }
      };

      if (region === 'world') {
        geo.aspectScale = 0.72;
        geo.layoutCenter = ['50%', '48%'];
      }

      this.chart.setOption({ ...baseOption, geo }, true);

      if (!this.mapReadyEmitted) {
        this.mapReadyEmitted = true;
        this.$emit('map-ready');
      }

      // 渲染 markers（可由 props 提供），在 markers 为空时使用示例数据
      this.renderMarkers();
    },

    renderMarkers() {
      if (!this.chart) return;
      const symbolUrl = 'image://' + makerIcon;

      // 使用 props.markers（优先）或示例数据
      const pts = (this.markers && this.markers.length) ? this.markers : [
        { name: '江苏', coord: [118.78, 32.04], value: 5236 },
        { name: '河北', coord: [114.48, 38.03], value: 2236 }
      ];

      // 生成 geo.regions 用于加深高亮带点的省份
      const regions = pts.map(p => ({
        name: p.name,
        itemStyle: {
          areaColor: 'rgba(0,200,180,1)', // 加深的省份色
          borderColor: 'rgba(0,240,230,1)',
          borderWidth: 2,
          shadowColor: 'rgba(0,240,230,1)',
          shadowBlur: 20
        }
      }));

      // 根据车辆数选择图标大小：值大使用更大的横向图标（设计要求 148x80 / 80x40）
      const scatterData = pts.map(p => {
        // const symbolSize = p.symbolSize ? p.symbolSize : (p.value && p.value > 4000 ? [148, 80] : [80, 40]);
        const symbolSize =[148, 80]
        return {
          name: p.name,
          value: [p.coord[0], p.coord[1], p.value],
          symbol: symbolUrl,
          symbolSize: symbolSize
        };
      });

      const seriesOption = [
        {
          name: 'province-points',
          type: 'scatter',
          coordinateSystem: 'geo',
          symbol: symbolUrl,
          // hide echarts label; we'll render DOM overlay for pixel-accurate placement
          label: { show: false },
          emphasis: { label: { show: false } },
          itemStyle: {
            borderColor: 'rgba(0,240,230,0.95)',
            borderWidth: 1,
            shadowBlur: 16,
            shadowColor: 'rgba(0,240,230,0.6)'
          },
          data: scatterData
        }
      ];

      // 更新 geo 的 regions 和 series（不重置整个图），保持其他设置
      this.chart.setOption({
        geo: { regions },
        series: seriesOption
      }, false);
      // render DOM overlay labels after chart updated
      this.renderOverlayMarkers();
    }
,
    // DOM overlay functions for pixel-accurate labels
    renderOverlayMarkers() {
      const overlay = this.$refs.mapOverlay;
      if (!overlay || !this.chart) return;
      // clear existing
      overlay.innerHTML = '';
      this.overlayEls = [];

      const pts = (this.markers && this.markers.length) ? this.markers : [
        { name: '江苏', coord: [118.78, 32.04], value: 5236, symbolSize: [148, 80] },
        { name: '河北', coord: [114.48, 38.03], value: 2236, symbolSize: [148, 80] }
      ];

      pts.forEach(p => {
        const el = document.createElement('div');
        el.className = 'marker-overlay-item';
        el.textContent = (p.value != null) ? `${p.value}辆` : p.name;
        el.__markerData = p;
        overlay.appendChild(el);
        this.overlayEls.push(el);
      });

      this.updateOverlayPositions();
    },

    updateOverlayPositions() {
      const overlay = this.$refs.mapOverlay;
      if (!overlay || !this.chart) return;
      this.overlayEls.forEach(el => {
        const p = el.__markerData;
        const pixel = this.chart.convertToPixel({ geoIndex: 0 }, p.coord);
        if (!pixel) return;
        const sym = p.symbolSize || [148, 80];
        const w = Array.isArray(sym) ? sym[0] : sym;
        const h = Array.isArray(sym) ? sym[1] : sym;
        const topLeftX = pixel[0] - (w / 2);
        const topLeftY = pixel[1] - (h / 2);
        // place inside icon at left:100px, top:50px
        const left = Math.round(topLeftX + 55);
        const top = Math.round(topLeftY + 10);
        el.style.position = 'absolute';
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
        el.style.color = '#fff';
        el.style.fontSize = '18px';
        el.style.fontWeight = '700';
        el.style.pointerEvents = 'none';
        el.style.whiteSpace = 'nowrap';
      });
    }
  }
};
</script>

<style scoped>
.map-container {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  position: relative;
  border-radius: 6px;
  overflow: hidden;
  aspect-ratio: 860 / 640;
}
.map-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  /* 替换为你的3D纹理地图图片路径 */
  background: url('@/assets/images/地图.png') no-repeat center center;
  background-size: contain;
  z-index: 1;
  pointer-events: none;
}
.map-chart {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
}
.map-overlay {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 3;
  pointer-events: none;
}
.marker-overlay-item {
  position: absolute;
  transform: translateY(0);
  pointer-events: none;
  text-shadow: 0 2px 6px rgba(0,0,0,0.6);
}
</style>