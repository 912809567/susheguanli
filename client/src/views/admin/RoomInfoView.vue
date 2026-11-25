<template>
  <div v-loading="loading">
    <h2 class="page-section-title">宿舍信息检索</h2>
    <div class="surface-card selector-bar">
      <GroupSelector v-model="selector" :show-student="false" />
      <el-button type="primary" :disabled="!selector.roomId" @click="searchRoom">
        查看宿舍详情
      </el-button>
    </div>

    <template v-if="roomInfo">
      <div class="room-metrics">
        <div class="surface-card m-card">
          <span>所属宿舍楼</span><strong>{{ roomInfo.building?.name || '--' }}</strong>
        </div>
        <div class="surface-card m-card">
          <span>所在楼层</span><strong>{{ roomInfo.floor?.layer ?? '--' }} 层</strong>
        </div>
        <div class="surface-card m-card">
          <span>房间号</span><strong>{{ roomInfo.number }} 室</strong>
        </div>
        <div class="surface-card m-card">
          <span>入住人数</span><strong>{{ students.length }} / {{ roomInfo.peopleNum }}</strong>
        </div>
      </div>

      <h2 class="page-section-title">宿舍成员</h2>
      <div class="surface-card" style="margin-bottom: 24px">
        <el-table :data="students" stripe>
          <el-table-column label="姓名">
            <template #default="{ row }">
              <span class="link-text" @click="router.push({ name: 'StudentInfo', query: { userId: String(row.id) } })">
                {{ row.name || '未填写' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="account" label="学号" />
          <el-table-column prop="phone" label="手机号" />
          <el-table-column label="入住时间">
            <template #default="{ row }">
              {{ row.checkTime ? dayjs(row.checkTime).format('YYYY-MM-DD') : '--' }}
            </template>
          </el-table-column>
        </el-table>
      </div>

      <h2 class="page-section-title">宿舍评价与打分</h2>
      <div class="surface-card" style="margin-bottom: 18px">
        <el-form :model="evalForm" label-width="80px">
          <el-form-item label="评价内容">
            <el-input v-model="evalForm.note" type="textarea" :rows="2" placeholder="输入宿舍卫生或纪律评语" />
          </el-form-item>
          <el-form-item label="宿舍评分">
            <el-input-number v-model="evalForm.score" :min="1" :max="100" />
            <el-button type="primary" style="margin-left: 16px" @click="submitEvaluate">
              发表评分
            </el-button>
          </el-form-item>
        </el-form>
      </div>

      <div class="eval-list">
        <div v-for="item in evaluates" :key="item.id" class="surface-card eval-item">
          <div class="eval-top">
            <div>
              <strong>{{ item.userName || '管理员' }}</strong>
              <span class="eval-time">{{ dayjs(item.createdAt).format('YYYY-MM-DD HH:mm') }}</span>
            </div>
            <div class="eval-right">
              <el-tag type="warning" effect="dark">{{ item.score }} 分</el-tag>
              <el-button link type="danger" @click="deleteEvaluate(item.id)">删除</el-button>
            </div>
          </div>
          <p class="eval-note">{{ item.note }}</p>
        </div>
        <el-empty v-if="!evaluates.length" description="暂无宿舍评价" />
      </div>
    </template>
    <div v-else class="surface-card">
      <el-empty description="请在上方选择具体宿舍进行查看" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import GroupSelector, { type SelectorState } from '@/components/GroupSelector.vue'
import { addEvaluateApi, getEvaluatesApi, getRoomInfoApi, removeEvaluateApi } from '@/api'
import type { EvaluateItem, RoomItem, UserInfo } from '@/types'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const selector = ref<SelectorState>({})
const roomInfo = ref<RoomItem | null>(null)
const students = ref<UserInfo[]>([])
const evaluates = ref<EvaluateItem[]>([])
const evalForm = reactive({ note: '', score: 90 })

async function fetchRoom(roomId: number) {
  loading.value = true
  try {
    const [rRes, eRes] = await Promise.all([
      getRoomInfoApi(roomId),
      getEvaluatesApi({ roomId })
    ])
    roomInfo.value = rRes.data
    students.value = rRes.data?.users || []
    evaluates.value = eRes.data.evaluates || []
  } finally {
    loading.value = false
  }
}

function searchRoom() {
  if (selector.value.roomId) {
    router.push({ name: 'RoomInfo', query: { roomId: String(selector.value.roomId) } })
  }
}

async function submitEvaluate() {
  if (!roomInfo.value || !evalForm.note.trim()) {
    ElMessage.warning('请填写评价内容')
    return
  }
  await addEvaluateApi({ note: evalForm.note.trim(), score: evalForm.score, roomId: roomInfo.value.id })
  ElMessage.success('评价发布成功')
  evalForm.note = ''
  fetchRoom(roomInfo.value.id)
}

async function deleteEvaluate(id: number) {
  if (!roomInfo.value) return
  await removeEvaluateApi(id)
  ElMessage.success('已删除评价')
  fetchRoom(roomInfo.value.id)
}

watch(
  () => route.query.roomId,
  val => {
    if (val) fetchRoom(Number(val))
  }
)

onMounted(() => {
  if (route.query.roomId) fetchRoom(Number(route.query.roomId))
})
</script>

<style lang="scss" scoped>
.selector-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 22px;
}

.room-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 24px;
}

.m-card {
  span {
    display: block;
    font-size: 12px;
    color: #697586;
  }
  strong {
    display: block;
    margin-top: 6px;
    font-size: 22px;
  }
}

.eval-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.eval-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.eval-time {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

.eval-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.eval-note {
  margin: 10px 0 0;
  color: #3f4a5a;
}

@media (max-width: 768px) {
  .room-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
