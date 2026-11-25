<template>
  <section v-loading="loading" class="data-screen" element-loading-background="rgba(20, 29, 43, 0.55)">
    <div class="screen-header">
      <div class="title-block">
        <div class="screen-kicker">
          <span class="live-dot" :class="{ online: wsConnected }" />
          <span>{{ wsConnected ? 'WebSocket 实时推流已连接' : '实时连接重试中...' }} · 缓存聚合</span>
        </div>
        <h2>数据可视化大屏</h2>
      </div>
      <div class="screen-meta">
        <el-button size="small" class="sim-btn" :loading="simulating" @click="triggerSimulate">
          <el-icon><Promotion /></el-icon> 模拟门禁刷卡
        </el-button>
        <el-button
          size="small"
          class="ghost-btn"
          :class="{ active: autoPlay }"
          @click="toggleAutoPlay"
        >
          {{ autoPlay ? '停止人流回放' : '自动回放' }}
        </el-button>
        <el-radio-group v-model="trendDays" size="small" class="screen-radios" @change="fetchData">
          <el-radio-button :value="7">近 7 天</el-radio-button>
          <el-radio-button :value="14">近 14 天</el-radio-button>
        </el-radio-group>
        <el-button size="small" class="ghost-btn" @click="fetchData">
          <el-icon><Refresh /></el-icon> 刷新
        </el-button>
        <el-button v-if="!standalone" size="small" class="ghost-btn" @click="openFullScreen">
          <el-icon><FullScreen /></el-icon> 全屏
        </el-button>
        <span class="meta-pill">{{ screenData?.building.name || '当前宿舍楼' }} · 截至 {{ screenData?.latestDate || '--' }}</span>
      </div>
    </div>

    <!-- 实时门禁刷卡推送条 -->
    <div v-if="latestGateEvent" class="live-ticker">
      <span class="ticker-tag">实时闸机</span>
      <span class="ticker-text">
        <strong>{{ latestGateEvent.time }}</strong>
        {{ latestGateEvent.buildingName }} {{ latestGateEvent.roomNumber }} 室 ·
        <strong>{{ latestGateEvent.studentName }}</strong>
        {{ latestGateEvent.actionLabel }}
      </span>
      <el-tag
        :type="latestGateEvent.statusTag.includes('预警') || latestGateEvent.statusTag.includes('偏晚') ? 'danger' : 'success'"
        size="small"
        effect="dark"
      >
        {{ latestGateEvent.statusTag }}
      </el-tag>
    </div>

    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-label">早起记录</div>
        <div class="metric-value">{{ screenData?.counts.getup ?? 0 }}</div>
        <div class="metric-desc">近 30 天达标率 {{ formatPct(screenData?.rates.getupEarlyRate) }}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">归宿记录</div>
        <div class="metric-value">{{ screenData?.counts.back ?? 0 }}</div>
        <div class="metric-desc">近 30 天早归率 {{ formatPct(screenData?.rates.backEarlyRate) }}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">打扫记录</div>
        <div class="metric-value">{{ screenData?.counts.clean ?? 0 }}</div>
        <div class="metric-desc">卫生参与度 {{ formatPct(screenData?.rates.cleanRate) }}</div>
      </div>
      <div class="metric-card clickable" @click="riskDialogVisible = true">
        <div class="metric-label">作息预警学生</div>
        <div class="metric-value">{{ screenData?.totalFocusCount ?? 0 }}</div>
        <div class="metric-desc">基于 30 天画像 · 点击查看明细</div>
      </div>
    </div>

    <div class="chart-grid">
      <div class="chart-panel">
        <div class="panel-header">
          <div class="panel-title">近 {{ trendDays }} 天记录趋势</div>
        </div>
        <div class="panel-body">
          <EChartBox :option="trendOption" height="256px" />
        </div>
      </div>

      <div class="chart-panel">
        <div class="panel-header">
          <div class="panel-title">作息达标率（近 30 天）</div>
        </div>
        <div class="panel-body">
          <EChartBox :option="rateOption" height="256px" />
        </div>
      </div>

      <div class="chart-panel">
        <div class="panel-header">
          <div class="panel-title">{{ ringMode === 'profile' ? '作息画像分布' : '记录类型占比' }}</div>
          <el-radio-group v-model="ringMode" size="small" class="compact-switch">
            <el-radio-button value="profile">画像</el-radio-button>
            <el-radio-button value="record">记录</el-radio-button>
          </el-radio-group>
        </div>
        <div class="panel-body">
          <EChartBox :option="ringOption" height="256px" />
        </div>
      </div>

      <div class="chart-panel">
        <div class="panel-header">
          <div class="panel-title">作息风险预警（近 30 天）</div>
          <el-button
            v-if="focusStudents.length"
            link
            type="primary"
            @click="riskDialogVisible = true"
          >
            查看全部 ({{ screenData?.totalFocusCount ?? 0 }})
          </el-button>
        </div>
        <div class="panel-body focus-body">
          <div v-if="focusStudents.length" class="focus-list">
            <div
              v-for="student in focusStudents.slice(0, 4)"
              :key="student.userId"
              class="focus-item"
              @click="gotoStudent(student.userId)"
            >
              <div class="focus-left">
                <div class="focus-name">
                  <strong>{{ student.name }}</strong>
                  <span class="room-tag">{{ student.roomNumber }} 室</span>
                </div>
                <div class="focus-sub">
                  {{ student.account }} · 早起 {{ formatPct(student.getupEarlyRate) }} / 早归
                  {{ formatPct(student.backEarlyRate) }}
                </div>
              </div>
              <el-tag :type="student.riskLevel === 'danger' ? 'danger' : 'warning'" effect="dark" size="small">
                {{ student.profileType }}
              </el-tag>
            </div>
          </div>
          <el-empty v-else description="当前楼栋暂无明显作息风险" :image-size="64" />
        </div>
      </div>
    </div>

    <el-dialog
      v-model="riskDialogVisible"
      :title="`${screenData?.building.name || ''} · 作息风险预警名单（共 ${screenData?.totalFocusCount ?? 0} 人）`"
      width="880px"
      append-to-body
    >
      <div class="dialog-bar">
        <span>点击学生姓名可直接跳转至作息行为画像详情页</span>
        <el-button type="primary" size="small" :disabled="!focusStudents.length" @click="exportRisks">
          <el-icon><Download /></el-icon> 导出 Excel
        </el-button>
      </div>
      <el-table :data="focusStudents" stripe border size="small" max-height="420">
        <el-table-column label="姓名" width="110">
          <template #default="{ row }">
            <span class="link-text" @click="gotoStudent(row.userId)">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="account" label="学号" width="130" />
        <el-table-column prop="roomNumber" label="宿舍" width="80" />
        <el-table-column label="作息类型" width="115">
          <template #default="{ row }">
            <el-tag :type="row.riskLevel === 'danger' ? 'danger' : 'warning'" size="small">
              {{ row.profileType }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="早起率" width="80">
          <template #default="{ row }">{{ formatPct(row.getupEarlyRate) }}</template>
        </el-table-column>
        <el-table-column label="早归率" width="80">
          <template #default="{ row }">{{ formatPct(row.backEarlyRate) }}</template>
        </el-table-column>
        <el-table-column prop="avgBackTime" label="平均归寝" width="105" />
        <el-table-column prop="riskText" label="风险说明" min-width="180" show-overflow-tooltip />
      </el-table>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { EChartsOption } from 'echarts'
import { getDashboardScreenDataApi, simulateGateApi } from '@/api'
import { exportToExcel } from '@/utils/export-excel'
import { useGateSocket } from '@/utils/ws'
import EChartBox from './EChartBox.vue'
import type { DashboardScreenData, GateEvent } from '@/types'

const props = withDefaults(
  defineProps<{
    buildingId: number
    standalone?: boolean
  }>(),
  {
    standalone: false
  }
)

const emit = defineEmits<{
  (e: 'gate-event', evt: GateEvent): void
}>()

const router = useRouter()
const loading = ref(false)
const simulating = ref(false)
const autoPlay = ref(false)
let autoTimer: number | null = null

const trendDays = ref(7)
const ringMode = ref<'profile' | 'record'>('profile')
const riskDialogVisible = ref(false)
const screenData = ref<DashboardScreenData | null>(null)

const focusStudents = computed(() => screenData.value?.focusStudents || [])

const { connected: wsConnected, recentEvents, dispose } = useGateSocket(evt => {
  emit('gate-event', evt)
  if (evt.buildingId === props.buildingId && evt.persisted) {
    fetchData(true)
  }
})

const latestGateEvent = computed(() => recentEvents.value[0] || null)

function formatPct(val?: number) {
  return `${Math.round((Number(val) || 0) * 100)}%`
}

async function fetchData(silent = false) {
  if (!props.buildingId) return
  if (!silent) loading.value = true
  try {
    const res = await getDashboardScreenDataApi({
      buildingId: props.buildingId,
      trendDays: trendDays.value,
      profileDays: 30
    })
    screenData.value = res.data
  } finally {
    if (!silent) loading.value = false
  }
}

async function triggerSimulate() {
  if (!props.buildingId) return
  simulating.value = true
  try {
    const res = await simulateGateApi({ buildingId: props.buildingId, type: 'random' })
    const ev = res.data
    if (!autoPlay.value) {
      ElMessage.success(`${ev.studentName}（${ev.roomNumber}室）${ev.actionLabel}`)
    }
  } finally {
    simulating.value = false
  }
}

function toggleAutoPlay() {
  if (autoPlay.value) {
    autoPlay.value = false
    if (autoTimer) {
      clearInterval(autoTimer)
      autoTimer = null
    }
    return
  }
  autoPlay.value = true
  triggerSimulate()
  autoTimer = window.setInterval(() => {
    triggerSimulate()
  }, 2800)
}

watch(
  () => props.buildingId,
  val => {
    if (val) fetchData()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (autoTimer) clearInterval(autoTimer)
  dispose()
})

const trendOption = computed<EChartsOption>(() => {
  const list = screenData.value?.trend || []
  return {
    color: ['#981a44', '#c99736', '#1f8a70'],
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, itemWidth: 14, itemHeight: 8 },
    grid: { top: 20, left: 12, right: 16, bottom: 32, containLabel: true },
    xAxis: { type: 'category', boundaryGap: false, data: list.map(i => i.date) },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      { name: '早起', type: 'line', smooth: true, areaStyle: { opacity: 0.14 }, data: list.map(i => i.getup) },
      { name: '归宿', type: 'line', smooth: true, areaStyle: { opacity: 0.14 }, data: list.map(i => i.back) },
      { name: '打扫', type: 'line', smooth: true, areaStyle: { opacity: 0.14 }, data: list.map(i => i.clean) }
    ]
  }
})

