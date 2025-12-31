<template>
  <div class="stat-card">
    <h3 class="stat-title">{{ title }}</h3>
    <div class="stat-content">
      <!-- 核心统计（圆形展示） -->
      <div v-if="type === 'core'" class="core-stat">
        <div v-for="(item, index) in stats" :key="index" class="stat-circle" :class="{ 'main-circle': index === 1 }">
          <p>{{ item.label }}</p>
          <span class="count-num">{{ item.value }}</span>
          <p v-if="item.unit">{{ item.unit }}</p>
        </div>
      </div>

      <!-- 列表型统计（设备/服务） -->
      <div v-else-if="type === 'list'" class="stat-list">
        <div v-for="(item, index) in stats" :key="index" class="stat-item fade-in">
          <i class="icon">{{ item.icon }}</i>
          <p>{{ item.label }}</p>
          <span>{{ item.value }}</span>
        </div>
      </div>

      <!-- 工作统计（数值型） -->
      <div v-else-if="type === 'work'" class="work-stat">
        <div v-for="(item, index) in stats" :key="index" class="work-item flash">
          <p>{{ item.label }}</p>
          <span>{{ item.value }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    title: { type: String, required: true },
    stats: { type: Array, required: true },
    type: { 
      type: String, 
      default: 'list',
      validator: (v) => ['core', 'list', 'work'].includes(v)
    }
  },
  mounted() {
    this.animateCount();
  },
  methods: {
    animateCount() {
      const nums = this.$el.querySelectorAll('.count-num');
      nums.forEach(num => {
        const target = parseInt(num.innerText.replace(/,/g, ''));
        if (isNaN(target)) return;
        
        let current = 0;
        const step = target / 30;
        const timer = setInterval(() => {
          current += step;
          num.innerText = Math.min(Math.floor(current), target).toLocaleString();
          if (current >= target) clearInterval(timer);
        }, 30);
      });
    }
  }
};
</script>

<style scoped>
.stat-card {
  background: rgba(0, 46, 44, 0.8);
  border: 2px solid #00FFE0;
  border-radius: 8px;
  padding: 15px;
  box-shadow: 0 0 10px rgba(0, 255, 224, 0.5);
  flex-shrink: 0;
}

.stat-title {
  margin: 0 0 15px 0;
  font-size: 16px;
  color: #00FFE0;
  text-align: center;
}

/* 核心统计样式 */
.core-stat {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.stat-circle {
  width: 80px;
  height: 80px;
  border: 2px solid #00FFE0;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  font-size: 12px;
}

.main-circle {
  width: 100px;
  height: 100px;
  background: rgba(0, 255, 224, 0.1);
  box-shadow: 0 0 15px #00FFE0;
}

.count-num {
  font-size: 18px;
  font-weight: bold;
  color: #00FFE0;
  margin: 5px 0;
}

/* 列表型统计样式 */
.stat-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.stat-item {
  border: 1px solid #00FFE0;
  border-radius: 4px;
  padding: 8px;
  text-align: center;
  transition: transform 0.3s;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-item:hover {
  transform: scale(1.05);
  box-shadow: 0 0 8px #00FFE0;
}

.icon {
  font-size: 20px;
  margin-bottom: 5px;
}

.stat-item span {
  color: #FFD700;
  font-weight: bold;
  margin-top: 5px;
}

/* 工作统计样式 */
.work-stat {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.work-item {
  flex: 1;
  text-align: center;
  border: 1px solid #00FFE0;
  padding: 10px 5px;
  border-radius: 4px;
}

.work-item span {
  color: #FFD700;
  font-weight: bold;
  display: block;
  margin-top: 5px;
  font-size: 16px;
}

/* 动画复用 */
.fade-in {
  animation: fadeIn 0.8s ease-in-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.flash {
  animation: flash 3s infinite alternate;
}

@keyframes flash {
  from { color: #fff; }
  to { color: #00FFE0; text-shadow: 0 0 8px #00FFE0; }
}
</style>