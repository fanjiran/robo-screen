<template>
  <div class="footer-layout">
  <div class="left">
      <div class="side-panel left-bg">   
        <div class="video-small">
          <div class="side-title">左前视频</div> 
          <div class="video-small-item">
             <WebRTCPlayerSRS
                srsApi="http://10.0.7.39:1985/rtc/v1/play/"
                streamUrl="webrtc://10.0.7.39/live/my_camera"
            />
          </div>
         
          <!-- <img :src="videos[0].src" alt="left1" /> -->
        </div>
        <div class="video-small">
          <div class="side-title">左后视频</div>
          <div class="video-small-item">
            <WebRTCPlayerSRS
                srsApi="http://10.0.7.39:1985/rtc/v1/play/"
                streamUrl="webrtc://10.0.7.39/live/my_camera"
            />
          </div>
          
        </div>
      </div>
    </div>
    <div class="content">
      <div class="content-panel content-bg">
       
        <div class="content-inner">
          <div class="main-video">
            <div class="top-title">正前方视频</div>
            <div class="main-video-item">
              <WebRTCPlayerSRS
                srsApi="http://10.0.7.39:1985/rtc/v1/play/"
                streamUrl="webrtc://10.0.7.39/live/my_camera"
              />
            </div>
            
          </div>
          <div class="main-video">
            <div class="top-title">正后方视频</div>
            <div class="main-video-item">
              <WebRTCPlayerSRS
               srsApi="http://10.0.7.39:1985/rtc/v1/play/"
                streamUrl="webrtc://10.0.7.39/live/my_camera"
            />
            </div>
            
          </div>
        </div>
      </div>
    </div>
    <div class="right">
      <div class="side-panel right-bg">   
        <div class="video-small">
          <div class="video-small-item">
            <WebRTCPlayerSRS
               srsApi="http://10.0.7.39:1985/rtc/v1/play/"
                streamUrl="webrtc://10.0.7.39/live/my_camera"
            />
          </div>
          
          <div class="side-title">右前视频</div>
        </div>
        <div class="video-small">
          <div class="video-small-item">
            <WebRTCPlayerSRS
                srsApi="http://10.0.7.39:1985/rtc/v1/play/"
                streamUrl="webrtc://10.0.7.39/live/my_camera"
            />
          </div>
          <div class="side-title">右后视频</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
  // eslint-disable-next-line no-unused-vars
import WebRTCPlayerSRS from "@/components/Common/WebRTCPlayerSRS.vue";
import {vehicleDevices} from "@/api/work/plan"
export default {
  name: 'homeworkFooter',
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
      ],
      vehicleId:'3',
      zuoqianMainStream:[],
      zuohouMainStream:[],
      zhengqian:[],
      zhenghou:[]
    };
  },
  mounted(){
    // this._vehicleDevices()
    // this.zuoqianMainStream = this._vehicleDevices('5')
    // this.youqianMainStream = this._vehicleDevices('7')
    this.zhengqian = this._vehicleDevices('1')
    // this.zhenghou = this._vehicleDevices('2')
    console.log(this.zuoqianMainStream)
  },
  watch: {
    vehicleId(newVal, oldVal) {
      if (newVal !== oldVal) {
        this._vehicleDevices();
      }
    }
  },
  created(){
      this.$eventBus.$on('data-update', async (data) => {
        // 处理数据
        console.log(data,'data-update');
        if (data.vehicleId) {
          this.vehicleId = data.vehicleId;
        }
      });
    },
  methods:{
    _vehicleDevices(pos) {
      const query = {
        vehicleId:this.vehicleId,
        equipPos:pos
      }
      vehicleDevices(query).then(response => {
        console.log(response)
        return response.data[0]
      });
    },
  }
};
</script>
<style scoped lang="scss">
.footer-layout {
  display: grid;
  grid-template-columns: 460px 1fr 460px;
  gap: 20px;
  height: 100%;
  align-items: start;
  // padding: 18px;
}

.side-panel {
  height: 100%;
  border-radius: 10px;
  
}
.left{
  height: 380px;

}
.right{
  height: 380px;
}

.left-bg {
  background: url("~@/assets/homework/bottom-Aside.png") no-repeat center center;
  background-size: 100% 100%;
}
.right-bg {
  background: url("~@/assets/homework/bottom-Aside.png") no-repeat center center;
  background-size: 100% 100%;
}
.content{
  height: 380px;
  }
.content-bg{
  height: 100%;
  width: 100%;
  background: url("~@/assets/homework/bottom-content.png") no-repeat center center;
  background-size: 100% 100%;
}
.side-title {
  width: 46px;
  height: 140px;
  // position: absolute;
  // left: 12px;
  // top: 14px;
  writing-mode: vertical-rl;
  // transform: rotate(180deg);
  background: url("~@/assets/homework/aside-title.png") no-repeat center center;
  background-size: 100% 100%;
  font-family: Source Han Sans CN;
  font-weight: 400;
  font-size: 22px;
  color: #BEFFF8;
  line-height: 48px;
  text-align: center;
}
.video-small {
  // margin-top: 12px;
  display: flex;
  width: 100%;
  align-items: center;
  justify-items: center;
  padding: 25px 40px 0 36px;
}

.left .video-small-item {
  width: 316px;
  height: 140px;
  object-fit: cover;
  border-radius: 6px;
  display: block;
  box-shadow: 0 6px 12px rgba(0,0,0,0.5);
  border: 1px solid rgba(255,255,255,0.04);
  margin-left: 16px;
}
.right .video-small-item{
  width: 316px;
  height: 140px;
  object-fit: cover;
  border-radius: 6px;
  display: block;
  box-shadow: 0 6px 12px rgba(0,0,0,0.5);
  border: 1px solid rgba(255,255,255,0.04);
  margin-right: 16px;
}


.top-title {
  width: 100%;
  height: 49px;
  line-height: 49px;
  background: url("~@/assets/homework/title.png") no-repeat center;
  background-size: 100% 100%;
  color: #dff8ff;
  text-align: center;
  font-family: Source Han Sans CN;
  font-weight: 400;
  font-size: 24px;
  color: #AFEFE7;
  text-shadow: 7px 4px 8px #003A2A;
}
.content-inner {
  // display: flex;
  // gap: 18px;
  // align-items: center;
  // justify-content: center;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding: 20px 40px;
}
.main-video-item{
  height: 252px;
  width: 100%;
  object-fit: cover;
  display: block;
}


@media (max-width: 1200px) {
  .footer-layout { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 900px) {
  .footer-layout { grid-template-columns: 1fr; }
  .side-panel { padding-left: 16px; padding-right: 16px; }
  .content-inner { flex-direction: column; }
  .main-video { width: 100%; height: 160px; }
}
</style>