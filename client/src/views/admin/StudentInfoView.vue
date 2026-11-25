<template>
  <div v-loading="loading">
    <h2 class="page-section-title">选择学生</h2>
    <div class="surface-card" style="margin-bottom: 22px">
      <el-tabs v-model="searchTab">
        <el-tab-pane label="按学号/姓名搜索" name="account">
          <div class="search-row">
            <el-select
              v-model="searchAccount"
              filterable
              remote
              clearable
              :remote-method="remoteSearchStudent"
              placeholder="输入学号或姓名模糊搜索"
              style="width: 320px"
            >
              <el-option
                v-for="u in studentOptions"
                :key="u.id"
                :label="`${u.name || '未命名'} (${u.account})`"
                :value="u.account"
              />
            </el-select>
            <el-button type="primary" @click="fetchStudent('account', searchAccount)">
              查询档案与画像
            </el-button>
          </div>
        </el-tab-pane>
        <el-tab-pane label="级联选择" name="cascade">
          <div class="search-row">
            <GroupSelector v-model="selector" :show-student="true" />
            <el-button type="primary" @click="fetchStudent('id', selector.userId)">
              查询档案与画像
            </el-button>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>

    <template v-if="studentInfo">
      <h2 class="page-section-title">学生档案与作息行为画像</h2>
      <div class="info-top-grid">
        <div class="surface-card">
          <div class="sub-title">基础信息</div>
          <div class="kv-grid">
            <div><span>姓名</span><strong>{{ studentInfo.name || '未填写' }}</strong></div>
            <div><span>学号</span><strong>{{ studentInfo.account }}</strong></div>
            <div><span>手机号</span><strong>{{ studentInfo.phone || '未填写' }}</strong></div>
            <div>
              <span>注册日期</span>
              <strong>{{ studentInfo.createdAt ? dayjs(studentInfo.createdAt).format('YYYY-MM-DD') : '--' }}</strong>
            </div>
          </div>
        </div>
        <div class="surface-card">
          <div class="sub-title">宿舍归属</div>
          <div class="kv-grid">
            <div><span>宿舍楼</span><strong>{{ studentInfo.buildingName || '未分配' }}</strong></div>
            <div><span>楼层</span><strong>{{ studentInfo.floorLayer ? `${studentInfo.floorLayer} 层` : '--' }}</strong></div>
            <div>
              <span>宿舍号</span>
              <strong
                :class="{ 'link-text': studentInfo.roomId }"
                @click="studentInfo.roomId && router.push({ name: 'RoomInfo', query: { roomId: String(studentInfo.roomId) } })"
              >
                {{ studentInfo.roomNumber ? `${studentInfo.roomNumber} 室` : '--' }}
              </strong>
            </div>
            <div>
              <span>入住日期</span>
              <strong>{{ studentInfo.checkTime ? dayjs(studentInfo.checkTime).format('YYYY-MM-DD') : '--' }}</strong>
            </div>
          </div>
        </div>
      </div>

      <BehaviorProfileCard
        :profile="activeProfile"
        :days="profileDays"
        :loading="profileLoading"
        :clean-prob="studentInfo.cleanProb"
        @change-days="onDaysChange"
      />
    </template>
    <div v-else class="surface-card">
      <el-empty description="请在上方搜索或级联选择学生查看完整作息画像" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import GroupSelector, { type SelectorState } from '@/components/GroupSelector.vue'
import BehaviorProfileCard from '@/components/BehaviorProfileCard.vue'
import {
  getStudentInfoByIdOrAccountApi,
  getUserBehaviorProfileApi,
  searchUserApi
} from '@/api'
import type { BehaviorProfile, UserInfo } from '@/types'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const profileLoading = ref(false)
const searchTab = ref('account')
const searchAccount = ref('')
const studentOptions = ref<UserInfo[]>([])
const selector = ref<SelectorState>({})

const studentInfo = ref<UserInfo | null>(null)
const profileDays = ref(30)
const customProfile = ref<BehaviorProfile | null>(null)

const activeProfile = computed(() => customProfile.value || studentInfo.value?.behaviorProfile || null)

async function remoteSearchStudent(keyword: string) {
  if (!keyword.trim()) return
  const res = await searchUserApi(keyword)
  studentOptions.value = res.data.students || []
}

async function fetchStudent(type: 'id' | 'account', value?: string | number) {
  if (!value) {
    ElMessage.warning(type === 'id' ? '请先在级联选择器中选择学生' : '请先搜索并选择学生学号')
    return
  }
  loading.value = true
  profileDays.value = 30
  customProfile.value = null
  try {
    const res = await getStudentInfoByIdOrAccountApi({ type, value })
    studentInfo.value = res.data
  } finally {
    loading.value = false
  }
}

async function onDaysChange(days: number) {
  if (!studentInfo.value) return
  profileDays.value = days
  profileLoading.value = true
  try {
    const res = await getUserBehaviorProfileApi({ userId: studentInfo.value.id, days })
    customProfile.value = res.data
  } finally {
    profileLoading.value = false
  }
}

watch(
  () => route.query.userId,
  val => {
    if (val) fetchStudent('id', Number(val))
  }
)

onMounted(() => {
  if (route.query.userId) fetchStudent('id', Number(route.query.userId))
})
</script>

<style lang="scss" scoped>
.search-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.info-top-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 18px;
}

.sub-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--gdut-primary);
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid #edf0f4;
}

.kv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;

  span {
    display: block;
    font-size: 12px;
    color: #7b8798;
  }

  strong {
    display: block;
    margin-top: 4px;
    font-size: 16px;
  }
}

@media (max-width: 820px) {
  .info-top-grid {
    grid-template-columns: 1fr;
  }
}
</style>
