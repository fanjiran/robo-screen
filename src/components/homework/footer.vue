<template>
  <div class="project-video-panel">
    
  </div>
</template>

<script>
export default {
  name: 'homeworkFooter',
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
};
</script>
<style scoped lang="scss">

</style>