const rateOption = computed<EChartsOption>(() => {
  const r = screenData.value?.rates
  return {
    tooltip: {
      trigger: 'axis',
      valueFormatter: (val: any) => `${val}%`
    },
    grid: { top: 24, left: 12, right: 12, bottom: 20, containLabel: true },
    xAxis: {
      type: 'category',
      data: ['早起达标', '早归达标', '打扫参与'],
      axisLabel: { interval: 0 }
    },
    yAxis: {
      type: 'value',
      max: 100,
      axisLabel: { formatter: '{value}%' }
    },
    series: [
      {
        name: '比例',
        type: 'bar',
        barWidth: 38,
        itemStyle: { borderRadius: [6, 6, 0, 0] },
        data: [
          { value: Math.round((r?.getupEarlyRate || 0) * 100), itemStyle: { color: '#981a44' } },
          { value: Math.round((r?.backEarlyRate || 0) * 100), itemStyle: { color: '#1f8a70' } },
          { value: Math.round((r?.cleanRate || 0) * 100), itemStyle: { color: '#c99736' } }
        ]
      }
    ]
  }
})

const ringOption = computed<EChartsOption>(() => {
  const isProfile = ringMode.value === 'profile'
  const items =
    isProfile && screenData.value?.profileDistribution.length
      ? screenData.value.profileDistribution.map(i => ({ name: i.type, value: i.count }))
      : [
          { name: '早起', value: screenData.value?.counts.getup || 0 },
          { name: '归宿', value: screenData.value?.counts.back || 0 },
          { name: '打扫', value: screenData.value?.counts.clean || 0 }
        ]

  return {
    color: ['#981a44', '#c99736', '#1f8a70', '#416788', '#d43f3a', '#7c65a9'],
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, type: 'scroll', itemWidth: 12, itemHeight: 8 },
    series: [
      {
        type: 'pie',
        radius: ['46%', '72%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 13, fontWeight: 'bold', formatter: '{b}\n{c}' }
        },
        data: items
      }
    ]
  }
})

