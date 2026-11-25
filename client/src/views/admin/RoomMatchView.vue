<template>
  <div class="room-match-page">
    <div class="page-head">
      <h2 class="page-section-title" style="margin-bottom: 0">智能分宿与室友作息匹配引擎</h2>
      <el-tag type="info" effect="plain">加权余弦相似度 × 特征距离 · 4 维实时画像匹配</el-tag>
    </div>

    <div class="match-grid">
      <!-- 左侧：偏好设置 / 学生选择 -->
      <div class="surface-card control-panel">
        <el-radio-group v-model="mode" class="mode-switch" @change="onModeChange">
          <el-radio-button value="preference">新生偏好匹配</el-radio-button>
          <el-radio-button value="student">学生智能调宿</el-radio-button>
        </el-radio-group>

        <div class="field-block">
          <label>目标宿舍楼（可选）</label>
          <el-select v-model="buildingId" placeholder="全部可管理宿舍楼" clearable style="width: 100%">
            <el-option v-for="b in buildings" :key="b.id" :label="b.name" :value="b.id" />
          </el-select>
        </div>

        <template v-if="mode === 'preference'">
          <div class="field-block">
            <label>快捷画像预设</label>
            <div class="preset-row">
              <el-button size="small" plain @click="applyPreset(90, 88, 86, 85)">早八自律学霸</el-button>
              <el-button size="small" plain @click="applyPreset(85, 25, 65, 55)">早起忙碌科研</el-button>
              <el-button size="small" plain @click="applyPreset(25, 85, 78, 70)">早睡晚起规律</el-button>
              <el-button size="small" plain @click="applyPreset(20, 20, 35, 30)">熬夜自由派</el-button>
            </div>
          </div>

          <div class="slider-group">
            <div class="slider-item">
              <div class="slider-head"><span>早起倾向</span><strong>{{ prefs.earlyGetup }} 分</strong></div>
              <el-slider v-model="prefs.earlyGetup" :min="0" :max="100" />
            </div>
            <div class="slider-item">
              <div class="slider-head"><span>早归倾向</span><strong>{{ prefs.earlyBack }} 分</strong></div>
              <el-slider v-model="prefs.earlyBack" :min="0" :max="100" />
            </div>
            <div class="slider-item">
              <div class="slider-head"><span>作息规律度</span><strong>{{ prefs.stability }} 分</strong></div>
              <el-slider v-model="prefs.stability" :min="0" :max="100" />
            </div>
            <div class="slider-item">
              <div class="slider-head"><span>卫生积极度</span><strong>{{ prefs.cleanActive }} 分</strong></div>
              <el-slider v-model="prefs.cleanActive" :min="0" :max="100" />
            </div>
          </div>
        </template>

        <template v-else>
          <div class="field-block">
            <label>搜索需调宿的学生</label>
            <el-select
              v-model="selectedStudentId"
              filterable
              remote
              clearable
              :remote-method="searchStudents"
              placeholder="输入姓名或学号搜索"
              style="width: 100%"
            >
              <el-option
                v-for="u in studentOptions"
                :key="u.id"
                :label="`${u.name || '未命名'} (${u.account})`"
                :value="u.id"
              />
            </el-select>
          </div>

          <div v-if="result?.targetStudent" class="student-badge-box">
            <div class="sb-name">{{ result.targetStudent.name }} · {{ result.targetStudent.account }}</div>
            <div class="sb-sub">当前宿舍：{{ result.targetStudent.currentRoom }}</div>
            <div class="sb-vec">
              <span>早起 {{ result.targetVector.earlyGetup }}</span>
              <span>早归 {{ result.targetVector.earlyBack }}</span>
              <span>规律 {{ result.targetVector.stability }}</span>
              <span>卫生 {{ result.targetVector.cleanActive }}</span>
            </div>
          </div>
        </template>

        <el-button
          type="primary"
          size="large"
          :loading="loading"
          style="width: 100%; margin-top: 12px"
          @click="runRecommend"
        >
          <el-icon><MagicStick /></el-icon> 运行智能匹配推荐
        </el-button>
      </div>

      <!-- 右侧：雷达图对比 + Top 推荐宿舍卡片 -->
      <div v-loading="loading" class="result-area">
        <div class="surface-card radar-card">
          <div class="radar-head">
            <div>
              <h3>作息特征契合度雷达对比</h3>
              <p v-if="activeRoom">
                正在对比：{{ mode === 'student' ? result?.targetStudent?.name : '目标偏好' }} vs
                <strong>{{ activeRoom.buildingName }} {{ activeRoom.roomNumber }} 室</strong>（{{ activeRoom.roomStyle }}）
              </p>
            </div>
            <div v-if="activeRoom" class="score-pill">
              <span>综合契合度</span>
              <strong>{{ activeRoom.matchScore }}%</strong>
            </div>
          </div>
          <EChartBox :option="radarOption" height="250px" />
        </div>

        <div class="rec-header">
          <span>推荐宿舍列表（共筛选 {{ result?.totalCandidates ?? 0 }} 间空闲宿舍）</span>
          <span class="rec-tip">点击卡片可切换上方雷达对比</span>
        </div>

        <div v-if="recommendations.length" class="rec-grid">
          <div
            v-for="(room, idx) in recommendations"
            :key="room.roomId"
            class="surface-card rec-card"
            :class="{ selected: activeRoom?.roomId === room.roomId }"
            @click="activeRoom = room"
          >
            <div class="rec-top">
              <div class="rec-title-group">
                <span class="rank-badge" :class="`rank-${idx + 1}`">TOP {{ idx + 1 }}</span>
                <strong>{{ room.buildingName }} · {{ room.roomNumber }} 室</strong>
              </div>
              <div class="rec-score">{{ room.matchScore }}%</div>
            </div>

            <div class="rec-meta">
              <el-tag size="small" effect="plain">{{ room.roomStyle }}</el-tag>
              <span>{{ room.floorLayer }} 层 · 空余 {{ room.freeBeds }} 床位（{{ room.occupantCount }}/{{ room.peopleNum }}）</span>
            </div>

            <div v-if="room.roommates.length" class="mates-row">
              <span class="m-label">室友：</span>
              <span v-for="m in room.roommates" :key="m.id" class="mate-chip">{{ m.name }}</span>
            </div>

            <div class="reasons">
              <div v-for="h in room.highlights.slice(0, 2)" :key="h" class="reason good">✓ {{ h }}</div>
              <div v-for="c in room.cautions.slice(0, 1)" :key="c" class="reason warn">! {{ c }}</div>
            </div>

            <div class="rec-footer">
              <el-button
                link
                type="primary"
                size="small"
                @click.stop="router.push({ name: 'RoomInfo', query: { roomId: String(room.roomId) } })"
              >
                查看宿舍详情
              </el-button>
              <el-button
                v-if="mode === 'student' && result?.targetStudent"
                type="primary"
                size="small"
                :loading="assigningRoomId === room.roomId"
                @click.stop="handleAssign(room)"
              >
                一键调宿到此房
              </el-button>
            </div>
          </div>
        </div>
        <div v-else class="surface-card">
          <el-empty description="暂无符合条件的空闲宿舍" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { EChartsOption } from 'echarts'
