<template>
  <div class="profile-view">
    <h2 class="page-section-title">个人中心</h2>
    <div class="profile-grid">
      <div class="surface-card user-summary">
        <div class="big-avatar">{{ avatarChar }}</div>
        <h3>{{ userStore.displayName }}</h3>
        <el-tag effect="dark">{{ roleLabel }}</el-tag>
        <div class="meta-list">
          <div><span>账号</span><strong>{{ userStore.user?.account }}</strong></div>
          <div><span>手机号</span><strong>{{ userStore.user?.phone || '未填写' }}</strong></div>
          <div v-if="userStore.building">
            <span>所在宿舍</span>
            <strong>{{ userStore.building.name }} · {{ userStore.room?.number }} 室</strong>
          </div>
        </div>
        <el-button type="danger" plain style="width: 100%; margin-top: 18px" @click="handleLogout">
          退出当前账号
        </el-button>
      </div>

      <div class="surface-card">
        <h3 style="margin-top: 0">修改资料与密码</h3>
        <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
          <el-form-item label="姓名" prop="name">
            <el-input v-model="form.name" placeholder="请输入姓名" />
          </el-form-item>
          <el-form-item label="手机号" prop="phone">
            <el-input v-model="form.phone" placeholder="请输入联系电话" />
          </el-form-item>
          <el-form-item label="新密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              show-password
              placeholder="不修改密码请留空（至少 6 位）"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="saving" @click="handleSave">保存修改</el-button>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { updateUserInfoApi } from '@/api'

const router = useRouter()
const userStore = useUserStore()
const formRef = ref<FormInstance>()
const saving = ref(false)

const form = reactive({
  name: userStore.user?.name || '',
  phone: userStore.user?.phone || '',
  password: ''
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  password: [
    {
      validator: (_r, val, cb) => {
        if (val && val.length < 6) cb(new Error('新密码长度至少 6 位'))
        else cb()
      },
      trigger: 'blur'
    }
  ]
}

const avatarChar = computed(() => (userStore.displayName || '用').slice(0, 1).toUpperCase())
const roleLabel = computed(() => {
  if (userStore.role === 'superAdmin') return '超级管理员'
  if (userStore.role === 'admin') return '楼栋管理员'
  return '在校学生'
})

async function handleSave() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  saving.value = true
  try {
    await updateUserInfoApi({
      name: form.name,
      phone: form.phone,
      password: form.password || undefined
    })
    await userStore.fetchUserInfo()
    form.password = ''
    ElMessage.success('个人资料已更新')
  } finally {
    saving.value = false
  }
}

function handleLogout() {
  userStore.logout()
  router.replace('/login')
}
</script>

<style lang="scss" scoped>
.profile-grid {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 20px;
}

.user-summary {
  text-align: center;

  .big-avatar {
    width: 72px;
    height: 72px;
    margin: 0 auto 12px;
    border-radius: 50%;
    background: linear-gradient(135deg, #981a44, #c99736);
    color: #fff;
    font-size: 28px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  h3 {
    margin: 0 0 8px;
  }
}

.meta-list {
  margin-top: 18px;
  text-align: left;
  border-top: 1px solid #edf0f4;
  padding-top: 12px;

  > div {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    font-size: 13px;
    span {
      color: #7b8798;
    }
  }
}

@media (max-width: 768px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