function openFullScreen() {
  const href = router.resolve({ path: '/screen', query: { buildingId: String(props.buildingId) } }).href
  window.open(href, '_blank')
}

function gotoStudent(userId: number) {
  riskDialogVisible.value = false
  if (props.standalone) {
    const href = router.resolve({ name: 'StudentInfo', query: { userId: String(userId) } }).href
    window.open(href, '_blank')
  } else {
    router.push({ name: 'StudentInfo', query: { userId: String(userId) } })
  }
}

function exportRisks() {
  exportToExcel({
    filename: `${screenData.value?.building.name || '宿舍楼'}-作息风险预警-${screenData.value?.latestDate || '最新'}`,
    sheetName: '作息风险预警',
    columns: [
      { label: '姓名', prop: 'name', width: 12 },
      { label: '学号', prop: 'account', width: 16 },
      { label: '宿舍号', prop: 'roomNumber', width: 10 },
      { label: '作息画像类型', prop: 'profileType', width: 16 },
      { label: '早起达标率', prop: 'getupEarlyRate', width: 12, formatter: v => formatPct(v) },
      { label: '早归达标率', prop: 'backEarlyRate', width: 12, formatter: v => formatPct(v) },
      { label: '平均起床时间', prop: 'avgGetupTime', width: 14 },
      { label: '平均归寝时间', prop: 'avgBackTime', width: 16 },
      { label: '记录覆盖率', prop: 'coverage', width: 12, formatter: v => formatPct(v) },
      { label: '风险说明', prop: 'riskText', width: 34 }
    ],
    rows: focusStudents.value
  })
}
</script>

