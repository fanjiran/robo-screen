<template>
  <div>
    <div class="video-card1" v-if="videos.length > 1">
      <!-- <h3 class="video-title">{{ title }}</h3> -->
       <div class="title-bar">
          <img src="@/assets/images/right_top.png" alt="标题-bg" class="title-bg" />
          <div class="title-text">{{ title }}</div>
      </div>
      <div class="video-content">
        <!-- 多视频布局 -->
        <div class="video-grid">
          <div v-for="(video, index) in videos" :key="index" class="video-item">
            <WebRTCPlayerSRS
                srsApi="http://10.0.7.39:1985/rtc/v1/play/"
                streamUrl="webrtc://10.0.7.39/live/my_camera"
            />
            <div class="video-desc">{{ video.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <div class="video-card2" v-else-if="videos.length === 1" >
       <div class="title-bar">
          <img src="@/assets/images/right_top.png" alt="标题-bg" class="title-bg" />
          <div class="title-text">{{ title }}</div>
      </div>
      <div class="video-content">
        <!-- 单视频布局 -->
        <div class="single-video">
          <div  class="video-img" v-if="title ==='作业视频'">
            <WebRTCPlayerSRS
                srsApi="http://10.0.7.39:1985/rtc/v1/play/"
                streamUrl="webrtc://10.0.7.39/live/my_camera"
            />
          </div>
          <div class="video-img" v-if="title ==='作业监控'">
            <HomeWorking></HomeWorking>
          </div>
        </div>
      </div>
    </div>
  </div>

</template>

<script>
// eslint-disable-next-line no-unused-vars
import WebRTCPlayerSRS from "@/components/Common/WebRTCPlayerSRS.vue";
import HomeWorking from '@/components/homework/HomeWorking.vue';
export default {
  components: {
    WebRTCPlayerSRS,
    HomeWorking
  },
  props: {
    title: { type: String, required: true },
    videos: {
      type: Array,
      required: true,
      default: () => []
    }
  }
};
</script>

<style scoped>
.video-card1 {
  /* 填满父格子（父格子由 footer-grid 固定为 500x278） */
  /* width: 100%;
  height: 100%; */
  width: 500px;
  height: 278px;
  display: flex;
  flex-direction: column;
  background: url(@/assets/images/bottom-left.png) no-repeat center;
  background-size: 100% 100%;
  box-sizing: border-box;
  padding: 0 12px;
}

.title-bar{
    position:relative;
    height:48px;
    display:flex;
    align-items:center;
    justify-content:center;
    margin-top:14px;
}
.title-bg{
    position:absolute;
    left:0;
    right:0;
    top:0;
    bottom:0;
    width:100%;
    height:100%;
    object-fit:cover;
    opacity:0.98;
    pointer-events:none;
}
.title-text{
    position:relative;
    z-index:2;
    font-size:20px;
    font-weight:700;
    color:#fff;
    text-align:center;
    letter-spacing:2px;
    text-shadow:0 2px 8px rgba(0,0,0,0.6);
}
/* .video-title {
  margin: 0 0 0.8vw 0;
  font-size: 1.3vw;
  min-font-size: 12px;
  color: #00FFE0;
  flex-shrink: 0;
} */

.video-content {
  /* flex: 1; */
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.video-grid {
  display: flex;
  justify-content: space-around;
  width: 100%;
  height: 100%;
  align-items: center;
}

.video-item {
  text-align: center;
}
.video-card1 .video-grid .video-img {
  /* 左侧面板的缩略视频尺寸（与设计图左侧两张小视频比例一致） */
  width: 200px;
  height: 150px;
  object-fit: cover;
  border: 0.08vw solid #00FFE0;
  border-radius: 0.3vw;
}

.video-card2 {
  /* 填满父格子，单视频面板（中间或右侧） */
  width: 100%;
  height: 278px;
  display: flex;
  flex-direction: column;
  background: url(@/assets/images/bottom-center.png) no-repeat center;
  background-size: 100% 100%;
  box-sizing: border-box;
  padding: 0 12px;
}
.single-video {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height:100%; /* 减去 title-bar 高度与 margin-top，确保视频区垂直居中 */
}

.video-img {
  object-fit: cover;
}
.video-card2 .video-grid .video-img,
.single-video .video-img {
  /* 中间/右侧单视频尺寸 */
  width: 320px;
  height: 200px;
  border: 0.08vw solid #00FFE0;
  border-radius: 0.3vw;
}

.video-desc {
  /* margin: 0.4vw 0 0 0; */
  font-family: Microsoft YaHei;
  font-weight: 400;
  font-size: 14px;
  color: #FFFFFF;
  /* line-height: 23px; */
}
</style>
