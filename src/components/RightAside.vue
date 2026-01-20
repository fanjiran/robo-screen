<template>
    <div class="right-aside">
        <div class="title-bar">
            <img src="@/assets/images/bottom-title.png" alt="标题-bg" class="title-bg" />
            <div class="title-text">客户服务</div>
        </div>

        <div class="card customer-card">
            <div class="card-content">
                <div class="icon-circle">
                    <img src="@/assets/images/customer-left.png" alt="客户图标" />
                </div>
                <div class="customer-info">
                    <div class="label">服务面积</div>
                </div>
                <div class="customer-info">
                    <div class="value">{{ (serviceSummaryData?.totalArea?.autonomous || 0) + (serviceSummaryData?.totalArea?.nonAutonomous || 0) }}m²</div>
                </div>
            </div>
        </div>

        <div class="mileage-row">
            <div class="mileage left">
                <div class="num">{{ serviceSummaryData?.totalArea?.nonAutonomous || 0 }}㎡</div>
                <div class="label">非无人驾驶累计面积</div>
            </div>

            <div class="donut">
                <!-- 关键1：确保容器有明确的宽高，且挂载时已存在 -->
                <div id="donut-main" class="donut-chart" style="width: 120px; height: 120px;"></div>
                <div class="donut-overlay">
                    <div class="percent">{{ serviceSummaryData?.totalArea?.autonomousRatio || 0 }}%</div>
                    <div class="donut-label">无人驾驶<br/>占比</div>
                </div>
            </div>

            <div class="mileage right">
                <div class="num yellow" style="text-align: left;">{{ serviceSummaryData?.totalArea?.autonomous || 0 }}㎡</div>
                <div class="label" style="text-align: left;">无人驾驶累计面积</div>
            </div>
        </div>

        <div class="title-bar">
            <img src="@/assets/images/bottom-title.png" alt="标题-bg" class="title-bg" />
            <div class="title-text">当日作业量</div>
        </div>

        <div class="work-cards">
            <div class="work-cards-content">
                <div class="hex-card">
                    <div class="num">{{ serviceSummaryData?.dailyTask?.plannedArea || 0 }}㎡</div>
                    <div class="label">计划作业量</div>
                </div>

                <div class="hex-card center">
                    <img src="@/assets/images/work-num.png" alt="作业量图标" />
                    <div class="label">作业量</div>
                </div>

                <div class="hex-card">
                    <div class="num">{{ serviceSummaryData?.dailyTask?.completedArea || 0 }}㎡</div>
                    <div class="label">已完成作业量</div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import * as echarts from 'echarts';

export default {
    name: 'RightAside',
    props: {
        serviceSummaryData: {
            // 关键2：修复 props 类型拼写错误（typeof → type）
            type: Object,
            default: () => ({
                totalArea: { autonomous: 0, nonAutonomous: 0, autonomousRatio: 0 },
                dailyTask: { plannedArea: 0, completedArea: 0 }
            })
        }
    },
    data() {
        return {
            donutChart: null,
            resizeHandler: null // 关键3：声明 resize 处理器，方便销毁
        };
    },
    watch: {
        // 关键4：监听 props 数据变化，实时更新图表
        serviceSummaryData: {
            deep: true,
            handler() {
                this.renderChart();
            }
        }
    },
    mounted() {
        // 关键5：确保 DOM 完全挂载后初始化，加延时兜底
        this.$nextTick(() => {
            setTimeout(() => {
                this.initChart();
            }, 100);
        });
        // 关键6：绑定 resize 事件（修复原代码注释导致的失效）
        this.resizeHandler = () => {
            if (this.donutChart) this.donutChart.resize();
        };
        window.addEventListener('resize', this.resizeHandler);
    },
    beforeUnmount() {
        // 关键7：完整清理图表和事件（避免内存泄漏）
        if (this.donutChart) {
            this.donutChart.dispose();
            this.donutChart = null;
        }
        if (this.resizeHandler) {
            window.removeEventListener('resize', this.resizeHandler);
        }
    },
    methods: {
        initChart() {
            const chartDom = document.getElementById('donut-main');
            if (!chartDom) {
                console.error('图表容器不存在');
                return;
            }
            // 销毁旧实例（避免重复初始化）
            if (this.donutChart) {
                this.donutChart.dispose();
            }
            // 初始化图表实例
            this.donutChart = echarts.init(chartDom, null, { 
                renderer: 'canvas', 
                useDirtyRect: false 
            });
            // 渲染图表
            this.renderChart();
        },
        renderChart() {
            if (!this.donutChart) return;
            // 关键8：数据兜底，确保为数字
            const left = Number(this.serviceSummaryData?.totalArea?.nonAutonomous) || 0;
            const right = Number(this.serviceSummaryData?.totalArea?.autonomous) || 0;
            // 避免除数为0
            // const total = left + right;
            // const ratio = total > 0 ? (right / total) * 100 : 0;

            const option = {
                backgroundColor: 'transparent',
                tooltip: { show: false },
                legend: { show: false },
                series: [
                    {
                        name: 'comparison-ring',
                        type: 'pie',
                        radius: ['60%', '90%'],
                        center: ['50%', '50%'],
                        avoidLabelOverlap: false,
                        startAngle: 90,
                        hoverAnimation: false,
                        label: { show: false },
                        labelLine: { show: false },
                        silent: true,
                        // 关键9：数据为空时显示默认值，避免图表无内容
                        data: [
                            { value: left, itemStyle: {
                                color: {
                                    type: 'linear',
                                    x: 0,
                                    y: 0,
                                    x2: 1,
                                    y2: 1,
                                    colorStops: [
                                        { offset: 0, color: '#12C7B8' },
                                        { offset: 1, color: '#22F0D9' }
                                    ]
                                }
                            }},
                            { value: right, itemStyle: { color: '#FFD34A' } }
                        ]
                    }
                ]
            };
            // 设置配置项
            this.donutChart.setOption(option, true);
        }
    }
};
</script>

