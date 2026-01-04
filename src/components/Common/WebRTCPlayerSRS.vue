<template>
  <div class="webrtc-container">
    <video
        ref="videoRef"
        autoplay
        muted
        controls
        playsinline
        class="video-player"
    ></video>

    <div v-if="loading" class="status-overlay">请求流中...</div>
    <div v-if="error" class="status-overlay error">{{ error }}</div>
  </div>
</template>

<script>
export default {
  name: 'WebRTCPlayerSRS',
  // Vue 2 中 props 需定义在配置项中
  props: {
    srsApi: {
      type: String,
      required: true
    },
    streamUrl: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      loading: true,
      error: null,
      peerConnection: null
    };
  },
  mounted() {
    this.startPlay();
  },
  // Vue 2 销毁前的生命周期钩子
  beforeDestroy() {
    this.stopPlay();
  },
  methods: {
    async startPlay() {
      try {
        this.loading = true;
        this.error = null;

        // 1. 创建 RTCPeerConnection
        this.peerConnection = new RTCPeerConnection();

        // 2. 添加收流方向
        this.peerConnection.addTransceiver("video", { direction: "recvonly" });
        this.peerConnection.addTransceiver("audio", { direction: "recvonly" });

        // 3. 监听远程轨道
        this.peerConnection.ontrack = (event) => {
          // Vue 2 中通过 this.$refs 访问元素
          if (this.$refs.videoRef && event.streams[0]) {
            this.$refs.videoRef.srcObject = event.streams[0];
            this.loading = false;
          }
        };

        // 4. 创建 Local Offer
        const offer = await this.peerConnection.createOffer();
        await this.peerConnection.setLocalDescription(offer);

        // 5. 与 SRS API 交换 SDP
        const data = {
          api: this.srsApi,
          streamurl: this.streamUrl,
          sdp: offer.sdp
        };

        const response = await fetch(this.srsApi, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });

        const answer = await response.json();

        if (answer.code !== 0) {
          throw new Error(`SRS 错误码: ${answer.code}`);
        }

        // 6. 设置 Remote Answer
        await this.peerConnection.setRemoteDescription(
            new RTCSessionDescription({ type: 'answer', sdp: answer.sdp })
        );

      } catch (err) {
        console.error('SRS WebRTC Error:', err);
        this.error = '连接媒体服务器失败';
      } finally {
        this.loading = false;
      }
    },
    stopPlay() {
      if (this.peerConnection) {
        this.peerConnection.close();
        this.peerConnection = null;
      }
      if (this.$refs.videoRef) {
        this.$refs.videoRef.srcObject = null;
        // 注意：Vue 2 中 video.load() 推荐放在 srcObject = null 之后
        this.$refs.videoRef.load();
      }
      console.log('WebRTC 已断开，连接已销毁');
    }
  }
};
</script>

<style scoped>
.webrtc-container {
  position: relative;
  width: 100%;
  height: 100%;
  background: #1a1a1a;
  border-radius: 8px;
  overflow: hidden;
}

.video-player {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.status-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #fff;
  padding: 8px 16px;
  background: rgba(0, 0, 0, 0.6);
  pointer-events: none;
  font-size: 14px;
}

.error {
  color: #ff4d4f;
  background: rgba(0, 0, 0, 0.8);
}
</style>
