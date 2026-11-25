<template>
  <div class="heatmap-page">
    <div class="top-header">
      <h2 class="page-section-title" style="margin-bottom: 0">楼栋房态热力图</h2>
      <div class="header-controls">
        <el-radio-group v-model="layerMode" size="small">
          <el-radio-button value="occupancy">入住饱和度</el-radio-button>
          <el-radio-button value="risk">作息风险热力</el-radio-button>
          <el-radio-button value="hygiene">今日卫生状态</el-radio-button>
        </el-radio-group>
        <el-select v-model="buildingId" placeholder="选择宿舍楼" style="width: 160px">
          <el-option v-for="b in buildings" :key="b.id" :label="b.name" :value="b.id" />
        </el-select>
        <el-button size="small" @click="fetchHeatmap">
          <el-icon><Refresh /></el-icon> 刷新
        </el-button>
      </div>
    </div>

    <!-- 顶部热力汇总卡 -->
    <div v-if="heatmap" class="summary-bar">
      <div class="sum-card">
        <span>楼栋宿舍总数</span>
        <strong>{{ heatmap.summary.totalRooms }} 间</strong>
      </div>
      <div class="sum-card">
        <span>床位入住率</span>
        <strong>{{ heatmap.summary.occupancyRate }}% ({{ heatmap.summary.totalStudents }}/{{ heatmap.summary.totalBeds }})</strong>
      </div>
      <div class="sum-card warn">
        <span>作息风险预警宿舍</span>
        <strong>{{ heatmap.summary.highRiskRooms }} 间</strong>
      </div>
      <div class="sum-card good">
        <span>今日已打扫宿舍</span>
        <strong>{{ heatmap.summary.cleanedTodayRooms }} / {{ heatmap.summary.totalRooms }}</strong>
      </div>
    </div>

    <!-- 图层图例条 -->
    <div class="legend-bar surface-card">
      <span class="legend-title">当前图层图例：</span>
      <template v-if="layerMode === 'occupancy'">
        <span class="lg-item"><i class="dot occ-empty" /> 空置 (0%)</span>
        <span class="lg-item"><i class="dot occ-low" /> 宽松 (&lt; 50%)</span>
        <span class="lg-item"><i class="dot occ-mid" /> 适中 (50%–99%)</span>
        <span class="lg-item"><i class="dot occ-full" /> 已满员 (100%)</span>
      </template>
      <template v-else-if="layerMode === 'risk'">
        <span class="lg-item"><i class="dot risk-none" /> 空房/无数据</span>
        <span class="lg-item"><i class="dot risk-low" /> 作息良好 (&lt; 35分)</span>
        <span class="lg-item"><i class="dot risk-mid" /> 轻度波动 (35–69分)</span>
        <span class="lg-item"><i class="dot risk-high" /> 重点关注 (≥ 70分 / 含风险生)</span>
      </template>
      <template v-else>
        <span class="lg-item"><i class="dot hyg-done" /> 今日已打扫</span>
        <span class="lg-item"><i class="dot hyg-week" /> 近 7 天有打扫</span>
        <span class="lg-item"><i class="dot hyg-none" /> 近 7 天未打扫</span>
      </template>
      <span class="legend-tip">点击任意房间打开室友画像抽屉</span>
    </div>

    <!-- 楼层网格 -->
    <div v-loading="loading" class="floor-stack">
      <div v-for="f in floors" :key="f.id" class="surface-card floor-card">
        <div class="floor-head">
          <div class="floor-title">
            <span class="layer-pill">{{ f.layer }}F</span>
            <span>第 {{ f.layer }} 层 · 共 {{ f.rooms.length }} 间</span>
          </div>
          <div class="cleaner-assign">
            <span>负责保洁员：</span>
            <el-select
              :model-value="f.cleanerId || ''"
              placeholder="暂未分配"
              clearable
              size="small"
              style="width: 170px"
              @change="(val: any) => assignCleaner(f.id, val)"
            >
              <el-option
                v-for="c in cleaners"
                :key="c.id"
                :label="`${c.name} (${c.phone})`"
                :value="c.id"
              />
            </el-select>
          </div>
        </div>

        <div v-if="f.rooms.length" class="rooms-grid">
          <div
            v-for="r in f.rooms"
            :key="r.id"
            class="room-cell"
            :class="getRoomClass(r)"
            @click="openDrawer(r)"
          >
            <div class="cell-top">
              <strong>{{ r.number }} 室</strong>
              <span class="cell-badge">{{ getCellBadge(r) }}</span>
            </div>
            <div class="cell-mid">{{ getCellSub(r) }}</div>
            <div class="cell-bar">
              <div class="cell-bar-fill" :style="{ width: `${getCellPercent(r)}%` }" />
            </div>
          </div>
        </div>
        <div v-else class="empty-tip">本楼层暂未创建宿舍房间</div>
      </div>
    </div>

    <!-- 房间室友与作息画像抽屉 -->
    <el-drawer
      v-model="drawerVisible"
      :title="activeRoom ? `${activeRoom.number} 室 · 实时房态与室友画像` : '房态详情'"
      size="440px"
    >
      <template v-if="activeRoom">
        <div class="drawer-metrics">
          <div>
            <span>入住情况</span>
            <strong>{{ activeRoom.studentCount }} / {{ activeRoom.peopleNum }} 人</strong>
          </div>
          <div>
            <span>作息风险分</span>
            <strong>{{ activeRoom.avgRiskScore }} 分</strong>
          </div>
          <div>
            <span>卫生状态</span>
            <strong>{{ activeRoom.cleanedToday ? '今日已扫' : `近7天 ${activeRoom.cleanCount7d} 次` }}</strong>
          </div>
        </div>

        <div v-if="activeRoom.latestScore !== null" class="eval-box">
          <div class="eval-head">
            <span>最新宿舍评分</span>
            <el-tag type="warning" effect="dark" size="small">{{ activeRoom.latestScore }} 分</el-tag>
          </div>
          <p>{{ activeRoom.latestNote }}</p>
        </div>

        <div class="drawer-sec-title">室友作息画像（{{ activeRoom.students.length }} 人）</div>
        <div v-if="activeRoom.students.length" class="drawer-students">
          <div
            v-for="s in activeRoom.students"
            :key="s.id"
            class="stu-item"
            @click="gotoStudent(s.id)"
          >
            <div>
              <div class="stu-name">
                <strong>{{ s.name }}</strong>
                <span>{{ s.account }}</span>
              </div>
              <div class="stu-rates">
                早起率 {{ s.getupEarlyRate !== null ? `${Math.round(s.getupEarlyRate * 100)}%` : '--' }} ·
                早归率 {{ s.backEarlyRate !== null ? `${Math.round(s.backEarlyRate * 100)}%` : '--' }}
              </div>
            </div>
            <el-tag :type="s.riskLevel" effect="dark" size="small">{{ s.profileLabel }}</el-tag>
          </div>
        </div>
        <el-empty v-else description="当前为空置房间" :image-size="64" />

        <div class="drawer-footer">
          <el-button
            type="primary"
            style="width: 100%"
            @click="gotoRoom(activeRoom.id)"
          >
            进入完整宿舍详情与评分页
          </el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { addCleanerToFloorApi, getBuildingCleanersApi, getBuildingHeatmapApi } from '@/api'