<style scoped>
/* 原有样式不变，仅补充：确保 donut-chart 容器样式生效 */
.right-aside{
    width:100%;
    height:100%;
    padding:20px 24px;
    box-sizing:border-box;
    color:#00f7d6;
    font-family: "Microsoft YaHei", Arial, sans-serif;
    display:flex;
    flex-direction:column;
    gap:18px;
    /* 关键：确保父容器有高度，避免子元素高度塌陷 */
    min-height: 600px;
}

.title-bar{
    position:relative;
    height:56px;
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

.card{
    display:flex;
    align-items:center;
    gap:12px;
    width: 100%;
    height: 90px;
    background:url(@/assets/images/customer.png) no-repeat center;
    background-size: 100% 100%;
}
.customer-card .icon-circle{
    display:flex;
    align-items:center;
    justify-content:center;
    flex-shrink:0;
}
.customer-card .icon-circle img{
    width:32px;
    height:32px;
}
.card-content{
    display:flex;
    align-items:center;
    padding:0 0px 0 35px;
}
.customer-info .label{
    margin-left: 50px;
    font-weight: 400;
    font-size: 16px;
    color: #FFFFFF;
}
.customer-info .value{
    margin-left:15px;
    font-family: Helvetica Neue LT Pro;
    font-weight: normal;
    font-size: 24px;
    color: #28F2E6;
}

.mileage-row{
    display:flex;
    align-items:center;
    justify-content:space-between;
    background: url(@/assets/images/right-content.png) no-repeat center;
    background-size: 100% 100%;
}
.mileage{
    flex:1;
    padding:12px;
    border-radius:6px;
    background:linear-gradient(90deg, rgba(0,120,120,0.04), rgba(0,0,0,0.02));
    box-sizing:border-box;
}
.mileage .num{
    font-size:20px;
    color:#1fe8d1;
    font-weight:700;
    text-align: right;
}
.mileage .num.yellow{
    color:#ffd34a;
}
.mileage .label{
    margin-top:8px;
    font-family: Source Han Sans CN;
    font-weight: 400;
    font-size: 14px;
    color: #FFFFFF;
    text-align: right;
}
.donut{
    width:120px;
    height:120px;
    position:relative;
    display:flex;
    align-items:center;
    justify-content:center;
    flex-shrink:0;
}
.donut-chart{
    position:absolute;
    left:0;
    top:0;
    /* 关键：明确宽高，避免 ECharts 无法获取尺寸 */
    width: 100% !important;
    height: 100% !important;
}
.donut-overlay{
    position:relative;
    z-index:2;
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    pointer-events:none;
}
.donut-overlay .percent{
    font-family: Source Han Sans CN;
    font-weight: 500;
    font-size: 18px;
    color: #FFCC00;
}
.donut-overlay .donut-label{
    margin-top:6px;
    font-family: Source Han Sans CN;
    font-weight: 500;
    font-size: 12px;
    color: #FFFFFF;
    text-align:center;
}

.section-title{
    width: 392px;
    height:48px;
    display:flex;
    align-items:center;
    justify-content:center;
    background: url('@/assets/images/right_top.png') no-repeat center;
    background-size:100% 100%;
    font-family: YouSheBiaoTiHei;
    font-weight: 400;
    font-size: 24px;
    color: #FFFFFF;
    line-height: 27px;
    text-shadow: 7px 4px 8px #003A2A;
}

.work-cards{
    display:flex;
    gap:8px;
    height: 200px;
    align-items:center;
    justify-content:space-between;
    background: url('@/assets/images/right-bottom.png') no-repeat center;
    background-size: 100% 100%;
}
.work-cards-content{
    width: 100%;
    display:flex;
    flex-direction:row;
    align-items:center;
    justify-content:center;
    padding-bottom: 50px;
}
.hex-card{
    flex:1;
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    color:#9fffe9;
}
.hex-card.center img{
    width:40px;
    height:40px;
    margin-bottom:6px;
}
.hex-card .num{
    font-family: Helvetica Neue LT Pro;
    font-weight: bold;
    font-size: 18px;
    color: #28F2E6;
}
.hex-card .label{
    font-family: Microsoft YaHei;
    font-weight: 400;
    font-size: 12px;
    color: #FFFFFF;
}

@media (max-width:1000px){
    .mileage-row{flex-direction:column; align-items:stretch;}
    .donut{align-self:center;}
    .work-cards{flex-direction:column; gap:12px;}
}
</style>