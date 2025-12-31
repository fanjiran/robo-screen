/**
 * API使用示例
 * 展示如何在实际组件中使用接口
 */

import { getBigScreenData, getStatisticsData, getMapData, getChartData } from '@/api'

// 在Vue组件中使用示例
export default {
  data() {
    return {
      screenData: null,
      statisticsData: null,
      mapData: null,
      chartData: null,
      loading: false
    }
  },
  
  methods: {
    // 示例1：获取大屏数据
    async fetchBigScreenData() {
      try {
        this.loading = true
        const res = await getBigScreenData({
          type: 'overview',
          date: '2024-01-01'
        })
        // 若依返回格式：{ code: 200, msg: '', data: {} }
        if (res.code === 200) {
          this.screenData = res.data
        }
      } catch (error) {
        console.error('获取大屏数据失败:', error)
        // 错误已在request拦截器中统一处理
      } finally {
        this.loading = false
      }
    },
    
    // 示例2：获取统计数据
    async fetchStatisticsData() {
      try {
        const res = await getStatisticsData({
          region: 'jiangsu',
          year: 2024
        })
        if (res.code === 200) {
          this.statisticsData = res.data
        }
      } catch (error) {
        console.error('获取统计数据失败:', error)
      }
    },
    
    // 示例3：获取地图数据
    async fetchMapData() {
      try {
        const res = await getMapData({
          level: 'province',
          region: 'china'
        })
        if (res.code === 200) {
          this.mapData = res.data
        }
      } catch (error) {
        console.error('获取地图数据失败:', error)
      }
    },
    
    // 示例4：POST请求获取图表数据
    async fetchChartData() {
      try {
        const res = await getChartData({
          chartType: 'bar',
          dateRange: {
            start: '2024-01-01',
            end: '2024-12-31'
          }
        })
        if (res.code === 200) {
          this.chartData = res.data
        }
      } catch (error) {
        console.error('获取图表数据失败:', error)
      }
    },
    
    // 示例5：在mounted中调用
    async initData() {
      // 并行请求多个接口
      await Promise.all([
        this.fetchBigScreenData(),
        this.fetchStatisticsData(),
        this.fetchMapData()
      ])
    }
  },
  
  mounted() {
    // 组件挂载后获取数据
    this.initData()
  }
}