import type { BuildingHeatmapData, CleanerItem, HeatmapRoom } from '@/types'

const router = useRouter()
const userStore = useUserStore()

const buildings = computed(() => userStore.manageBuildings)
const buildingId = ref<number>(0)
const layerMode = ref<'occupancy' | 'risk' | 'hygiene'>('risk')
const loading = ref(false)
const heatmap = ref<BuildingHeatmapData | null>(null)
const cleaners = ref<CleanerItem[]>([])

const drawerVisible = ref(false)
const activeRoom = ref<HeatmapRoom | null>(null)

const floors = computed(() => heatmap.value?.floors || [])

watch(
  buildings,
  list => {
    if (!buildingId.value && list.length) {
      buildingId.value = list[0].id
    }
  },
  { immediate: true }
)

async function fetchHeatmap() {
  if (!buildingId.value) return
  loading.value = true
  try {
    const [hRes, cRes] = await Promise.all([
      getBuildingHeatmapApi(buildingId.value),
      getBuildingCleanersApi(buildingId.value)
    ])
    heatmap.value = hRes.data
    cleaners.value = cRes.data.cleaners || []
  } finally {
    loading.value = false
  }
}

watch(buildingId, val => {
  if (val) fetchHeatmap()
}, { immediate: true })

function getRoomClass(r: HeatmapRoom): string {
  if (layerMode.value === 'occupancy') {
    if (r.studentCount === 0) return 'occ-empty'
    if (r.occupancyRate >= 100) return 'occ-full'
    if (r.occupancyRate >= 50) return 'occ-mid'
    return 'occ-low'
  }
  if (layerMode.value === 'risk') {
    if (r.studentCount === 0) return 'risk-none'
    if (r.highRiskCount > 0 || r.avgRiskScore >= 70) return 'risk-high'
    if (r.avgRiskScore >= 35) return 'risk-mid'
    return 'risk-low'
  }
  if (r.cleanedToday) return 'hyg-done'
  if (r.cleanCount7d > 0) return 'hyg-week'
  return 'hyg-none'
}

