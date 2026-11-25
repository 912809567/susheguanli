<template>
  <div>
    <h2 class="page-section-title">创建宿舍楼</h2>
    <div class="surface-card" style="margin-bottom: 24px">
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" inline>
        <el-form-item label="宿舍楼名称" prop="name">
          <el-input v-model="addForm.name" placeholder="例如：西五" />
        </el-form-item>
        <el-form-item label="楼层数" prop="floorCount">
          <el-input-number v-model="addForm.floorCount" :min="1" :max="30" />
        </el-form-item>
        <el-form-item label="每层房间数" prop="roomCount">
          <el-input-number v-model="addForm.roomCount" :min="1" :max="50" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="creating" @click="handleCreateBuilding">
            批量创建楼栋与房间
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <h2 class="page-section-title">宿舍楼一览（{{ buildings.length }}）</h2>
    <div v-loading="loading" class="building-grid">
      <div v-for="(b, idx) in buildings" :key="b.id" class="building-card">
        <div class="b-header">
          <span>NO.{{ idx + 1 }} {{ b.name }}</span>
        </div>
        <div class="b-stats">
          <div><span>楼层数</span><strong>{{ b.floorCount ?? 0 }}</strong></div>
          <div><span>房间数</span><strong>{{ b.roomCount ?? 0 }}</strong></div>
          <div><span>学生数</span><strong>{{ b.studentCount ?? 0 }}</strong></div>
        </div>
        <div class="b-actions">
          <el-button size="small" type="warning" plain @click="openAdminDialog(b)">管理员</el-button>
          <el-button size="small" type="primary" plain @click="openCleanerDialog(b)">保洁员</el-button>
          <el-button size="small" type="danger" plain @click="handleDeleteBuilding(b)">删除</el-button>
        </div>
      </div>
    </div>

    <!-- 分配管理员弹窗 -->
    <el-dialog v-model="adminDialog" :title="`${selected?.name || ''} · 管理员管理`" width="680px">
      <el-table :data="buildingAdmins" stripe size="small" style="margin-bottom: 16px">
        <el-table-column prop="name" label="姓名" />
        <el-table-column prop="account" label="职工号" />
        <el-table-column prop="phone" label="电话" />
        <el-table-column label="操作" width="90">
          <template #default="{ row }">
            <el-button link type="danger" @click="handleRemoveAdmin(row.id)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="inline-add">
        <el-select
          v-model="selectedAdminAccount"
          filterable
          remote
          :remote-method="searchAdmins"
          placeholder="输入管理员姓名或职工号搜索"
          style="flex: 1"
        >
          <el-option
            v-for="a in adminOptions"
            :key="a.id"
            :label="`${a.name} (${a.account})`"
            :value="a.account"
          />
        </el-select>
        <el-button type="primary" @click="handleAssignAdmin">添加管理员</el-button>
      </div>
    </el-dialog>

    <!-- 保洁员弹窗 -->
    <el-dialog v-model="cleanerDialog" :title="`${selected?.name || ''} · 保洁员管理`" width="680px">
      <el-table :data="cleaners" stripe size="small" style="margin-bottom: 16px">
        <el-table-column prop="name" label="姓名" />
        <el-table-column prop="phone" label="电话" />
        <el-table-column label="操作" width="90">
          <template #default="{ row }">
            <el-button link type="danger" @click="handleDeleteCleaner(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-form :model="cleanerForm" inline>
        <el-form-item label="姓名">
          <el-input v-model="cleanerForm.name" placeholder="保洁员姓名" />
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="cleanerForm.phone" placeholder="联系电话" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleAddCleaner">添加保洁员</el-button>
        </el-form-item>
      </el-form>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import {
  addAdminToBuildingApi,
  addBuildingWithRoomApi,
  addCleanerApi,
  delBuildingApi,
  delCleanerApi,
  getBuildingAdminsApi,
  getBuildingCleanersApi,
  getBuildingsApi,
  removeBuildingAdminApi,
  searchAdminApi
} from '@/api'
import { useUserStore } from '@/stores/user'
import type { BuildingItem, CleanerItem, UserInfo } from '@/types'

const userStore = useUserStore()
const loading = ref(false)
const creating = ref(false)
const addFormRef = ref<FormInstance>()
const buildings = ref<BuildingItem[]>([])
const selected = ref<BuildingItem | null>(null)

