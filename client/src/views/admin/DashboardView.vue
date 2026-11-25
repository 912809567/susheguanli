<template>
  <div class="admin-dashboard">
    <div class="dashboard-head">
      <h2 class="page-section-title" style="margin-bottom: 0">管理概览</h2>
      <div class="head-controls">
        <span class="ctrl-label">当前宿舍楼</span>
        <el-select v-model="buildingId" placeholder="选择管理的宿舍楼" size="default" style="width: 180px">
          <el-option v-for="b in buildings" :key="b.id" :label="b.name" :value="b.id" />
        </el-select>
      </div>
    </div>

    <!-- 楼栋基础统计（PC 稳固 4 列齐平） -->
    <div v-if="buildingId" class="summary-grid">
      <div class="summary-card">
        <div class="s-icon" style="color: #981a44; background: rgba(152,26,68,.09)">
          <el-icon :size="22"><OfficeBuilding /></el-icon>
        </div>
        <div class="s-text">
          <div class="s-label">宿舍楼名</div>
          <div class="s-value">{{ buildingInfo?.name || '--' }}</div>
        </div>
      </div>
      <div class="summary-card">
        <div class="s-icon" style="color: #233142; background: rgba(35,49,66,.09)">
          <el-icon :size="22"><Grid /></el-icon>
        </div>
        <div class="s-text">
          <div class="s-label">楼层数</div>
          <div class="s-value">{{ buildingInfo?.floorCount ?? 0 }}</div>
        </div>
      </div>
      <div class="summary-card">
        <div class="s-icon" style="color: #c99736; background: rgba(201,151,54,.12)">
          <el-icon :size="22"><House /></el-icon>
        </div>
        <div class="s-text">
          <div class="s-label">房间数</div>
          <div class="s-value">{{ buildingInfo?.roomCount ?? 0 }}</div>
        </div>
      </div>
      <div class="summary-card">
        <div class="s-icon" style="color: #1f8a70; background: rgba(31,138,112,.11)">
          <el-icon :size="22"><User /></el-icon>
        </div>
        <div class="s-text">
          <div class="s-label">入住学生数</div>
          <div class="s-value">{{ buildingInfo?.studentCount ?? 0 }}</div>
        </div>
      </div>
    </div>

    <!-- 紧凑单行校园黄历条 -->
    <CampusAlmanac />

    <!-- 数据可视化大屏 -->
    <DataScreen v-if="buildingId" :building-id="buildingId" @gate-event="onGateEvent" />

    <!-- 最新动态（统一单卡片 Tab 切换，整洁无横向滚动） -->
    <div v-loading="tablesLoading" class="surface-card activity-card">
      <div class="activity-head">
        <div class="activity-left">
          <h3 class="activity-title">最新动态</h3>
          <el-radio-group v-model="activeActivity" size="small">
            <el-radio-button value="getup">早起动态 ({{ getupRows.length }})</el-radio-button>
            <el-radio-button value="back">归宿动态 ({{ backRows.length }})</el-radio-button>
            <el-radio-button value="clean">打扫动态 ({{ cleanRows.length }})</el-radio-button>
          </el-radio-group>
        </div>
        <el-button link type="primary" @click="router.push(`/admin/records/${activeActivity}`)">
          查看完整记录 →
        </el-button>
      </div>

      <el-table :data="currentActivityRows" stripe size="small" style="width: 100%">
        <el-table-column label="姓名" min-width="95">
          <template #default="{ row }">
            <span class="link-text" @click="gotoStudent(row.userId)">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="account" label="学号" min-width="115" />
        <el-table-column label="楼栋 / 宿舍" min-width="130">
          <template #default="{ row }">
            <span>{{ row.buildingName }} · {{ row.floorLayer }}层 · </span>
            <span class="link-text" @click="gotoRoom(row.roomId)">{{ row.roomNumber }}室</span>
          </template>
        </el-table-column>
        <el-table-column prop="date" label="日期" min-width="105" />
        <el-table-column prop="time" label="打卡时间" min-width="85" />
        <el-table-column
          v-if="activeActivity !== 'clean'"
          :label="activeActivity === 'back' ? '归宿状态' : '早起状态'"
          width="96"
          align="center"
        >
          <template #default="{ row }">
            <el-tag :type="row.early ? 'success' : 'danger'" size="small" effect="light">
              {{ row.early ? '达标' : '偏晚' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getBuildingInfoApi, getRecordTableDataApi } from '@/api'
import CampusAlmanac from '@/components/CampusAlmanac.vue'
import DataScreen from '@/components/DataScreen.vue'
import type { BuildingItem, GateEvent, RecordRow, RecordType } from '@/types'

const router = useRouter()
const userStore = useUserStore()

const buildings = computed(() => userStore.manageBuildings)
const buildingId = ref<number>(0)
const buildingInfo = ref<BuildingItem | null>(null)
const tablesLoading = ref(false)
const activeActivity = ref<RecordType>('getup')
const getupRows = ref<RecordRow[]>([])
const backRows = ref<RecordRow[]>([])
const cleanRows = ref<RecordRow[]>([])

const currentActivityRows = computed(() => {
  if (activeActivity.value === 'back') return backRows.value
  if (activeActivity.value === 'clean') return cleanRows.value
  return getupRows.value
})

watch(
  buildings,
  list => {
    if (!buildingId.value && list.length > 0) {
      buildingId.value = list[0].id
    }
  },
  { immediate: true }
)

async function loadDashboardTables(val: number, silent = false) {
  if (!silent) tablesLoading.value = true
  try {
    const [bRes, gRes, bkRes, cRes] = await Promise.all([
      getBuildingInfoApi(val),
      getRecordTableDataApi({ type: 'getup', buildingId: val, current: 1, step: 8 }),
      getRecordTableDataApi({ type: 'back', buildingId: val, current: 1, step: 8 }),
      getRecordTableDataApi({ type: 'clean', buildingId: val, current: 1, step: 8 })
    ])
    buildingInfo.value = bRes.data
    getupRows.value = gRes.data.rows
    backRows.value = bkRes.data.rows
    cleanRows.value = cRes.data.rows
  } finally {
    if (!silent) tablesLoading.value = false
  }
}

function onGateEvent(evt: GateEvent) {
  if (evt.buildingId === buildingId.value && evt.persisted) {
    loadDashboardTables(buildingId.value, true)
  }
}

watch(
  buildingId,
  val => {
    if (val) loadDashboardTables(val)
  },
  { immediate: true }
)

function gotoStudent(userId: number) {
  router.push({ name: 'StudentInfo', query: { userId: String(userId) } })
}

function gotoRoom(roomId: number) {
  router.push({ name: 'RoomInfo', query: { roomId: String(roomId) } })
}
</script>

<style lang="scss" scoped>
.dashboard-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.head-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ctrl-label {
  font-size: 13px;
  color: var(--gdut-muted);
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  background: #fff;
  border-radius: 10px;
  border: 1px solid var(--gdut-border);
  box-shadow: var(--gdut-shadow);
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, var(--gdut-primary), var(--gdut-gold));
  }
}

.s-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.s-text {
  min-width: 0;
}

.s-label {
  font-size: 12px;
  color: var(--gdut-muted);
}

.s-value {
  margin-top: 2px;
  font-size: 22px;
  font-weight: 700;
  color: var(--gdut-navy);
  font-variant-numeric: tabular-nums;
}

.activity-card {
  padding: 18px 20px;
}

.activity-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.activity-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
}

.activity-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--gdut-navy);
}

@media (max-width: 768px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
