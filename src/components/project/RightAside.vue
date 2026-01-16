<template>
    <div class="right-aside">
        <div class="title-bar">
            <img src="@/assets/images/bottom-title.png" alt="标题-bg" class="title-bg" />
            <div class="title-text">作业任务</div>
        </div>
        <div class="work-cards">
            <div class="work-cards-content">
                <div class="hex-card">
                    <div class="num">{{ missionSummaryData.totalTask }}</div>
                    <div class="label">总任务数</div>
                </div>

                <div class="hex-card center">
                    <img src="@/assets/images/work-num.png" alt="作业量图标" />
                    <div class="label">作业量</div>
                </div>

                <div class="hex-card">
                    <div class="num">{{ missionSummaryData.completedTask }}</div>
                    <div class="label">完成任务数</div>
                </div>
            </div>
        </div>
        <div class="card customer-card">
            <div class="card-content">
                <div class="icon-circle">
                    <img src="@/assets/project/xialu1.png" alt="客户图标" />
                </div>
                <div class="customer-info">
                    <div class="label">线路数</div>
                </div>
                <div class="customer-info">
                    <div class="value">{{ missionSummaryData.routeCount }} <span>条</span></div>
                </div>
            </div>
        </div>

        <div class="card1 customer-card">
            <div class="card-content">
                <div class="icon-circle">
                    <img src="@/assets/project/总里程.png" alt="客户图标" />
                </div>
                <div class="customer-info">
                    <div class="label">计划作业面积</div>
                </div>
                <div class="customer-info">
                    <div class="value">{{ missionSummaryData.plannedArea }} <span>m²</span></div>
                </div>
            </div>
        </div>
        <div class="card2 customer-card">
            <div class="card-content">
                <div class="icon-circle">
                    <img src="@/assets/project/已完成总里程.png" alt="客户图标" />
                </div>
                <div class="customer-info">
                    <div class="label">已完成面积</div>
                </div>
                <div class="customer-info">
                    <div class="value">{{ missionSummaryData.completedArea }} <span>m²</span></div>
                </div>
            </div>
        </div>

        
    </div>
</template>
<script>
    // import * as echarts from 'echarts';
    export default {
        name: 'RightAside',
        props: {
            missionSummaryData:{
                typeof:Object,
                default:{}
            }
        },
        data() {
            return {
               
            };
        },
        computed: {
          
           
        },
        mounted() {
           
        },
        beforeUnmount() {
           
        },
        watch: {
            
        },
        methods: {
            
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
    background:url(@/assets/project/xianlu.png) no-repeat center;
    background-size: 100% 100%;
}
.card1{
    display:flex;
    align-items:center;
    gap:12px;
    width: 100%;
    height: 90px;
    background:url(@/assets/project/作业里程.png) no-repeat center;
    background-size: 100% 100%;
}
.card2{
    display:flex;
    align-items:center;
    gap:12px;
    width: 100%;
    height: 90px;
    background:url(@/assets/project/xianlu.png) no-repeat center;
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
    color: #FFCC00;
}
.customer-info .value span{
    font-size: 16px;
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