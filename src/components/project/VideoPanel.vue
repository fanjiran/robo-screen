<template>
  <div class="project-video-panel">
    <div class="title-bar">
      <img src="~@/assets/project/bottom-top.png" alt="title-bg" class="title-bg" />
      <div class="title-text">{{ title }}</div>
    </div>

    <div class="video-body">
      <div class="video-grid">
        <div
          v-for="(v, i) in videos"
          :key="i"
          class="video-cell"
          @click="$emit('play', v)"
          role="button"
          tabindex="0"
        >
          <WebRTCPlayerSRS
              srsApi="http://10.0.7.39:1985/rtc/v1/play/"
              streamUrl="webrtc://10.0.7.39/live/my_camera"
          />
<!--          <div class="thumb" :style="{ backgroundImage: `url(${v.src})` }">-->
<!--            <div class="play-circle" />-->
<!--          </div>-->
          <div class="video-caption">{{ v.name }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
// eslint-disable-next-line no-unused-vars
import WebRTCPlayerSRS from "@/components/Common/WebRTCPlayerSRS.vue";
import {projectDevices} from "@/api/work/plan"
export default {
  name: 'ProjectVideoPanel',
  components: {
    WebRTCPlayerSRS
  },
  props: {
    title: { type: String, default: '作业监控' },
    // videos: { type: Array, default: () => [] }
  },
  data() {
    return {
      map: null,
      videos: [
        { src: 'https://placehold.co/150x80?text=充电加水桩', name: '充电加水桩视频' },
        { src: 'https://placehold.co/150x80?text=泊车位', name: '泊车位视频' },
        { src: 'https://placehold.co/150x80?text=泊车位', name: '泊车位视频' }
      ]
    };
  },
  mounted(){
    this._projectDevices()
  },
  methods:{
    _projectDevices() {
      projectDevices(1).then(response => {
        console.log(response)
      });
    },
  }
};
</script>

<style scoped lang="scss">
.project-video-panel {
  // width: 820px;
  flex: 1;
  height: 278px;
  box-sizing: border-box;
  background-image: url('~@/assets/project/vedio-bg.png');
  background-repeat: no-repeat;
  background-size: 100% 100%;
  padding: 10px 18px;
  display: flex;
  flex-direction: column;
}

.project-video-panel .title-bar {
  position: relative;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 6px;
}
.project-video-panel .title-bg {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.98;
  pointer-events: none;
}
.project-video-panel .title-text {
  position: relative;
  z-index: 2;
  font-size: 16px;
  font-weight: 700;
  color: #dffefe;
  letter-spacing: 4px;
}

.video-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.video-grid {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  box-sizing: border-box;
}
.video-cell {
  width: calc((100% - 48px) / 3);
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  outline: none;
}
.thumb {
  width: 100%;
  height: 140px;
  border-radius: 6px;
  background-size: cover;
  background-position: center;
  position: relative;
  box-shadow: 0 6px 18px rgba(0,0,0,0.35);
  overflow: hidden;
}
.play-circle {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(0,255,220,0.14);
  border: 2px solid rgba(0,255,220,0.28);
  display: flex;
  align-items: center;
  justify-content: center;
}
.play-circle::after {
  content: '';
  display: block;
  width: 0;
  height: 0;
  border-left: 12px solid #bffef1;
  border-top: 8px solid transparent;
  border-bottom: 8px solid transparent;
}
.thumb:hover .play-circle {
  transform: translate(-50%, -50%) scale(1.08);
  transition: transform 180ms ease;
}
.video-caption {
  margin-top: 12px;
  font-family: Microsoft YaHei;
  font-size: 14px;
  color: #cdefea;
  text-align: center;
}
</style>

