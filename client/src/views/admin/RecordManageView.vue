<template>
  <div>
    <h2 class="page-section-title">
      <span>{{ pageTitle }}</span>
      <el-button type="primary" :disabled="!rows.length" @click="handleExport">
        <el-icon><Download /></el-icon> 导出当前页 Excel
      </el-button>
    </h2>

    <div class="surface-card filter-card">
      <GroupSelector v-model="selector" :show-student="true" />
      <div class="filter-row">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="x"
        />
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>
    </div>

    <div v-loading="loading" class="surface-card">
      <el-table :data="rows" stripe>
        <el-table-column label="姓名" width="110">
          <template #default="{ row }">
            <span class="link-text" @click="router.push({ name: 'StudentInfo', query: { userId: String(row.userId) } })">
              {{ row.name }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="account" label="学号" width="140" />
        <el-table-column prop="buildingName" label="宿舍楼" width="110" />
        <el-table-column prop="floorLayer" label="楼层" width="70" />
        <el-table-column label="宿舍号" width="90">
          <template #default="{ row }">
            <span class="link-text" @click="router.push({ name: 'RoomInfo', query: { roomId: String(row.roomId) } })">
              {{ row.roomNumber }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="date" label="日期" width="120" />
        <el-table-column prop="time" label="时间" width="90" />
        <el-table-column v-if="recordType !== 'clean'" :label="earlyColumnLabel" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.early ? 'success' : 'danger'" size="small">
              {{ row.early ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="current"
          v-model:page-size="step"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @current-change="fetchRecords"
          @size-change="fetchRecords"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import GroupSelector, { type SelectorState } from '@/components/GroupSelector.vue'
import { getRecordTableDataApi } from '@/api'
import { exportToExcel } from '@/utils/export-excel'
import type { RecordRow, RecordType } from '@/types'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const selector = ref<SelectorState>({})
const dateRange = ref<[string, string] | null>(null)
const current = ref(1)
const step = ref(10)
const total = ref(0)
const rows = ref<RecordRow[]>([])

const recordType = computed<RecordType>(() => {
  const t = String(route.params.type || 'getup')
  return t === 'back' || t === 'clean' ? t : 'getup'
})

const pageTitle = computed(() => {
  if (recordType.value === 'back') return '归宿记录管理'
  if (recordType.value === 'clean') return '清扫记录管理'
  return '起床记录管理'
})

const earlyColumnLabel = computed(() => (recordType.value === 'back' ? '是否早归' : '是否早起'))

async function fetchRecords() {
  loading.value = true
  try {
    const res = await getRecordTableDataApi({
      type: recordType.value,
      current: current.value,
      step: step.value,
      buildingId: selector.value.buildingId,
      floorId: selector.value.floorId,
      roomId: selector.value.roomId,
      userId: selector.value.userId,
      startTime: dateRange.value ? Number(dateRange.value[0]) : undefined,
      endTime: dateRange.value ? Number(dateRange.value[1]) : undefined
    })
    rows.value = res.data.rows
    total.value = res.data.count
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  current.value = 1
  fetchRecords()
}

function handleReset() {
  selector.value = {}
  dateRange.value = null
  current.value = 1
  fetchRecords()
}

function handleExport() {
  const columns: any[] = [
    { label: '姓名', prop: 'name', width: 12 },
    { label: '学号', prop: 'account', width: 16 },
    { label: '宿舍楼', prop: 'buildingName', width: 12 },
    { label: '楼层', prop: 'floorLayer', width: 8 },
    { label: '宿舍号', prop: 'roomNumber', width: 10 },
    { label: '日期', prop: 'date', width: 14 },
    { label: '时间', prop: 'time', width: 10 }
  ]
  if (recordType.value !== 'clean') {
    columns.push({
      label: earlyColumnLabel.value,
      prop: 'early',
      width: 10,
      formatter: (v: boolean) => (v ? '是' : '否')
    })
  }
  exportToExcel({
    filename: `${pageTitle.value}-第${current.value}页`,
    sheetName: pageTitle.value,
    columns,
    rows: rows.value
  })
}

watch(
  recordType,
  () => {
    current.value = 1
    fetchRecords()
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.filter-card {
  margin-bottom: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.pager {
  margin-top: 18px;
  display: flex;
  justify-content: flex-end;
}
</style>