function getCellBadge(r: HeatmapRoom): string {
  if (layerMode.value === 'occupancy') return `${r.studentCount}/${r.peopleNum}人`
  if (layerMode.value === 'risk') {
    if (r.studentCount === 0) return '空房'
    return r.highRiskCount > 0 ? `${r.highRiskCount}人预警` : `${r.avgRiskScore}分`
  }
  return r.cleanedToday ? '今日已扫' : `${r.cleanCount7d}次/7天`
}

function getCellSub(r: HeatmapRoom): string {
  if (layerMode.value === 'occupancy') return `入住率 ${r.occupancyRate}%`
  if (layerMode.value === 'risk') {
    return r.studentCount ? `${r.studentCount} 人 · 风险指数 ${r.avgRiskScore}` : '暂无入住学生'
  }
  return r.latestScore !== null ? `最新卫生评分 ${r.latestScore} 分` : '暂无卫生评分'
}

function getCellPercent(r: HeatmapRoom): number {
  if (layerMode.value === 'occupancy') return r.occupancyRate
  if (layerMode.value === 'risk') return r.studentCount ? r.avgRiskScore : 0
  return r.cleanedToday ? 100 : Math.min(100, r.cleanCount7d * 25)
}

function openDrawer(r: HeatmapRoom) {
  activeRoom.value = r
  drawerVisible.value = true
}

async function assignCleaner(floorId: number, cleanerId: number | '' | undefined) {
  await addCleanerToFloorApi(floorId, cleanerId || '')
  ElMessage.success('楼层保洁员已更新')
  fetchHeatmap()
}

function gotoStudent(id: number) {
  drawerVisible.value = false
  router.push({ name: 'StudentInfo', query: { userId: String(id) } })
}

function gotoRoom(id: number) {
  drawerVisible.value = false
  router.push({ name: 'RoomInfo', query: { roomId: String(id) } })
}
</script>

<style lang="scss" scoped>
.top-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.header-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.summary-bar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.sum-card {
  padding: 14px 16px;
  background: #fff;
  border-radius: 10px;
  border: 1px solid var(--gdut-border);
  box-shadow: var(--gdut-shadow);

  span {
    display: block;
    font-size: 12px;
    color: var(--gdut-muted);
  }
  strong {
    display: block;
    margin-top: 4px;
    font-size: 19px;
    color: var(--gdut-navy);
  }

  &.warn strong {
    color: var(--gdut-danger);
  }
  &.good strong {
    color: var(--gdut-green);
  }
}

.legend-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  padding: 12px 18px;
  margin-bottom: 16px;
  font-size: 12px;
}

.legend-title {
  font-weight: 700;
}

