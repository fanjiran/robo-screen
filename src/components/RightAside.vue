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
                    <div class="value">999000000m²</div>
                </div>
            </div>
            
        </div>

        <div class="mileage-row">
            <div class="mileage left">
                <div class="num">1000000Km</div>
                <div class="label">行驶累计里程</div>
            </div>

            <div class="donut">
                <div id="donut-main" class="donut-chart"></div>
                <div class="donut-overlay">
                    <div class="percent">40%</div>
                    <div class="donut-label">无人驾驶<br/>占比</div>
                </div>
            </div>

            <div class="mileage right">
                <div class="num yellow" style="text-align: left;">400000Km</div>
                <div class="label" style="text-align: left;">无人驾驶累计里程</div>
            </div>
        </div>

       <div class="title-bar">
            <img src="@/assets/images/bottom-title.png" alt="标题-bg" class="title-bg" />
            <div class="title-text">当日作业量</div>
        </div>

        <div class="work-cards">
            <div class="work-cards-content">
                <div class="hex-card">
                    <div class="num">800000</div>
                    <div class="label">计划作业量</div>
                </div>

                <div class="hex-card center">
                    <img src="@/assets/images/work-num.png" alt="作业量图标" />
                    <div class="label">作业量</div>
                </div>

                <div class="hex-card">
                    <div class="num">400000</div>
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
            leftValue: {
                type: Number,
                default: 1000000
            },
            rightValue: {
                type: Number,
                default: 400000
            }
        },
        data() {
            return {
                donutChart: null
            };
        },
        computed: {
            // 右侧（黄色）占比百分数，四舍五入
            rightPercent() {
                const left = Number(this.leftValue) || 0;
                const right = Number(this.rightValue) || 0;
                const total = left + right;
                if (total === 0) return 0;
                return Math.round((right / total) * 100);
            }
        },
        mounted() {
            this.initChart();
        },
        beforeUnmount() {
            // 清理图表与事件
            if (this.donutChart) {
                window.removeEventListener('resize', this.resizeHandler);
                this.donutChart.dispose();
                this.donutChart = null;
            }
        },
        watch: {
            leftValue() {
                this.updateChart();
            },
            rightValue() {
                this.updateChart();
            }
        },
        methods: {
            initChart() {
                const chartDom = document.getElementById('donut-main');
                if (!chartDom) return;

                // 初始化 echarts 实例（透明背景）
                const myChart = echarts.init(chartDom, null, { renderer: 'canvas', useDirtyRect: false });
                this.donutChart = myChart;

                this.renderChart();

                // 处理 resize
                this.resizeHandler = () => {
                    if (this.donutChart) this.donutChart.resize();
                };
                window.addEventListener('resize', this.resizeHandler);
            },
            renderChart() {
                if (!this.donutChart) return;
                const left = Number(this.leftValue) || 0;
                const right = Number(this.rightValue) || 0;

                const option = {
                    backgroundColor: 'transparent',
                    tooltip: { show: false },
                    legend: { show: false },
                    series: [
                        // 主环：左侧蓝色，右侧黄色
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
                            data: [
                                {
                                    value: left,
                                    itemStyle: {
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
                                    }
                                },
                                {
                                    value: right,
                                    itemStyle: {
                                        color: '#FFD34A'
                                    }
                                }
                            ]
                        },
                        // 外层细环：高亮右侧黄色段，左侧为暗轨道
                        // {
                        //     name: 'accent-ring',
                        //     type: 'pie',
                        //     radius: ['78%', '84%'],
                        //     center: ['50%', '50%'],
                        //     startAngle: 90,
                        //     hoverAnimation: false,
                        //     label: { show: false },
                        //     labelLine: { show: false },
                        //     silent: true,
                        //     data: [
                        //         {
                        //             value: left,
                        //             itemStyle: {
                        //                 color: 'rgba(255,255,255,0.06)'
                        //             }
                        //         },
                        //         {
                        //             value: right,
                        //             itemStyle: {
                        //                 color: '#FFD34A'
                        //             }
                        //         }
                        //     ]
                        // }
                    ]
                };

                this.donutChart.setOption(option, true);

                // 更新覆盖层百分比
                const overlayPercentEl = document.querySelector('.donut-overlay .percent');
                if (overlayPercentEl) {
                    overlayPercentEl.innerText = `${this.rightPercent}%`;
                }
            },
            updateChart() {
                // 在数据变化时重新渲染
                this.renderChart();
            }
        }
    };
</script>
<style scoped>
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
    /* gap:30px; */
    padding:0 29px;
}
.customer-info .label{
    margin-left: 35px;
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
    width:100%;
    height:100%;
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
    /* min-height:110px; */
    /* background: linear-gradient(180deg, rgba(0,255,204,0.02), rgba(0,255,204,0.01));
    border:1px solid rgba(0,255,204,0.06); */
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    /* padding:12px; */
    /* border-radius:8px; */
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

/* small responsive tweaks */
@media (max-width:1000px){
    .mileage-row{flex-direction:column; align-items:stretch;}
    .donut{align-self:center;}
    .work-cards{flex-direction:column; gap:12px;}
}
</style>