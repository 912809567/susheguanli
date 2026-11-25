<template>
  <div class="student-home">
    <!-- 新生首次入住引导 -->
    <div v-if="userStore.isNewStudent" class="surface-card guide-card">
      <h2>欢迎来到智慧宿舍</h2>
      <p class="guide-sub">您尚未绑定宿舍，请完善基础信息并选择空闲宿舍完成入住。</p>
      <el-form ref="guideRef" :model="guideForm" :rules="guideRules" label-position="top">
        <el-form-item label="学生姓名" prop="name">
          <el-input v-model="guideForm.name" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="guideForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="选择宿舍楼">
          <el-select v-model="guideForm.buildingId" style="width: 100%" @change="onBuildingChange">
            <el-option v-for="b in buildings" :key="b.id" :label="b.name" :value="b.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="选择楼层">
          <el-select
            v-model="guideForm.floorId"
            style="width: 100%"
            :disabled="!guideForm.buildingId"
            @change="onFloorChange"
          >
            <el-option v-for="f in floors" :key="f.id" :label="`${f.layer} 层`" :value="f.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="选择宿舍房间" prop="roomId">
          <el-select v-model="guideForm.roomId" style="width: 100%" :disabled="!guideForm.floorId">
            <el-option
              v-for="r in rooms"
              :key="r.id"
              :disabled="r.isFull"
              :label="`${r.number} 室 (${r.currentPeopleNum || 0}/${r.peopleNum}${r.isFull ? ' 已满' : ''})`"
              :value="r.id"
            />
          </el-select>
        </el-form-item>
        <el-button type="primary" :loading="submitting" style="width: 100%" @click="submitGuide">
          确认入住
        </el-button>
      </el-form>
    </div>

    <!-- 已入住学生主页 -->
    <template v-else>
      <div class="dorm-hero">
        <div class="hero-row">
          <div>
            <div class="hero-tag">我的宿舍</div>
            <h2>{{ userStore.building?.name || '--' }} · {{ userStore.room?.number || '--' }} 室</h2>
            <p>{{ userStore.floor?.layer || '--' }} 层 · 同住 {{ roommates.length }} 人</p>
          </div>
          <el-button size="small" round @click="router.push('/student/checkin')">去打卡</el-button>
        </div>
      </div>

      <div class="quick-grid">
        <div class="quick-item" @click="router.push('/student/checkin?tab=getup')">
          <div class="q-icon" style="background: rgba(152,26,68,.12); color: #981a44">
            <el-icon :size="20"><Sunrise /></el-icon>
          </div>
          <span>起床打卡</span>
        </div>
        <div class="quick-item" @click="router.push('/student/checkin?tab=back')">
          <div class="q-icon" style="background: rgba(35,49,66,.12); color: #233142">
            <el-icon :size="20"><Moon /></el-icon>
          </div>
          <span>归宿打卡</span>
        </div>
        <div class="quick-item" @click="router.push('/student/checkin?tab=clean')">
          <div class="q-icon" style="background: rgba(31,138,112,.12); color: #1f8a70">
            <el-icon :size="20"><Brush /></el-icon>
          </div>
          <span>打扫打卡</span>
        </div>
        <div class="quick-item" @click="router.push('/student/behavior')">
          <div class="q-icon" style="background: rgba(201,151,54,.14); color: #c99736">
            <el-icon :size="20"><TrendCharts /></el-icon>
          </div>
          <span>我的画像</span>
        </div>
      </div>

      <CampusAlmanac />

      <div class="surface-card block-card">
        <div class="block-title">同寝室友（{{ roommates.length }}）</div>
        <div class="mate-list">
          <div v-for="m in roommates" :key="m.id" class="mate-item">
            <div class="mate-avatar">{{ (m.name || m.account).slice(0, 1) }}</div>
            <div class="mate-info">
              <strong>{{ m.name || '未命名' }}</strong>
              <span>学号 {{ m.account }} · {{ m.phone || '未留电话' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="surface-card block-card">
        <div class="block-title">宿舍评价记录（{{ evaluates.length }}）</div>
        <div v-if="evaluates.length" class="eval-list">
          <div v-for="e in evaluates" :key="e.id" class="eval-row">
            <div class="eval-head">
              <strong>{{ e.userName || '宿管老师' }}</strong>
              <el-tag type="warning" size="small" effect="dark">{{ e.score }} 分</el-tag>
            </div>
            <p>{{ e.note }}</p>
            <div class="eval-date">{{ dayjs(e.createdAt).format('YYYY-MM-DD HH:mm') }}</div>
          </div>
        </div>
        <el-empty v-else description="暂无宿舍评价" :image-size="64" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useUserStore } from '@/stores/user'
import CampusAlmanac from '@/components/CampusAlmanac.vue'
import {
  getBuildingsApi,
  getEvaluatesApi,
  getFloorsApi,
  getRoomsApi,
  getStudentsApi,
  updateUserInfoApi
} from '@/api'
import type { BuildingItem, EvaluateItem, FloorItem, RoomItem, UserInfo } from '@/types'

const router = useRouter()
const userStore = useUserStore()

const roommates = ref<UserInfo[]>([])
const evaluates = ref<EvaluateItem[]>([])

const guideRef = ref<FormInstance>()
const submitting = ref(false)
const buildings = ref<BuildingItem[]>([])
const floors = ref<FloorItem[]>([])
const rooms = ref<RoomItem[]>([])
const guideForm = reactive({
  name: userStore.user?.name || '',
  phone: userStore.user?.phone || '',
  buildingId: undefined as number | undefined,
  floorId: undefined as number | undefined,
  roomId: undefined as number | undefined
})
const guideRules: FormRules = {
  name: [{ required: true, message: '请填写姓名', trigger: 'blur' }],
  phone: [{ required: true, message: '请填写联系电话', trigger: 'blur' }],
  roomId: [{ required: true, message: '请选择入住房间', trigger: 'change' }]
}

async function onBuildingChange(val?: number) {
  guideForm.floorId = undefined
  guideForm.roomId = undefined
  floors.value = []
  rooms.value = []
  if (val) {
    const res = await getFloorsApi({ buildingId: val })
    floors.value = res.data.floors || []
  }
}

async function onFloorChange(val?: number) {
  guideForm.roomId = undefined
  rooms.value = []
  if (val) {
    const res = await getRoomsApi({ floorId: val })
    rooms.value = res.data.rooms || []
  }
}

async function submitGuide() {
  const ok = await guideRef.value?.validate().catch(() => false)
  if (!ok) return
  submitting.value = true
  try {
    await updateUserInfoApi({
      name: guideForm.name,
      phone: guideForm.phone,
      roomId: guideForm.roomId,
      checkTime: Date.now()
    })
    ElMessage.success('入住绑定成功！')
    await userStore.fetchUserInfo()
    await loadHomeData()
  } finally {
    submitting.value = false
  }
}

async function loadHomeData() {
  if (userStore.isNewStudent) {
    const res = await getBuildingsApi()
    buildings.value = res.data.buildings || []
    return
  }
  const roomId = userStore.room?.id
  if (!roomId) return
  const [mRes, eRes] = await Promise.all([
    getStudentsApi({ roomId }),
    getEvaluatesApi({ roomId })
  ])
  roommates.value = mRes.data.users || []
  evaluates.value = eRes.data.evaluates || []
}

onMounted(loadHomeData)
</script>

<style lang="scss" scoped>
.guide-card {
  margin-top: 8px;
  h2 {
    margin: 0 0 6px;
  }
  .guide-sub {
    margin: 0 0 18px;
    color: #697586;
    font-size: 13px;
  }
}

.dorm-hero {
  margin-bottom: 14px;
  padding: 18px 20px;
  border-radius: 14px;
  background: #fff;
  box-shadow: var(--gdut-shadow);
  border: 1px solid var(--gdut-border);
}

.hero-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;

  .hero-tag {
    font-size: 12px;
    color: var(--gdut-primary);
    font-weight: 700;
  }

  h2 {
    margin: 4px 0 4px;
    font-size: 20px;
  }

  p {
    margin: 0;
    font-size: 13px;
    color: #697586;
  }
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 16px;
}

.quick-item {
  background: #fff;
  border-radius: 12px;
  padding: 14px 8px;
  text-align: center;
  border: 1px solid var(--gdut-border);
  box-shadow: 0 8px 20px rgba(35, 49, 66, 0.05);
  cursor: pointer;

  .q-icon {
    width: 42px;
    height: 42px;
    border-radius: 12px;
    margin: 0 auto 8px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  span {
    font-size: 12px;
    font-weight: 600;
    color: var(--gdut-navy);
  }
}

.block-card {
  margin-bottom: 14px;
  padding: 18px;
}

.block-title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 12px;
}

.mate-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mate-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8f6f7;
}

.mate-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: linear-gradient(135deg, #981a44, #c99736);
  color: #fff;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.mate-info {
  strong {
    display: block;
    font-size: 14px;
  }
  span {
    display: block;
    margin-top: 2px;
    font-size: 12px;
    color: #697586;
  }
}

.eval-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.eval-row {
  padding: 12px;
  border-radius: 10px;
  background: #f8f6f7;

  .eval-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  p {
    margin: 8px 0 6px;
    font-size: 13px;
    color: #3f4a5a;
  }

  .eval-date {
    font-size: 11px;
    color: #8c96a6;
  }
}
</style>