<style lang="scss" scoped>
.data-screen {
  margin-bottom: 18px;
  padding: 20px 22px;
  border-radius: 12px;
  background: linear-gradient(135deg, #8e1840 0%, #233142 100%);
  color: #fff;
  box-shadow: 0 14px 36px rgba(35, 49, 66, 0.16);
}

.screen-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;

  h2 {
    margin: 2px 0 0;
    font-size: 20px;
    font-weight: 700;
    color: #fff;
  }
}

.screen-kicker {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.78);
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f59e0b;

  &.online {
    background: #34d399;
    box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.25);
    animation: pulse 1.8s infinite;
  }
}

@keyframes pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.55);
  }
  70% {
    box-shadow: 0 0 0 7px rgba(52, 211, 153, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(52, 211, 153, 0);
  }
}

.screen-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.sim-btn {
  height: 28px;
  background: linear-gradient(135deg, #c99736, #e0b354);
  border-color: transparent;
  color: #3d1221;
  font-weight: 700;
  &:hover {
    background: linear-gradient(135deg, #d8a641, #ecc266);
    color: #3d1221;
  }
}

.ghost-btn {
  height: 28px;
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.25);
  color: #fff;

  &.active {
    background: rgba(52, 211, 153, 0.25);
    border-color: rgba(52, 211, 153, 0.65);
  }

  &:hover {
    background: rgba(255, 255, 255, 0.22);
    color: #fff;
    border-color: rgba(255, 255, 255, 0.45);
  }
}

.meta-pill {
  height: 28px;
  display: inline-flex;
  align-items: center;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 12px;
  background: rgba(255, 255, 255, 0.14);
}

.live-ticker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
  padding: 8px 14px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 12px;
}

.ticker-tag {
  padding: 2px 7px;
  border-radius: 4px;
  background: #34d399;
  color: #064e3b;
  font-weight: 800;
  font-size: 11px;
  flex-shrink: 0;
}

.ticker-text {
  flex: 1;
  color: rgba(255, 255, 255, 0.92);
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.metric-card {
  padding: 14px 16px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.1);
  transition: transform 0.16s ease, background 0.16s ease;

  &.clickable {
    cursor: pointer;
    &:hover {
      transform: translateY(-2px);
      background: rgba(255, 255, 255, 0.17);
    }
  }
}

.metric-label,
.metric-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.78);
}

.metric-value {
  margin: 4px 0;
  font-size: 26px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.chart-panel {
  height: 326px;
  display: flex;
  flex-direction: column;
  padding: 16px 18px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.98);
  color: var(--gdut-navy);
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  height: 28px;
  margin-bottom: 10px;
  flex-shrink: 0;
}

.panel-title {
  font-size: 15px;
  font-weight: 700;
}

.panel-body {
  flex: 1;
  min-height: 0;
}

.focus-body {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.compact-switch {
  flex-shrink: 0;
  white-space: nowrap;
}

.focus-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.focus-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 8px;
  background: #f7f6f8;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.15s ease;

  &:hover {
    background: #f2e5ea;
    transform: translateX(2px);
  }
}

.focus-left {
  min-width: 0;
}

.focus-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.room-tag {
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(35, 49, 66, 0.08);
  font-size: 11px;
}

.focus-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--gdut-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dialog-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--gdut-muted);
}

@media (max-width: 960px) {
  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .chart-grid {
    grid-template-columns: 1fr;
  }
  .chart-panel {
    height: auto;
  }
}
</style>
