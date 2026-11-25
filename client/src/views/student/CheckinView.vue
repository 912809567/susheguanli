<template>
  <div v-loading="loading" class="checkin-page">
    <div v-if="userStore.isNewStudent" class="surface-card">
      <el-empty description="请先在「宿舍」页面完成宿舍绑定后再打卡" />
    </div>

    <template v-else>
      <div class="tab-switch">
        <el-segmented v-model="activeType" :options="typeOptions" block @change="loadTabData" />
      </div>

      <!-- 居中打卡大按钮 -->
      <div class="surface-card punch-card">
        <div
          class="punch-btn"
          :class="{ disabled: isTodayDone || submitting, [activeType]: true }"
          @click="handleCheckin"
        >
          <div class="punch-title">
            {{ submitting ? '打卡中...' : isTodayDone ? doneLabel : actionLabel }}
          </div>
          <div class="punch-time">{{ nowTime }}</div>
          <div class="punch-date">{{ todayDate }}</div>
        </div>
        <div class="punch-hint">{{ hintText }}</div>
      </div>

      <!-- 个人近期打卡记录 -->
      <div class="surface-card section-card">
        <div class="section-head">
          <span>我的近期记录</span>
          <el-select v-model="days" size="small" style="width: 110px" @change="loadTabData">
            <el-option :value="7" label="近 7 天" />
            <el-option :value="14" label="近 14 天" />
            <el-option :value="30" label="近 30 天" />
          </el-select>
        </div>

        <div v-if="myRecords.length" class="record-pills">
          <div v-for="r in myRecords" :key="`${r.date}-${r.id}`" class="record-row">
            <span class="r-date">{{ r.date }}</span>
            <el-tag :type="r.time ? 'success' : 'info'" size="small">
              {{ r.time ? `${r.time} 已打卡` : '未打卡' }}
            </el-tag>
          </div>
        </div>
        <el-empty v-else description="暂无记录" :image-size="60" />
      </div>

      <!-- 宿舍趋势图或打扫历史 -->
      <div v-if="activeType !== 'clean'" class="surface-card section-card">
        <div class="section-head">
          <span>{{ activeType === 'getup' ? '宿舍早起率趋势对比' : '宿舍早归率趋势对比' }}</span>
        </div>
        <EChartBox :option="lineOption" height="240px" />
      </div>

      <div v-else class="surface-card section-card">
        <div class="section-head">
          <span>宿舍打扫历史</span>
        </div>
        <el-table :data="roomCleanRecords" size="small" stripe>
          <el-table-column prop="userName" label="打扫成员" />
          <el-table-column prop="date" label="日期" />
          <el-table-column prop="time" label="时间" />
        </el-table>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import type { EChartsOption } from 'echarts'
import { useUserStore } from '@/stores/user'
import EChartBox from '@/components/EChartBox.vue'
import {
  addRecordApi,
  getLineChartDataApi,
  getRoomRecordsApi,
  getUserRecordsApi
} from '@/api'
import type { RecordRow, RecordType } from '@/types'

const route = useRoute()
const userStore = useUserStore()

const typeOptions = [
  { label: '起床打卡', value: 'getup' },
  { label: '归宿打卡', value: 'back' },
  { label: '打扫打卡', value: 'clean' }
]

const initTab = String(route.query.tab || 'getup')
const activeType = ref<RecordType>(
  initTab === 'back' || initTab === 'clean' ? initTab : 'getup'
)
const days = ref(7)
const loading = ref(false)
const submitting = ref(false)
const myRecords = ref<RecordRow[]>([])
const roomCleanRecords = ref<RecordRow[]>([])
const lineData = ref<{ columns: string[]; rows: Record<string, any>[] }>({ columns: [], rows: [] })

const nowTime = ref(dayjs().format('HH:mm:ss'))
const todayDate = computed(() => dayjs().format('YYYY-MM-DD'))
let timer: number | undefined

const isTodayDone = computed(() => {
  if (activeType.value === 'clean') {
    return roomCleanRecords.value.some(r => r.date === todayDate.value)
  }
  return Boolean(myRecords.value.length && myRecords.value[0].date === todayDate.value && myRecords.value[0].time)
})

const actionLabel = computed(() => {
  if (activeType.value === 'back') return '归宿打卡'
  if (activeType.value === 'clean') return '打扫打卡'
  return '起床打卡'
})

const doneLabel = computed(() => (activeType.value === 'clean' ? '今日已打扫' : '今日已打卡'))

