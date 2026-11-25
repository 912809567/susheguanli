<template>
  <div>
    <h2 class="page-section-title">添加管理员</h2>
    <div class="surface-card" style="margin-bottom: 24px">
      <el-form ref="formRef" :model="form" :rules="rules" inline>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="职工号" prop="account">
          <el-input v-model="form.account" placeholder="登录账号" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="form.phone" placeholder="手机号" />
        </el-form-item>
        <el-form-item label="初始密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="至少 6 位" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" style="width: 140px">
            <el-option label="楼栋管理员" value="admin" />
            <el-option label="超级管理员" value="superAdmin" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="handleAdd">创建管理员</el-button>
        </el-form-item>
      </el-form>
    </div>

    <h2 class="page-section-title">管理员列表（{{ admins.length }}）</h2>
    <div v-loading="loading" class="surface-card">
      <el-table :data="admins" stripe>
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="account" label="职工号" width="140" />
        <el-table-column prop="phone" label="联系电话" width="140" />
        <el-table-column label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="row.role === 'superAdmin' ? 'danger' : 'primary'" size="small">
              {{ row.role === 'superAdmin' ? '超级管理员' : '楼栋管理员' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="管辖宿舍楼">
          <template #default="{ row }">
            <template v-if="row.role === 'superAdmin'">
              <el-tag type="success" size="small">全部宿舍楼</el-tag>
            </template>
            <template v-else-if="row.buildings?.length">
              <el-tag
                v-for="b in row.buildings"
                :key="b.id"
                size="small"
                style="margin-right: 6px"
              >
                {{ b.name }}
              </el-tag>
            </template>
            <span v-else style="color: #909399">暂未分配</span>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { addAdminApi, getAdminTableDataApi } from '@/api'
import type { UserInfo } from '@/types'

const loading = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const admins = ref<UserInfo[]>([])

const form = reactive({
  name: '',
  account: '',
  phone: '',
  password: '',
  role: 'admin' as 'admin' | 'superAdmin'
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  account: [{ required: true, message: '请输入职工号', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入初始密码', trigger: 'blur' },
    { min: 6, message: '密码不少于 6 位', trigger: 'blur' }
  ]
}

async function fetchAdmins() {
  loading.value = true
  try {
    const res = await getAdminTableDataApi()
    admins.value = res.data.admins || []
  } finally {
    loading.value = false
  }
}

async function handleAdd() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  submitting.value = true
  try {
    await addAdminApi({ ...form })
    ElMessage.success('管理员创建成功')
    formRef.value?.resetFields()
    fetchAdmins()
  } finally {
    submitting.value = false
  }
}

onMounted(fetchAdmins)
</script>