import { useUserStore } from '@/stores/user'
import EChartBox from '@/components/EChartBox.vue'
import { assignStudentRoomApi, recommendRoomsApi, searchUserApi } from '@/api'
import type { MatchRecommendation, MatchRecommendResponse, UserInfo } from '@/types'

const router = useRouter()
const userStore = useUserStore()

const buildings = computed(() => userStore.manageBuildings)
const mode = ref<'preference' | 'student'>('preference')
const buildingId = ref<number | undefined>(undefined)
const loading = ref(false)
const assigningRoomId = ref<number | null>(null)

const prefs = reactive({
  earlyGetup: 86,
  earlyBack: 85,
  stability: 80,
  cleanActive: 75
})

const selectedStudentId = ref<number | undefined>(undefined)
const studentOptions = ref<UserInfo[]>([])
const result = ref<MatchRecommendResponse | null>(null)
const activeRoom = ref<MatchRecommendation | null>(null)

const recommendations = computed(() => result.value?.recommendations || [])

function applyPreset(g: number, b: number, s: number, c: number) {
  prefs.earlyGetup = g
  prefs.earlyBack = b
  prefs.stability = s
  prefs.cleanActive = c
  runRecommend()
}

function onModeChange() {
  if (mode.value === 'preference') {
    runRecommend()
  }
}

async function searchStudents(keyword: string) {
  if (!keyword.trim()) return
  const res = await searchUserApi(keyword)
  studentOptions.value = res.data.students || []
}

async function runRecommend() {
  if (mode.value === 'student' && !selectedStudentId.value) {
    ElMessage.warning('请先搜索并选择需要调宿的学生')
    return
  }
  loading.value = true
  try {
    const res = await recommendRoomsApi({
      userId: mode.value === 'student' ? selectedStudentId.value : undefined,
      preferences: mode.value === 'preference' ? { ...prefs } : undefined,
      buildingId: buildingId.value,
      limit: 6
    })
    result.value = res.data
    activeRoom.value = res.data.recommendations[0] || null
  } finally {
    loading.value = false
  }
}

async function handleAssign(room: MatchRecommendation) {
  if (!result.value?.targetStudent) return
  await ElMessageBox.confirm(
    `确认将学生「${result.value.targetStudent.name}」调宿至「${room.buildingName} ${room.roomNumber} 室」（契合度 ${room.matchScore}%）吗？`,
    '智能调宿确认',
    { type: 'warning' }
  )
  assigningRoomId.value = room.roomId
  try {
    await assignStudentRoomApi({
      userId: result.value.targetStudent.id,
      targetRoomId: room.roomId
    })
    ElMessage.success(`已成功调宿至 ${room.buildingName} ${room.roomNumber} 室`)
    await runRecommend()
  } finally {
    assigningRoomId.value = null
  }
}