.lg-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #4b5563;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  display: inline-block;
  border: 1px solid rgba(0, 0, 0, 0.08);

  &.occ-empty,
  &.risk-none,
  &.hyg-none {
    background: #f3f4f6;
  }
  &.occ-low,
  &.risk-low,
  &.hyg-done {
    background: #d1fae5;
    border-color: #1f8a70;
  }
  &.occ-mid,
  &.risk-mid,
  &.hyg-week {
    background: #fef3c7;
    border-color: #c99736;
  }
  &.occ-full,
  &.risk-high {
    background: #fee2e2;
    border-color: #d43f3a;
  }
}

.legend-tip {
  margin-left: auto;
  color: var(--gdut-muted);
}

.floor-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.floor-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding-bottom: 12px;
  margin-bottom: 14px;
  border-bottom: 1px solid #eef0f4;
}

.floor-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
}

.layer-pill {
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--gdut-primary);
  color: #fff;
  font-size: 12px;
}

.cleaner-assign {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--gdut-muted);
}

.rooms-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 12px;
}

.room-cell {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  cursor: pointer;
  transition: transform 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(17, 24, 39, 0.09);
  }

  &.occ-empty,
  &.risk-none,
  &.hyg-none {
    background: #f9fafb;
    .cell-bar-fill {
      background: #9ca3af;
    }
  }

  &.occ-low,
  &.risk-low,
  &.hyg-done {
    background: #ecfdf5;
    border-color: rgba(31, 138, 112, 0.35);
    .cell-badge {
      color: #065f46;
      background: rgba(31, 138, 112, 0.14);
    }
    .cell-bar-fill {
      background: #1f8a70;
    }
  }

  &.occ-mid,
  &.risk-mid,
  &.hyg-week {
    background: #fffbeb;
    border-color: rgba(201, 151, 54, 0.42);
    .cell-badge {
      color: #92400e;
      background: rgba(201, 151, 54, 0.16);
    }
    .cell-bar-fill {
      background: #c99736;
    }
  }

  &.occ-full,
  &.risk-high {
    background: #fef2f2;
    border-color: rgba(212, 63, 58, 0.42);
    .cell-badge {
      color: #991b1b;
      background: rgba(212, 63, 58, 0.15);
    }
    .cell-bar-fill {
      background: #d43f3a;
    }
  }
}

.cell-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  font-size: 14px;
}

.cell-badge {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(0, 0, 0, 0.06);
  color: #4b5563;
}

.cell-mid {
  margin: 8px 0 8px;
  font-size: 12px;
  color: #4b5563;
}

.cell-bar {
  height: 5px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.07);
  overflow: hidden;
}

.cell-bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.25s ease;
}

.empty-tip {
  font-size: 13px;
  color: var(--gdut-muted);
}

.drawer-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 16px;

  > div {
    padding: 12px;
    border-radius: 8px;
    background: #f7f8fa;
    text-align: center;
    span {
      display: block;
      font-size: 11px;
      color: var(--gdut-muted);
    }
    strong {
      display: block;
      margin-top: 4px;
      font-size: 15px;
    }
  }
}

.eval-box {
  padding: 12px 14px;
  border-radius: 8px;
  background: #fffbeb;
  border: 1px solid rgba(201, 151, 54, 0.28);
  margin-bottom: 16px;

  .eval-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    font-weight: 700;
  }

  p {
    margin: 6px 0 0;
    font-size: 13px;
    color: #4b5563;
  }
}

.drawer-sec-title {
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 10px;
}

.drawer-students {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 18px;
}

.stu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f8f6f7;
  cursor: pointer;

  &:hover {
    background: #f2e5ea;
  }

  .stu-name {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    span {
      color: var(--gdut-muted);
      font-size: 12px;
    }
  }

  .stu-rates {
    margin-top: 3px;
    font-size: 11px;
    color: var(--gdut-muted);
  }
}

.drawer-footer {
  margin-top: 16px;
}

@media (max-width: 768px) {
  .summary-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .legend-tip {
    margin-left: 0;
  }
}
</style>
