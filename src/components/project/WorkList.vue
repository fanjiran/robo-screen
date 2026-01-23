<template>
    <!-- 卡片容器：自适应父容器尺寸 -->
    <div class="mileage-card">
      <!-- 标题栏 -->
      <div class="title-bar">
        <img src="~@/assets/project/bottom-top.png" alt="title-bg" class="title-bg" />
        <div class="title-text">作业排行榜</div>
      </div>
      <!-- 表格滚动容器：自动占满剩余高度 -->
      <div class="table-container">
        <table class="mileage-table">
          <thead>
            <tr>
              <th>排名</th>
              <th>名称</th>
              <th>当日面积</th>
              <th>累计面积（m²）</th>
            </tr>
          </thead>
          <tbody>
            <tr 
              v-for="(item, index) in mileageRankingData" 
              :key="item.index"
              :class="index % 2 === 0 ? 'row-bg-dark' : 'row-bg-light'"
            >
              <td>
                <template v-if="index < 3">
                  <span class="rank-badge-img">
                    <img :src="getRankImg(index+1)" :alt="`rank-${index+1}`" />
                  </span>
                </template>
                <template v-else>
                  <span class="rank-badge badge-default">{{ index+1 }}</span>
                </template>
              </td>
              <td>{{ item.vehicleName }}</td>
              <td>{{ item.area }}</td>
              <td>{{ item.accumulatedArea }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </template>
  
  <script>
  export default {
    name: 'MileageRanking',
    props: {
      mileageRankingData: {
        type: Array,
        default: () => [
          { rank: 1, carNo: 'QX102-7', dailyMileage: '19849 公里', totalMileage: '19849 公里' },
          { rank: 2, carNo: 'QX102-7', dailyMileage: '19849 公里', totalMileage: '19849 公里' },
          { rank: 3, carNo: 'QX102-7', dailyMileage: '19849 公里', totalMileage: '19849 公里' },
          { rank: 4, carNo: 'QX102-7', dailyMileage: '19849 公里', totalMileage: '19849 公里' },
          { rank: 5, carNo: 'QX102-7', dailyMileage: '19849 公里', totalMileage: '19849 公里' }
        ]
      }
    },
    methods: {
      getRankBadgeClass(rank) {
        switch (rank) {
          case 1: return 'badge-first';
          case 2: return 'badge-second';
          case 3: return 'badge-third';
          default: return 'badge-default';
        }
      }
      ,
      getRankImg(rank) {
        try {
          if (rank === 1) return require('@/assets/project/11.svg');
          if (rank === 2) return require('@/assets/project/13.svg');
          if (rank === 3) return require('@/assets/project/12.svg');
        } catch (e) {
          // fallback to empty string if require fails
          return '';
        }
        return '';
      }
    }
  };
  </script>
  
  <style scoped>
  /* 卡片容器：自适应父容器，垂直弹性布局 */
  .mileage-card {
    width: 100%;
    height: 100%; /* 继承父容器高度 */
    background: url('@/assets/project/work-list-bg.png') no-repeat center center;
    background-size: 100% 100%; /* 背景随容器自适应 */
    box-sizing: border-box;
    padding: 0 26px;
    display: flex;
    flex-direction: column; /* 垂直分布标题+表格 */
  }
  
  /* 标题栏：固定高度 */
  .title-bar {
    position: relative;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 8px; /* 与表格区的间距 */
  }
  .title-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.98;
    pointer-events: none;
  }
  .title-text {
    position: relative;
    z-index: 2;
    font-size: 20px;
    font-weight: 700;
    color: #fff;
    letter-spacing: 2px;
    text-shadow: 0 2px 8px rgba(0,0,0,0.6);
  }
  
  /* 表格滚动容器：占满剩余高度，超出滚动 */
  .table-container {
    flex: 1; /* 自动填充卡片剩余高度 */
    overflow-y: auto; /* 垂直滚动（仅内容超出时显示） */
    scrollbar-width: thin; /* 兼容Firefox */
  }
  
  /* 自定义滚动条（匹配科技风） */
  .table-container::-webkit-scrollbar {
    width: 8px;
  }
  .table-container::-webkit-scrollbar-track {
    background: #0B4645;
    border-radius: 4px;
  }
  .table-container::-webkit-scrollbar-thumb {
    background: #093635;
    border-radius: 4px;
    border: 1px solid #0B4645;
  }
  
  /* 表格样式 */
  .mileage-table {
    width: 100%;
    border-collapse: collapse;
    color: #BFFEF1;
    font-size: 14px;
  }
  
  /* 表头固定（滚动时不跟随） */
  .mileage-table thead th {
    position: sticky;
    top: 0; /* 吸附到容器顶部 */
    height: 30px;
    line-height: 30px;
    text-align: center;
    z-index: 1;
  }
  
  /* 表格行样式 */
  .mileage-table tr {
    height: 30px;
    line-height: 30px;
  }
  
  /* 交替行背景 */
  .row-bg-dark {
    background-color: #093635;
  }
  .row-bg-light {
    background-color: #0B4645;
  }
  
  /* 单元格样式 */
  .mileage-table td {
    text-align: center;
    border-bottom: 1px solid #0B4645;
  }
  
  /* 排名徽章 */
  .rank-badge {
    display: inline-block;
    width: 22px;
    height: 22px;
    line-height: 22px;
    border-radius: 50%;
    color: #FFF;
    font-size: 12px;
    text-align: center;
  }
  .rank-badge-img img {
    width: 22px;
    height: 22px;
    display: inline-block;
    vertical-align: middle;
  }
  /* legacy badge classes removed (using inline images now) */
  .badge-default { background-color: #666; }
  </style>