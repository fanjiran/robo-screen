<template>
  <div class="project-map" ref="mapContainer"></div>
</template>

<script>
import redIcon from '@/assets/project/hong.png';
import blueIcon from '@/assets/project/lan.png';
import greenIcon from '@/assets/project/lv.png';
import defaultIcon from '@/assets/project/marker.png';

const AMAP_KEY = '2xn0lRsm9D9UUl6AzO6l7xoszeLdvql1';

export default {
  name: 'ProjectMap',
  props: {
    points: {
      type: Array,
      default: () => []
    },
    center: {
      type: Array,
      default: () => [116.397428, 39.90923]
    },
    zoom: {
      type: Number,
      default: 10
    }
  },
  data() {
    return {
      amap: null,
      markers: []
    };
  },
  mounted() {
    this.initAMap();
  },
  beforeUnmount() {
    try {
      if (this.amap) {
        this.amap.destroy();
        this.amap = null;
      }
    } catch (e) {
      console.warn(e);
    }
    this.clearMarkers();
    window.removeEventListener('resize', this.onResize);
  },
  watch: {
    points: {
      handler() { this.renderMarkers(); },
      deep: true
    }
  },
  methods: {
    async loadAMapScript() {
      if (window.AMap) return;
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = `https://webapi.amap.com/maps?v=2.0&key=${AMAP_KEY}`;
        s.onload = resolve;
        s.onerror = () => reject(new Error('AMap load failed'));
        document.head.appendChild(s);
      });
    },
    async initAMap() {
      try {
        await this.loadAMapScript();
      } catch (err) {
        console.warn('AMap failed to load', err);
        return;
      }
      const AMap = window.AMap;
      this.amap = new AMap.Map(this.$refs.mapContainer, {
        center: this.center,
        zoom: this.zoom,
        viewMode: '2D'
      });
      this.renderMarkers();
      window.addEventListener('resize', this.onResize);
    },
    onResize() {
      if (this.amap) {
        this.amap.setZoom(this.amap.getZoom());
      }
    },
    clearMarkers() {
      if (!this.markers || !this.markers.length) return;
      this.markers.forEach(m => {
        try { m.setMap(null); } catch (e) { /* noop */ }
      });
      this.markers = [];
    },
    getIconByStatus(status) {
      if (!status) return defaultIcon;
      const s = String(status).toLowerCase();
      if (s === 'online' || s === 'green') return greenIcon;
      if (s === 'working' || s === 'blue') return blueIcon;
      if (s === 'offline' || s === 'red') return redIcon;
      return defaultIcon;
    },
    renderMarkers() {
      if (!this.amap) return;
      this.clearMarkers();
      const AMap = window.AMap;
      this.points.forEach(p => {
        const iconPath = this.getIconByStatus(p.status);
        const w = 48, h = 48;
        const content = `
          <div style="position:relative;width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center;">
            <img src="${iconPath}" style="width:${w}px;height:${h}px;display:block;" />
            ${p.label ? `<div style="position:absolute;top:${h + 4}px;left:50%;transform:translateX(-50%);color:#bffef1;font-size:12px;">${p.label}</div>` : ''}
          </div>
        `;
        const marker = new AMap.Marker({
          position: p.coord,
          content,
          anchor: 'center'
        });
        marker.on('click', () => this.$emit('marker-click', p));
        marker.setMap(this.amap);
        this.markers.push(marker);
      });
    }
  }
};
</script>

<style scoped>
.project-map {
  width: 100%;
  height: 100%;
  min-height: 480px;
  background: transparent;
  position: relative;
}
.custom-marker img {
  pointer-events: none;
  -webkit-user-drag: none;
}
.marker-label {
  pointer-events: none;
  text-shadow: 0 2px 6px rgba(0,0,0,0.6);
}
</style>