const hintText = computed(() => {
  if (activeType.value === 'getup') return '05:00 后开放打卡 · 08:00 前打卡计为早起达标'
  if (activeType.value === 'back') return '19:00 至次日 04:59 开放打卡 · 22:00 前计为早归达标'
  return '全天开放 · 每间宿舍每日记一次卫生打扫'
})

const lineOption = computed<EChartsOption>(() => {
  const cols = lineData.value.columns || []
  const rows = lineData.value.rows || []
  const members = cols.slice(1)
  return {
    color: ['#981a44', '#c99736', '#1f8a70', '#416788', '#7c65a9'],
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, type: 'scroll' },
    grid: { top: 20, left: 12, right: 12, bottom: 34, containLabel: true },
    xAxis: { type: 'category', data: rows.map(r => r['周期']) },
    yAxis: {
      type: 'value',
      max: 100,
      axisLabel: { formatter: '{value}%' }
    },
    series: members.map(name => ({
      name,
      type: 'line',
      smooth: true,
      data: rows.map(r => Math.round((Number(r[name]) || 0) * 100))
    }))
  }
})

async function loadTabData() {
  if (userStore.isNewStudent || !userStore.user || !userStore.room) return
  loading.value = true
  try {
    const userRecPromise = getUserRecordsApi({
      type: activeType.value,
      userId: userStore.user.id,
      days: days.value
    })
    if (activeType.value === 'clean') {
      const [uRes, rRes] = await Promise.all([
        userRecPromise,
        getRoomRecordsApi({ type: 'clean', roomId: userStore.room.id, days: days.value })
      ])
      myRecords.value = uRes.data.records || []
      roomCleanRecords.value = rRes.data.records || []
    } else {
      const [uRes, cRes] = await Promise.all([
        userRecPromise,
        getLineChartDataApi({ type: activeType.value, roomId: userStore.room.id })
      ])
      myRecords.value = uRes.data.records || []
      lineData.value = cRes.data.charData || { columns: [], rows: [] }
    }
  } finally {
    loading.value = false
  }
}

async function handleCheckin() {
  if (isTodayDone.value || submitting.value) return
  const hour = dayjs().hour()
  if (activeType.value === 'getup' && hour < 5) {
    ElMessage.warning('时间还太早，05:00 后开放起床打卡')
    return
  }
  if (activeType.value === 'back' && hour >= 5 && hour < 19) {
    ElMessage.warning('时间还太早，19:00 后开放归宿打卡')
    return
  }
  submitting.value = true
  try {
    await addRecordApi(activeType.value)
    ElMessage.success(`${actionLabel.value}成功！`)
    await loadTabData()
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  timer = window.setInterval(() => {
    nowTime.value = dayjs().format('HH:mm:ss')
  }, 1000)
  loadTabData()
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<style lang="scss" scoped>
.tab-switch {
  margin-bottom: 14px;
}

.punch-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 28px 18px 22px;
  margin-bottom: 14px;
}

.punch-btn {
  width: 176px;
  height: 176px;
  border-radius: 50%;
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  box-shadow: 0 18px 36px rgba(152, 26, 68, 0.26);

  &.getup {
    background: linear-gradient(135deg, #981a44, #d44d73);
  }

  &.back {
    background: linear-gradient(135deg, #233142, #465f7e);
    box-shadow: 0 18px 36px rgba(35, 49, 66, 0.28);
  }

  &.clean {
    background: linear-gradient(135deg, #1f8a70, #34b192);
    box-shadow: 0 18px 36px rgba(31, 138, 112, 0.26);
  }

  &:hover:not(.disabled) {
    transform: scale(1.04);
  }

  &.disabled {
    background: linear-gradient(135deg, #97a1b0, #778292) !important;
    box-shadow: none;
    cursor: not-allowed;
  }
}

.punch-title {
  font-size: 22px;
  font-weight: 800;
}

.punch-time {
  margin-top: 8px;
  font-size: 18px;
  font-variant-numeric: tabular-nums;
  opacity: 0.95;
}

.punch-date {
  margin-top: 4px;
  font-size: 12px;
  opacity: 0.82;
}

.punch-hint {
  margin-top: 16px;
  font-size: 12px;
  color: #697586;
  text-align: center;
}

.section-card {
  margin-bottom: 14px;
  padding: 18px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 15px;
  font-weight: 700;
}

.record-pills {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.record-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f8f6f7;
  font-size: 13px;
}
</style>