const radarOption = computed<EChartsOption>(() => {
  const tv = result.value?.targetVector || prefs
  const rv = activeRoom.value?.roomVector || { earlyGetup: 50, earlyBack: 50, stability: 50, cleanActive: 50 }
  return {
    color: ['#981a44', '#1f8a70'],
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    radar: {
      radius: '64%',
      center: ['50%', '46%'],
      indicator: [
        { name: '早起倾向', max: 100 },
        { name: '早归倾向', max: 100 },
        { name: '作息规律度', max: 100 },
        { name: '卫生积极度', max: 100 }
      ]
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: [tv.earlyGetup, tv.earlyBack, tv.stability, tv.cleanActive],
            name: mode.value === 'student' ? result.value?.targetStudent?.name || '目标学生' : '目标偏好',
            areaStyle: { opacity: 0.22 }
          },
          {
            value: [rv.earlyGetup, rv.earlyBack, rv.stability, rv.cleanActive],
            name: activeRoom.value ? `${activeRoom.value.buildingName} ${activeRoom.value.roomNumber}室` : '候选宿舍',
            areaStyle: { opacity: 0.22 }
          }
        ]
      }
    ]
  }
})

onMounted(() => {
  runRecommend()
})
</script>

<style lang="scss" scoped>
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.match-grid {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 18px;
  align-items: start;
}

.control-panel {
  position: sticky;
  top: 76px;
}

.mode-switch {
  width: 100%;
  margin-bottom: 16px;
  display: flex;
  :deep(.el-radio-button) {
    flex: 1;
  }
  :deep(.el-radio-button__inner) {
    width: 100%;
  }
}

.field-block {
  margin-bottom: 14px;
  label {
    display: block;
    font-size: 12px;
    font-weight: 600;
    color: var(--gdut-muted);
    margin-bottom: 6px;
  }
}

.preset-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.slider-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.slider-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  strong {
    color: var(--gdut-primary);
  }
}

.student-badge-box {
  padding: 12px;
  border-radius: 8px;
  background: #f8f5f6;
  border: 1px solid rgba(152, 26, 68, 0.14);
  margin-bottom: 12px;

  .sb-name {
    font-weight: 700;
    font-size: 14px;
  }
  .sb-sub {
    margin-top: 4px;
    font-size: 12px;
    color: var(--gdut-muted);
  }
  .sb-vec {
    margin-top: 8px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    span {
      padding: 2px 8px;
      border-radius: 999px;
      background: #fff;
      font-size: 11px;
      color: var(--gdut-navy);
    }
  }
}

.radar-card {
  margin-bottom: 16px;
}

.radar-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;

  h3 {
    margin: 0;
    font-size: 16px;
  }
  p {
    margin: 4px 0 0;
    font-size: 12px;
    color: var(--gdut-muted);
  }
}

.score-pill {
  padding: 6px 14px;
  border-radius: 10px;
  background: linear-gradient(135deg, #981a44, #c99736);
  color: #fff;
  text-align: center;
  span {
    display: block;
    font-size: 11px;
    opacity: 0.88;
  }
  strong {
    font-size: 20px;
    font-variant-numeric: tabular-nums;
  }
}

.rec-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 13px;
  font-weight: 600;
  .rec-tip {
    font-weight: 400;
    color: var(--gdut-muted);
  }
}

.rec-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.rec-card {
  padding: 16px;
  cursor: pointer;
  transition: border-color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    transform: translateY(-2px);
  }

  &.selected {
    border-color: var(--gdut-primary);
    box-shadow: 0 8px 24px rgba(152, 26, 68, 0.14);
  }
}

.rec-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.rec-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
}

.rank-badge {
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 800;
  background: #e5e7eb;
  color: #374151;

  &.rank-1 {
    background: linear-gradient(135deg, #c99736, #ebca7e);
    color: #53152d;
  }
  &.rank-2 {
    background: #981a44;
    color: #fff;
  }
  &.rank-3 {
    background: #233142;
    color: #fff;
  }
}

.rec-score {
  font-size: 20px;
  font-weight: 800;
  color: var(--gdut-primary);
  font-variant-numeric: tabular-nums;
}

.rec-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--gdut-muted);
  margin-bottom: 10px;
}

.mates-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  font-size: 12px;

  .m-label {
    color: var(--gdut-muted);
  }

  .mate-chip {
    padding: 2px 8px;
    border-radius: 999px;
    background: #f3f4f6;
    color: var(--gdut-navy);
  }
}

.reasons {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 12px;
  font-size: 12px;

  .reason.good {
    color: #11634f;
  }
  .reason.warn {
    color: #b45309;
  }
}

.rec-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 10px;
  border-top: 1px solid #f0f2f5;
}

@media (max-width: 1080px) {
  .match-grid {
    grid-template-columns: 1fr;
  }
  .control-panel {
    position: static;
  }
}

@media (max-width: 720px) {
  .rec-grid {
    grid-template-columns: 1fr;
  }
}
</style>
