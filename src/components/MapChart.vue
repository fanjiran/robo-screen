<template>
  <div class="map-container">
     <div class="map-bg"></div>
    <div ref="mapContainer" class="map-chart"></div>
    <div ref="mapOverlay" class="map-overlay"></div>
  </div>
</template>

<script>
import * as echarts from 'echarts';
import 'echarts/map/js/china.js';
import 'echarts/map/js/world.js';
import makerIcon from '@/assets/images/maker.png';
import {distribution} from '@/api/work/plan'
// makerIcon removed; overlay labels use DOM elements for markers

export default {
  name: 'MapChart',
  props: {
    focusRegion: {
      type: String,
      default: 'china'
    },
    // 如果父组件希望以 prop 控制何时开始序列动画，可传入 playSequence=true
    playSequence: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      chart: null,
      mapReadyEmitted: false,
      bgSize: { w: 860, h: 640 }, // 保持与背景图尺寸一致
      resizeHandler: null,
      bgObserver: null,
      overlayEls: [],
      iconEls: [],
      markers: [
        { name: '上海', coord: [121.4728205282334,  31.230843266675606], value: 5236, symbolSize: [148, 80], labelInIconPos: [55, 14] },
       
        
      ],
    };
  },
  // configuration for sequential highlight/marker animation
  sequenceMode: true,
  sequenceInterval: 520,
  // control sequence animation timers
  created() {
    this._sequenceTimers = [];
    this._sequenceRunning = false;
    this._sequenceSeriesData = [];
    this._distribution()
  },
  watch: {
    focusRegion(newVal) {
      this.chart && this.renderMap(newVal);
    },
    playSequence(newVal) {
      // 父组件通过切换 playSequence 来控制何时开始序列动画
      if (newVal) {
        // 如果地图已经就绪则立即开始，否则等待 mapReadyEmitted（在 renderMap 中设置）
        if (this.mapReadyEmitted) {
          // use markers as default sequence data
          this.startMarkerSequence(this.markers && this.markers.length ? this.markers : []);
        } else {
          // 在地图就绪后再触发（防止时序竞态）
          const off = () => {
            // 小延迟保证渲染完成
            setTimeout(() => {
              this.startMarkerSequence(this.markers && this.markers.length ? this.markers : []);
            }, 500);
            this.$off && this.$off('map-ready-temporary', off);
          };
          // 使用自定义事件桥接（兼容环境）或直接检查 mapReadyEmitted later
          if (this.mapReadyEmitted) off(); else {
            // poll fallback
            const poll = () => {
              if (this.mapReadyEmitted) {
                off();
              } else {
                setTimeout(poll, 80);
              }
            };
            poll();
          }
        }
      } else {
        // 父组件取消播放请求，清理定时器
        this.clearSequenceTimers();
      }
    },
    markers: {
      handler() {
        // this.renderMarkers();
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
    if (this.bgObserver) {
      try { this.bgObserver.disconnect(); } catch(e) { /* ignore */ }
      this.bgObserver = null;
    }
    const containerEl = this.$refs.mapContainer;
    if (containerEl && containerEl._calibHandler) {
      try { containerEl.removeEventListener('click', containerEl._calibHandler); } catch(e) { /* ignore */ }
      delete containerEl._calibHandler;
    }
  },
  methods: {
  _distribution() {
  this.loading = true;
  distribution('1')
    .then(response => {
      console.log("接口原始数据：", response);
      // 容错：确保返回数据是数组，避免遍历报错
      const rawData = Array.isArray(response.data) ? response.data : [];
      
      // 核心：将接口数据转换为ECharts所需格式
      this.markers = rawData.map(item => {
        // 提取接口字段，做容错处理（避免字段缺失导致报错）
        const locationName = item.locationName || '';
        const longitude = item.longitude || 0;
        const latitude = item.latitude || 0;
        const vehicleCount = item.vehicleCount || 0;
        
        // 返回ECharts所需格式的对象
        return {
          name: locationName,
          coord: [longitude, latitude], // 经纬度组成二维数组
          value: vehicleCount,
          symbolSize: [148, 80], // 固定尺寸，与示例一致
          labelInIconPos: [55, 14] // 固定位置，与示例一致
        };
      });
      
      console.log("转换后ECharts可用数据：", this.markers);
    })
    .catch(error => {
      console.error("接口请求失败：", error);
      // 容错：请求失败时赋值空数组，避免后续渲染报错
      this.markers = [];
    })
    .finally(() => {
      this.loading = false;
    });
},
    initMap() {
      const container = this.$refs.mapContainer;
      if (!container) return;
      this.chart = echarts.init(container, null, {
        renderer: 'canvas',
        useDirtyRect: false
      });

      // store resize handler so we can remove it later
      // On window resize only resize the chart and overlays (avoid re-running renderMap which recalculates layout and may cause loops)
      this.resizeHandler = () => {
        if (this.chart) {
          this.chart.resize();
          // update overlays positions after chart resized
          try {
            this.updateOverlayPositions();
          } catch (e) { /* ignore */ }
        }
      };
      window.addEventListener('resize', this.resizeHandler);
      // Observe background/container size changes and trigger resizeChart
      if (window.ResizeObserver) {
        const target = this.$refs.mapBg || this.$refs.mapContainer;
        if (target) {
          this.bgObserver = new ResizeObserver(() => {
            // small debounce: compute background render rect and align chart container to it, then resize chart
            clearTimeout(this._bgResizeTimeout);
            this._bgResizeTimeout = setTimeout(() => {
              const rect = this.computeBgRect();
              if (rect) {
                this.alignChartToBg(rect);
              }
              try { if (this.chart) this.chart.resize(); } catch (e) { /* ignore */ }
              try { if (this.drawBgEdges) this.drawBgEdges(); } catch (e) { /* ignore */ }
            }, 80);
          });
          this.bgObserver.observe(target);
        }
      }
    },
// 动态计算底图实际渲染尺寸（适配任意浏览器窗口大小）
getBgRenderSize() {
  const bgEl = this.$refs.mapBg; // 对应模板中的map-bg元素
  const container = this.$refs.mapContainer;
  if (!bgEl || !container) {
    // 兜底值（与底图原始尺寸一致）
    return { bgRenderW: this.bgSize.w, bgRenderH: this.bgSize.h };
  }

  const containerW = container.clientWidth; // 容器实际宽度（随浏览器变化）
  const containerH = container.clientHeight; // 容器实际高度（随浏览器变化）
  const bgOriginW = this.bgSize.w; // 底图原始宽度（860）
  const bgOriginH = this.bgSize.h; // 底图原始高度（640）

  // 1. 获取map-bg元素的计算样式（解析background-size）
  const computedStyle = window.getComputedStyle(bgEl);
  const bgSizeValue = computedStyle.backgroundSize; // 得到如"contain"、"100% 100%"、"800px 580px"等值
  // const bgPosition = computedStyle.backgroundPosition; // 辅助确认居中对齐

  let bgRenderW, bgRenderH;

  // 2. 处理最常见的background-size: contain（你的代码中使用的是contain）
  if (bgSizeValue === 'contain' || bgSizeValue === 'auto contain') {
    // contain逻辑：保持底图宽高比，完整显示在容器内，不超出
    const scale = Math.min(containerW / bgOriginW, containerH / bgOriginH);
    bgRenderW = bgOriginW * scale;
    bgRenderH = bgOriginH * scale;
  } 
  // 3. 处理百分比格式（如"100% 80%"）
  else if (bgSizeValue.includes('%')) {
    const sizeParts = bgSizeValue.split(' ').filter(Boolean);
    const wPercent = parseFloat(sizeParts[0]) || 100;
    const hPercent = parseFloat(sizeParts[1]) || 100;
    bgRenderW = (containerW * wPercent) / 100;
    bgRenderH = (containerH * hPercent) / 100;
  } 
  // 4. 处理像素格式（如"800px 580px"）
  else if (bgSizeValue.includes('px')) {
    const sizeParts = bgSizeValue.split(' ').filter(Boolean);
    bgRenderW = parseFloat(sizeParts[0]) || bgOriginW;
    bgRenderH = parseFloat(sizeParts[1]) || bgOriginH;
  } 
  // 5. 兜底方案（适配未知格式）
  else {
    bgRenderW = bgOriginW;
    bgRenderH = bgOriginH;
  }

  // 确保尺寸为有效数值，避免异常
  bgRenderW = isNaN(bgRenderW) ? bgOriginW : bgRenderW;
  bgRenderH = isNaN(bgRenderH) ? bgOriginH : bgRenderH;

  return { bgRenderW, bgRenderH, containerW, containerH };
},

    renderMap(region) {
      if (!this.chart) return;

      // 保持背景图比例适配逻辑（更精确：计算背景实际渲染尺寸并基于它来设置 geo.layoutCenter/layoutSize）
    //   const aspectScale = this.bgSize.h / this.bgSize.w;
       const targetAspectScale = 0.76; // 数值越小，地图纵向越扁，南部越不会超出
       const aspectScale = region === 'world' ? 0.72 : targetAspectScale;
      const container = this.$refs.mapContainer;
      const containerW = container ? container.clientWidth : (this.chart ? this.chart.getWidth() : this.bgSize.w);
      const containerH = container ? container.clientHeight : (this.chart ? this.chart.getHeight() : this.bgSize.h);
      // Try to read actual rendered background-size from CSS if available (e.g. "880px 720px" or "100% 100%")
      let bgRenderW = this.bgSize.w * Math.min(containerW / this.bgSize.w, containerH / this.bgSize.h);
      let bgRenderH = this.bgSize.h * Math.min(containerW / this.bgSize.w, containerH / this.bgSize.h);
      try {
        const bgEl = this.$refs.mapBg;
        if (bgEl) {
          const cs = window.getComputedStyle(bgEl).backgroundSize;
          if (cs && typeof cs === 'string') {
            const parts = cs.split(' ');
            if (parts.length >= 2) {
              const pxW = parseFloat(parts[0]);
              const pxH = parseFloat(parts[1]);
              if (!isNaN(pxW) && !isNaN(pxH)) {
                bgRenderW = pxW;
                bgRenderH = pxH;
              } else if (parts[0].endsWith('%') || parts[1].endsWith('%')) {
                const pctW = parseFloat(parts[0]) || 100;
                const pctH = parseFloat(parts[1]) || 100;
                bgRenderW = containerW * (pctW / 100);
                bgRenderH = containerH * (pctH / 100);
              }
            }
          }
        }
      } catch (e) {
        // fallback to computed scale above
      }
      const offsetLeft = (containerW - bgRenderW) / 2;
      const offsetTop = (containerH - bgRenderH) / 2;
      // layoutSize should be the percentage of container taken by the rendered background width
      // const layoutSize = `${(bgRenderW / containerW) * 100}%`;
      const layoutSize = '80%';
      // center of the background image in container coordinates -> layoutCenter percent
      const layoutCenterX = ((offsetLeft + bgRenderW * 0.5) / containerW) * 100;
      const layoutCenterY = ((offsetTop + bgRenderH * 0.5) / containerH) * 100;

      const baseOption = {
        backgroundColor: 'transparent', // 透明，让底层3D背景图显示
        tooltip: { show: true, formatter: '{b}' }, // 可选：hover显示省份名
        title: { show: false }
      };

      const geo = {
        map: region === 'world' ? 'world' : 'china',
        roam: false,
        layoutCenter: [`${layoutCenterX}%`, `${layoutCenterY}%`], // align to background image center
        layoutSize: layoutSize,
        aspectScale: aspectScale,
        zoom: 1.42, // 比原代码稍放大，匹配背景图省份尺寸
        center: [105.8, 34.5], // 微调经纬度，对齐背景图省份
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
        // slightly adjust centre for world map rendering
        geo.layoutCenter = ['50%', '50%'];
      }

      this.chart.setOption({ ...baseOption, geo }, true);

      if (!this.mapReadyEmitted) {
        this.mapReadyEmitted = true;
        this.$emit('map-ready');
      }

      // 渲染 markers（可由 props 提供），在 markers 为空时使用示例数据
      this.renderMarkers();
    },

    // 渲染所有点的入口（根据 sequenceMode 决定是逐个点亮还是一次性渲染）
    // - sequenceMode = true: 等待父组件触发序列动画 startMarkerSequence
    // - sequenceMode = false: 可以直接渲染 overlay 标牌或 scatter 点（一次性展示）
    // renderMarkers() {
    //   if (!this.chart) return;
    //   // 使用 props.markers（优先）或示例数据
    //   const pts = this.markers
    //   // 临时修改
    //   this.startMarkerSequence(pts)
    //   // 如果需要顺序动画（逐个点亮省份并打点），仅在父组件允许（playSequence）时启动
    //   if (this.sequenceMode) {
    //     if (this.playSequence) {
    //       // 防止重复启动
    //       if (!this._sequenceRunning) this.startMarkerSequence(pts);
    //     } else {
    //       // 父组件未允许播放序列：确保地图上没有省份高亮或点位残留
    //       try {
    //         // 清除 echarts 上的 regions/series（防止初始一次性高亮）
    //         this.chart.setOption({ geo: { regions: [] }, series: [] }, false);
    //       } catch (e) { console.warn('clear chart regions/series failed', e); }
    //       // 清除 DOM overlay 标牌
    //       try {
    //         const overlay = this.$refs.mapOverlay;
    //         if (overlay) overlay.innerHTML = '';
    //       } catch (e) { console.warn('clear overlay failed', e); }
    //       this.overlayEls = [];
    //     }
    //     // 无论是否启动，都不要继续执行一次性渲染（避免提前高亮）
    //     return;
    //   }

    //   // 渲染 markers 的行为已移至序列动画 startMarkerSequence 中控制（避免初始化时出现高亮）
    //   // 如果不在序列模式下（sequenceMode === false），这里可以选择一次性渲染标牌/点位。
    //   if (!this.sequenceMode) {
    //     // 一次性渲染：只创建 overlay 标牌（不改变 geo.regions）
    //     // this.renderOverlayMarkers();
    //   } else {
    //     // sequenceMode 下：不进行任何显示，等待父组件通过 playSequence 启动 startMarkerSequence
    //     try {
    //       // 清理可能遗留的 overlays
    //       const overlay = this.$refs.mapOverlay;
    //       if (overlay) overlay.innerHTML = '';
    //       this.overlayEls = [];
    //     } catch (e) {
    //       console.warn('clear overlay in renderMarkers failed', e);
    //     }
    //   }
    // },
    renderMarkers() {
  if (!this.map) return;
  this.clearMarkers();

  const BMapGL = window.BMapGL;

  this.points.forEach(point => {
    if (!point.coord || point.coord.length !== 2) return;

    const markerPoint = new BMapGL.Point(point.coord[0], point.coord[1]);

    /* ---------- 关键：自定义 DOM 覆盖物 ---------- */
    function FloatOverlay(point, icon, label) {
      this._point = point;
      this._icon = icon;
      this._label = label;
    }
    FloatOverlay.prototype = new BMapGL.Overlay();
    FloatOverlay.prototype.initialize = function (map) {
      this._map = map;
      const wrap = document.createElement('div');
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

      // inline animation style because component styles are scoped and won't apply to elements
      // appended directly to the map panes.
      try {
        wrap.style.animation = 'float 2s ease-in-out infinite';
      } catch (e) { /* ignore */ }

      /* 点击事件 */
      wrap.style.cursor = 'pointer';
      wrap.addEventListener('click', () => {
        this._map.dispatchEvent('marker-click', point); // 保持原事件名
      });

      this._dom = wrap;
      map.getPanes().markerPane.appendChild(wrap);
      return wrap;
    };
    FloatOverlay.prototype.draw = function () {
      const pixel = this._map.pointToPixel(this._point);
      this._dom.style.left = pixel.x + 'px';
      this._dom.style.top  = pixel.y + 'px';
    };

    const overlay = new FloatOverlay(
      markerPoint,
      point.icon,
      point.label || ''
    );
    this.map.addOverlay(overlay);
    this.markers.push(overlay);   // 后续 clearMarkers 统一清理
  });
},
    // DOM overlay functions for pixel-accurate labels
    // 说明：overlay（DOM）用于在 ECharts canvas 之上放置可自定义样式的标签，
    // 这些标签通过 updateOverlayPositions() 与地图坐标对齐（底部中心对齐）。
    renderOverlayMarkers() {
      const overlay = this.$refs.mapOverlay;
      if (!overlay || !this.chart) return;
      // clear existing
      overlay.innerHTML = '';
      this.overlayEls = [];
      this.iconEls = [];

      const pts = this.markers

      // 为每个点创建一个 DOM 标签（显示车辆数或名称），并淡入展示
      // 注意：标签的位置随后由 updateOverlayPositions() 计算，使其底部中点对齐到经纬度坐标
      pts.forEach(p => {
        const el = document.createElement('div');
        el.className = 'marker-overlay-item';
        el.textContent = (p.value != null) ? `${p.value}辆` : p.name;
        el.__markerData = p;
        el.style.opacity = '0';
        // avoid inline transform so CSS animations can control transform
        el.style.transition = 'opacity 480ms cubic-bezier(.2,.9,.2,1), transform 480ms cubic-bezier(.2,.9,.2,1)';
        overlay.appendChild(el);
        this.overlayEls.push(el);
        // create a DOM icon overlay so it can animate via CSS (canvas scatter may stay or be hidden)
        try {
          const iconEl = document.createElement('img');
          iconEl.className = 'overlay-icon';
          iconEl.src = makerIcon;
          iconEl.__markerData = p;
          iconEl.style.opacity = '0';
          iconEl.style.transition = 'opacity 480ms cubic-bezier(.2,.9,.2,1), transform 480ms cubic-bezier(.2,.9,.2,1)';
          overlay.appendChild(iconEl);
          this.iconEls.push(iconEl);
          // ensure animation runs even with scoped styles by inlining it
          try { iconEl.style.animation = 'float-up-down 3s ease-in-out infinite'; } catch(e) { /* ignore */ }
        } catch (e) { /* ignore */ }
        // reveal with a small delay to allow transition
        requestAnimationFrame(() => {
          setTimeout(() => {
            el.style.opacity = '1';
            // reveal icon too
            try { const ie = this.iconEls[this.iconEls.length - 1]; if(ie) ie.style.opacity = '1'; } catch(e) { /* ignore */ }
            // inline animation for overlay text so scoped CSS doesn't block it
            try { el.style.animation = 'float-up-down 3s ease-in-out infinite'; } catch(e) { /* ignore */ }
          }, 30);
        });
      });

      this.updateOverlayPositions();
      // enable floating animation for overlay text after positioned
      try {
        this.overlayEls.forEach(el => el.classList.add('float-animation'));
      } catch (e) { /* ignore */ }
    },

    /** 顺序点亮省份并打点动画 */
    startMarkerSequence(pts = []) {
      if (!this.chart) return;
      // 清理之前的定时器与 overlay
      this.clearSequenceTimers();
      this.clearAllOverlays && this.clearAllOverlays();
      // mark running
      this._sequenceRunning = true;
      // reset series data for sequence scatter symbols
      this._sequenceSeriesData = [];
      // remove any existing sequence series from chart
      try { this.chart.setOption({ series: [] }, false); } catch (e) { console.warn('clear series failed', e); }
      const cumulativeRegions = [];
      const overlay = this.$refs.mapOverlay;
      if (!overlay) return;
      overlay.innerHTML = '';
      this.overlayEls = [];
      const interval = this.sequenceInterval || 500;
      // emit start
      try { this.$emit('sequence-started'); } catch (e) { console.warn('emit sequence-started failed', e); }
      pts.forEach((p, idx) => {
        const t = setTimeout(() => {
          // add region highlight for this province
          // try to match province name to registered geo feature name for reliability
          const canonicalName = (this.findFeatureName && this.findFeatureName(p.name)) || p.name;
          cumulativeRegions.push({
            name: canonicalName,
            itemStyle: {
              areaColor: 'rgba(0,200,180,1)',
              borderColor: 'rgba(0,240,230,1)',
              borderWidth: 2,
              shadowColor: 'rgba(0,240,230,1)',
              shadowBlur: 20
            }
          });
          try {
            this.chart.setOption({ geo: { regions: cumulativeRegions } }, false);
          } catch (e) { console.warn('setOption regions failed', e); }

          // create overlay marker element for this point
          const el = document.createElement('div');
          el.className = 'marker-overlay-item';
          el.textContent = (p.value != null) ? `${p.value}辆` : p.name;
          el.__markerData = p;
          el.style.opacity = '1'; // 立即显示，与markicon同步
          overlay.appendChild(el);
          this.overlayEls.push(el);

          // create DOM icon for this sequence point so it can animate (keeps parity with renderOverlayMarkers)
          try {
            const iconEl = document.createElement('img');
            iconEl.className = 'overlay-icon';
            iconEl.src = makerIcon;
            iconEl.__markerData = p;
            iconEl.style.opacity = '0';
            iconEl.style.transition = 'opacity 480ms cubic-bezier(.2,.9,.2,1), transform 480ms cubic-bezier(.2,.9,.2,1)';
            overlay.appendChild(iconEl);
            this.iconEls.push(iconEl);
            try { iconEl.style.animation = 'float-up-down 3s ease-in-out infinite'; } catch(e) { /* ignore */ }
          } catch (e) { /* ignore */ }

          // add scatter symbol to chart with custom icon and value
          try {
            const lng = (Array.isArray(p.coord) ? p.coord[0] : (p.lng ?? p.lon ?? p.longitude));
            const lat = (Array.isArray(p.coord) ? p.coord[1] : (p.lat ?? p.latitude));
            if (Number.isFinite(lng) && Number.isFinite(lat)) {
              const symSize = p.symbolSize || [60, 34];
              this._sequenceSeriesData.push({
                name: p.name,
                value: [lng, lat, p.value ?? 0],
                symbol: 'image://' + makerIcon,
                symbolSize: symSize,
                // symbolOffset 调整图标位置：底部居中对齐坐标
                symbolOffset: this.computeSymbolOffset(symSize)
              });
              // update series on chart incrementally
              // Use effectScatter for ripple effect and scatter for the image icons.
              try {
                const effectData = this._sequenceSeriesData.map(d => ({ name: d.name, value: d.value }));
                this.chart.setOption({
                  series: [
                    {
                      name: 'province-effects',
                      type: 'effectScatter',
                      coordinateSystem: 'geo',
                      showEffectOn: 'render',
                      rippleEffect: {
                        period: 3,
                        scale: 3,
                        brushType: 'stroke'
                      },
                      symbol: 'circle',
                      // move ripple center slightly to the right (pixels)
                      symbolOffset: [3, 0],
                      symbolSize: 20,
                      itemStyle: {
                        color: 'rgba(200,212,49,0.95)',
                        shadowBlur: 12,
                        shadowColor: 'rgba(200,212,49,0.6)'
                      },
                      data: effectData
                    },
                    {
                      name: 'province-points',
                      type: 'scatter',
                      coordinateSystem: 'geo',
                      symbol: 'image://' + makerIcon,
                      symbolSize: [60, 34],
                      label: { show: false },
                      itemStyle: {
                        borderColor: 'rgba(0,240,230,0.95)',
                        borderWidth: 1,
                        shadowBlur: 16,
                        shadowColor: 'rgba(0,240,230,0.6)'
                      },
                      emphasis: {
                        focus: 'series',
                        itemStyle: {
                          borderColor: 'rgba(0,240,230,1)',
                          borderWidth: 2,
                          shadowBlur: 20,
                          shadowColor: 'rgba(0,240,230,1)'
                        }
                      },
                      data: this._sequenceSeriesData
                    }
                  ]
                }, false);
              } catch (err) {
                console.warn('setOption with effectScatter failed', err);
              }
            }
          } catch (err) {
            console.warn('adding sequence scatter failed', err);
          }

          // update positions for new element immediately
          try { this.updateOverlayPositions(); } catch (e) { console.warn('updateOverlayPositions failed', e); }

          // 为新添加的元素添加上下浮动动画
          requestAnimationFrame(() => {
            setTimeout(() => {
              el.classList.add('float-animation');
            }, 50);
          });
        }, idx * interval);
        this._sequenceTimers.push(t);
      });
      // schedule end emit after last item animates in
      try {
        const total = ((pts.length - 1) * interval) + 600;
        const endTimer = setTimeout(() => {
          // mark not running
          this._sequenceRunning = false;
          try { this.$emit('sequence-ended'); } catch (e) { console.warn('emit sequence-ended failed', e); }
          // start icon float animation loop after sequence completes
          try { this.startIconFloatLoop(); } catch (e) { /* ignore */ }
        }, total);
        this._sequenceTimers.push(endTimer);
      } catch (e) { console.warn('scheduling sequence-ended failed', e); }
    },

    clearSequenceTimers() {
      if (Array.isArray(this._sequenceTimers)) {
        this._sequenceTimers.forEach(t => clearTimeout(t));
      }
      this._sequenceTimers = [];
      // stop icon float animation if running
      if (this._iconFloatTimer) {
        clearInterval(this._iconFloatTimer);
        this._iconFloatTimer = null;
      }
    },

    // 计算 symbolOffset，使图标的底部中心对齐到坐标点
    computeSymbolOffset(symbolSize) {
      // symbolSize 可为 number 或 [w,h]
      let h = 0;
      if (Array.isArray(symbolSize)) h = symbolSize[1];
      else if (typeof symbolSize === 'number') h = symbolSize;
      else h = 0;
      // 向上偏移 height/2，使图片底部落在坐标上
      return [0, -(h / 2)];
    },

    // start periodic animation loop to make scatter icons float by updating symbolOffset
    startIconFloatLoop() {
      // clear existing timer
      if (this._iconFloatTimer) {
        clearInterval(this._iconFloatTimer);
        this._iconFloatTimer = null;
      }
      // if no sequence data, nothing to animate
      if (!Array.isArray(this._sequenceSeriesData) || this._sequenceSeriesData.length === 0) return;
      // store base offsets for items
      const baseOffsets = this._sequenceSeriesData.map(item => {
        const symSize = (item && item.symbolSize) || [60, 34];
        return this.computeSymbolOffset(symSize);
      });

      this._iconFloatTimer = setInterval(() => {
        try {
          const t = Date.now() * 0.004; // speed control
          const updated = this._sequenceSeriesData.map((item, idx) => {
            const base = baseOffsets[idx] || [0, 0];
            const floatY = Math.sin(t + idx * 0.6) * 12; // +/-12px (larger float)
            // copy item shallowly and update symbolOffset
            return Object.assign({}, item, {
              symbolOffset: [base[0], base[1] + floatY]
            });
          });
          // update series data without re-rendering everything
          this.chart.setOption({
            series: [{
              name: 'province-points',
              data: updated
            }]
          }, false);
          // also animate DOM overlay icons and labels (if present)
          try {
            const time = t;
            // animate iconEls
            if (Array.isArray(this.iconEls) && this.iconEls.length) {
              this.iconEls.forEach((ie, idx) => {
                try {
                  const fy = Math.sin(time + idx * 0.6) * 12;
                  ie.style.transform = `translateY(${fy}px)`;
                } catch (e) { /* ignore per-item */ }
              });
            }
            // animate overlay text labels
            if (Array.isArray(this.overlayEls) && this.overlayEls.length) {
              this.overlayEls.forEach((te, idx) => {
                try {
                  const fy = Math.sin(time + idx * 0.6) * 12;
                  te.style.transform = `translateY(${fy}px)`;
                } catch (e) { /* ignore per-item */ }
              });
            }
          } catch (e) { /* ignore DOM animate errors */ }
        } catch (e) {
          console.warn('icon float loop update failed', e);
        }
      }, 60); // ~16.7 fps, smoother
    },

    // 尝试根据输入名称在注册的 geoJson features 中找到精确的 feature 名称
    findFeatureName(name) {
      try {
        const mapObj = echarts.getMap('china');
        const features = (mapObj && (mapObj.geoJson || mapObj.geoJSON || mapObj.features || {}).features) || (mapObj && mapObj.features) || null;
        // normalize: try properties.name, properties.adcode, properties.NAME
        if (!features || !Array.isArray(features)) {
          // fallback: if mapObj has geoJson directly being a FeatureCollection
          const g = mapObj && (mapObj.geoJson || mapObj.geoJSON);
          if (g && Array.isArray(g.features)) return features;
          return null;
        }
        const needle = (name || '').replace(/\s|省|市|自治区|壮族|回族|维吾尔/g, '').toLowerCase();
        for (const f of features) {
          if (!f || !f.properties) continue;
          const candidates = [
            f.properties.name,
            f.properties.NAME,
            f.properties.name_chs,
            f.properties.fullname,
            f.properties.adcode
          ].filter(Boolean);
          for (const c of candidates) {
            const cnorm = ('' + c).replace(/\s|省|市|自治区|壮族|回族|维吾尔/g, '').toLowerCase();
            if (cnorm === needle || cnorm.includes(needle) || needle.includes(cnorm)) return f.properties.name || c;
          }
        }
      } catch (e) {
        // ignore
      }
      return null;
    },

    updateOverlayPositions() {
      const overlay = this.$refs.mapOverlay;
      if (!overlay || !this.chart) return;
      // update text overlays
      this.overlayEls.forEach(el => {
        const p = el.__markerData;
        // normalize coord: support [lng,lat] or {lng,lat} or {lon,lat} shapes
        let coord = null;
        if (Array.isArray(p.coord) && p.coord.length >= 2) coord = p.coord;
        else if (p && typeof p === 'object') {
          const lng = p.coord?.[0] ?? p.lng ?? p.lon ?? p.longitude;
          const lat = p.coord?.[1] ?? p.lat ?? p.latitude;
          if (Number.isFinite(lng) && Number.isFinite(lat)) coord = [lng, lat];
        }
        if (!coord) return;
        const pixel = this.chart.convertToPixel({ geoIndex: 0 }, coord);
        if (!pixel || !Array.isArray(pixel)) return;
        const sym = p.symbolSize || [148, 80];
        const w = Array.isArray(sym) ? sym[0] : sym;
        const h = Array.isArray(sym) ? sym[1] : sym;
        // place overlay relative to makerIcon:
        // makerIcon left = pixel[0] - w/2
        // makerIcon top = pixel[1] - h
        // desired label position = makerLeft + offsetX, makerTop + offsetY
        // support per-point `labelInIconPos` or `labelOffset` (array [dx, dy])
        // 计算标签偏移：默认在 makerIcon 的左 60px，向上 30px（较之前上移 10px）
        // const offset = Array.isArray(p.labelInIconPos) ? p.labelInIconPos : (Array.isArray(p.labelOffset) ? p.labelOffset : [60, -20]);
        let offset = Array.isArray(p.labelInIconPos) ? p.labelInIconPos.slice() : (Array.isArray(p.labelOffset) ? p.labelOffset.slice() : [60, -30]);
        // 全局再上移 10px，满足“上-10”的要求
        if (typeof offset[1] === 'number') offset[1] = offset[1] - 5; else offset[1] = -40;
        const makerLeft = pixel[0] - (w / 2);
        const makerTop = pixel[1] - h;
        const left = Math.round(makerLeft + (offset[0] || 0));
        const top = Math.round(makerTop + (offset[1] || 0));
        el.style.position = 'absolute';
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
        el.style.color = '#fff';
        el.style.fontSize = '18px';
        el.style.fontWeight = '700';
        el.style.pointerEvents = 'none';
        el.style.whiteSpace = 'nowrap';
      });
      // update icon overlays (bottom-center align to point)
      try {
        this.iconEls.forEach(el => {
          const p = el.__markerData;
          let coord = null;
          if (Array.isArray(p.coord) && p.coord.length >= 2) coord = p.coord;
          else if (p && typeof p === 'object') {
            const lng = p.coord?.[0] ?? p.lng ?? p.lon ?? p.longitude;
            const lat = p.coord?.[1] ?? p.lat ?? p.latitude;
            if (Number.isFinite(lng) && Number.isFinite(lat)) coord = [lng, lat];
          }
          if (!coord) return;
          const pixel = this.chart.convertToPixel({ geoIndex: 0 }, coord);
          if (!pixel || !Array.isArray(pixel)) return;
          const sym = p.symbolSize || [60, 34];
          const iw = Array.isArray(sym) ? sym[0] : sym;
          const ih = Array.isArray(sym) ? sym[1] : sym;
          const left = Math.round(pixel[0] - (iw / 2));
          const top = Math.round(pixel[1] - ih);
          el.style.position = 'absolute';
          el.style.left = `${left}px`;
          el.style.top = `${top}px`;
        });
      } catch (e) { /* ignore */ }
    },
    // compute actual background rendered rectangle in container coordinates
    computeBgRect() {
      const container = this.$refs.mapContainer;
      const bgEl = this.$refs.mapBg;
      if (!container || !bgEl) return null;
      const containerW = container.clientWidth;
      const containerH = container.clientHeight;
      // default scale (contain)
      const scale = Math.min(containerW / this.bgSize.w, containerH / this.bgSize.h);
      let bgRenderW = this.bgSize.w * scale;
      let bgRenderH = this.bgSize.h * scale;
      // try CSS background-size parsing
      try {
        const cs = window.getComputedStyle(bgEl).backgroundSize;
        if (cs && typeof cs === 'string') {
          const parts = cs.split(' ');
          if (parts.length >= 2) {
            const pxW = parseFloat(parts[0]);
            const pxH = parseFloat(parts[1]);
            if (!isNaN(pxW) && !isNaN(pxH)) {
              bgRenderW = pxW;
              bgRenderH = pxH;
            } else if (parts[0].endsWith('%') || parts[1].endsWith('%')) {
              const pctW = parseFloat(parts[0]) || 100;
              const pctH = parseFloat(parts[1]) || 100;
              bgRenderW = containerW * (pctW / 100);
              bgRenderH = containerH * (pctH / 100);
            }
          }
        }
      } catch (e) { /* ignore */ }
      const offsetLeft = (containerW - bgRenderW) / 2;
      const offsetTop = (containerH - bgRenderH) / 2;
      return { containerW, containerH, bgRenderW, bgRenderH, offsetLeft, offsetTop };
    },

    // align chart container and overlay to the computed background rectangle (use percentages)
    alignChartToBg(rect) {
      if (!rect) return;
      const { containerW, containerH, bgRenderW, bgRenderH, offsetLeft, offsetTop } = rect;
      try {
        const chartContainer = this.$refs.mapContainer;
        if (chartContainer) {
          chartContainer.style.position = 'absolute';
          chartContainer.style.left = `${(offsetLeft / containerW) * 100}%`;
          chartContainer.style.top = `${(offsetTop / containerH) * 100}%`;
          chartContainer.style.width = `${(bgRenderW / containerW) * 100}%`;
          chartContainer.style.height = `${(bgRenderH / containerH) * 100}%`;
          this.chart.resize();
        }
        const overlay = this.$refs.mapOverlay;
        if (overlay) {
          overlay.style.position = 'absolute';
          overlay.style.left = `${(offsetLeft / containerW) * 100}%`;
          overlay.style.top = `${(offsetTop / containerH) * 100}%`;
          overlay.style.width = `${(bgRenderW / containerW) * 100}%`;
          overlay.style.height = `${(bgRenderH / containerH) * 100}%`;
        }
      } catch (e) { /* ignore */ }
    }
    ,
    // Public method to resize chart and re-render overlays; call this after parent/container size changes
    resizeChart() {
      if (!this.chart) return;
      try {
        this.chart.resize();
      } catch (e) {
        // ignore canvas resize errors
      }
      // Recompute map layout and overlays to ensure alignment
      this.renderMap(this.focusRegion);
      // renderMarkers will call updateOverlayPositions internally
      // but call updateOverlayPositions explicitly to be safe
      if (typeof this.updateOverlayPositions === 'function') {
        this.updateOverlayPositions();
      }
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
  /* aspect-ratio: 880 / 640; */
}
.map-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;  /* 自定义宽度 */
  height: 100%;  /* 自定义高度 */
  /* 替换为你的3D纹理地图图片路径 */
  background: url('@/assets/images/du.png') no-repeat center center;
  background-size:contain;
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
  transition: all 0.3s ease;
}

.marker-overlay-item.float-animation {
  animation: float-up-down 3s ease-in-out infinite;
}

@keyframes float-up-down {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-14px);
  }
}


/* 动画：打点图标上下浮动 */
@keyframes float {
  0%   { transform: translate(-50%, 0); }
  50%  { transform: translate(-50%, -14px); }
  100% { transform: translate(-50%, 0); }
}
/* 包裹图标+label 的容器 */
.float-wrap {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: auto;   /* 需要响应点击 */
  transform-origin: center bottom;
  animation: float 2s ease-in-out infinite;
}
/* 图标本身 */
.float-icon {
  width: 44px;
  height: 64px;
  display: block;
}
/* 上方百分比 label（原来红色小条） */
.float-label {
  position: absolute;
  left: 50%;
  bottom: 100%;
  transform: translateX(-50%);
  margin-bottom: 4px;
  background: linear-gradient(90deg, #FF3A5A, #FF6B88);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  white-space: nowrap;
  box-shadow: 0 0 6px rgba(255, 58, 90, 0.8);
}

/* DOM overlay icon (animated) */
.overlay-icon {
  position: absolute;
  width: 60px;
  height: 34px;
  transform: translateZ(0);
  pointer-events: none;
  animation: float-up-down 3s ease-in-out infinite;
}

</style>