const addForm = reactive({ name: '', floorCount: 6, roomCount: 10 })
const addRules: FormRules = {
  name: [{ required: true, message: '请输入宿舍楼名称', trigger: 'blur' }]
}

const adminDialog = ref(false)
const cleanerDialog = ref(false)
const buildingAdmins = ref<UserInfo[]>([])
const adminOptions = ref<UserInfo[]>([])
const selectedAdminAccount = ref('')
const cleaners = ref<CleanerItem[]>([])
const cleanerForm = reactive({ name: '', phone: '' })

async function fetchBuildings() {
  loading.value = true
  try {
    const res = await getBuildingsApi()
    buildings.value = res.data.buildings || []
  } finally {
    loading.value = false
  }
}

async function handleCreateBuilding() {
  const ok = await addFormRef.value?.validate().catch(() => false)
  if (!ok) return
  creating.value = true
  try {
    await addBuildingWithRoomApi({ ...addForm })
    ElMessage.success('宿舍楼及房间批量创建成功')
    addForm.name = ''
    await Promise.all([fetchBuildings(), userStore.fetchUserInfo()])
  } finally {
    creating.value = false
  }
}

async function handleDeleteBuilding(b: BuildingItem) {
  await ElMessageBox.confirm(`确认删除宿舍楼「${b.name}」吗？该楼学生将被移出房间。`, '删除确认', {
    type: 'warning'
  })
  await delBuildingApi(b.id)
  ElMessage.success('删除成功')
  await Promise.all([fetchBuildings(), userStore.fetchUserInfo()])
}

async function openAdminDialog(b: BuildingItem) {
  selected.value = b
  selectedAdminAccount.value = ''
  adminDialog.value = true
  const res = await getBuildingAdminsApi(b.id)
  buildingAdmins.value = res.data.admins || []
}

async function searchAdmins(query: string) {
  if (!query.trim()) return
  const res = await searchAdminApi(query)
  adminOptions.value = res.data.admins || []
}

async function handleAssignAdmin() {
  if (!selected.value || !selectedAdminAccount.value) return
  await addAdminToBuildingApi(selectedAdminAccount.value, selected.value.id)
  ElMessage.success('添加成功')
  const res = await getBuildingAdminsApi(selected.value.id)
  buildingAdmins.value = res.data.admins || []
}

async function handleRemoveAdmin(adminId: number) {
  if (!selected.value) return
  await removeBuildingAdminApi(adminId, selected.value.id)
  ElMessage.success('移除成功')
  const res = await getBuildingAdminsApi(selected.value.id)
  buildingAdmins.value = res.data.admins || []
}

async function openCleanerDialog(b: BuildingItem) {
  selected.value = b
  cleanerDialog.value = true
  const res = await getBuildingCleanersApi(b.id)
  cleaners.value = res.data.cleaners || []
}

async function handleAddCleaner() {
  if (!selected.value || !cleanerForm.name || !cleanerForm.phone) {
    ElMessage.warning('请填写完整保洁员姓名与电话')
    return
  }
  await addCleanerApi({ ...cleanerForm, buildingId: selected.value.id })
  ElMessage.success('添加成功')
  cleanerForm.name = ''
  cleanerForm.phone = ''
  const res = await getBuildingCleanersApi(selected.value.id)
  cleaners.value = res.data.cleaners || []
}

async function handleDeleteCleaner(id: number) {
  if (!selected.value) return
  await delCleanerApi(id)
  ElMessage.success('删除成功')
  const res = await getBuildingCleanersApi(selected.value.id)
  cleaners.value = res.data.cleaners || []
}

onMounted(fetchBuildings)
</script>

<style lang="scss" scoped>
.building-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 18px;
}

.building-card {
  background: #fff;
  border-radius: 12px;
  border: 1px solid var(--gdut-border);
  box-shadow: var(--gdut-shadow);
  overflow: hidden;
}

.b-header {
  padding: 16px 20px;
  background: linear-gradient(135deg, #981a44, #233142);
  color: #fff;
  font-size: 18px;
  font-weight: 700;
}

.b-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 16px;
  text-align: center;
  border-bottom: 1px solid #edf0f4;

  span {
    display: block;
    font-size: 12px;
    color: #7b8798;
  }

  strong {
    display: block;
    margin-top: 4px;
    font-size: 20px;
    color: var(--gdut-navy);
  }
}

.b-actions {
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.inline-add {
  display: flex;
  gap: 10px;
}
</style>
