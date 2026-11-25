<template>
  <div class="login-page">
    <div class="login-card">
      <div class="card-accent" />
      <div class="brand-header">
        <div class="brand-emblem">广工</div>
        <h1>广东工业大学宿舍管理系统</h1>
        <p>智慧宿管与学生作息行为画像平台</p>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" size="large" @submit.prevent="onSubmit">
        <el-form-item prop="account">
          <el-input
            v-model="form.account"
            placeholder="请输入学号 / 职工号"
            prefix-icon="User"
            clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="请输入密码"
            prefix-icon="Lock"
            @keyup.enter="onSubmit"
          />
        </el-form-item>

        <el-form-item v-if="registerMode" prop="repassword">
          <el-input
            v-model="form.repassword"
            type="password"
            show-password
            placeholder="请再次确认密码"
            prefix-icon="Lock"
            @keyup.enter="onSubmit"
          />
        </el-form-item>

        <el-button
          type="primary"
          :loading="loading"
          class="submit-btn"
          @click="onSubmit"
        >
          {{ registerMode ? '立即注册学生账号' : '登 录' }}
        </el-button>
      </el-form>

      <div class="footer-links">
        <span class="toggle-link" @click="toggleMode">
          {{ registerMode ? '已有账号？返回登录' : '新生首次使用？学生注册' }}
        </span>
      </div>

      <div v-if="!registerMode" class="demo-bar">
        <span class="demo-label">快速体验</span>
        <div class="demo-btns">
          <el-button size="small" plain round @click="fillDemo('superAdmin', '123456')">
            超级管理员
          </el-button>
          <el-button size="small" plain round @click="fillDemo('admin', '123456')">
            楼栋管理员
          </el-button>
          <el-button size="small" plain round @click="fillDemo('123456', '123456')">
            学生端 H5
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { registerApi } from '@/api'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const registerMode = ref(false)

const form = reactive({
  account: '',
  password: '',
  repassword: ''
})

const rules: FormRules = {
  account: [{ required: true, message: '请输入学号或职工号', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不少于 6 位', trigger: 'blur' }
  ],
  repassword: [
    {
      validator: (_rule, value, cb) => {
        if (registerMode.value && value !== form.password) {
          cb(new Error('两次输入的密码不一致'))
        } else {
          cb()
        }
      },
      trigger: 'blur'
    }
  ]
}

function toggleMode() {
  registerMode.value = !registerMode.value
  form.repassword = ''
  formRef.value?.clearValidate()
}

function fillDemo(account: string, password: string) {
  form.account = account
  form.password = password
}

async function onSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    if (registerMode.value) {
      await registerApi({ account: form.account.trim(), password: form.password })
      ElMessage.success('注册成功，请登录')
      registerMode.value = false
      form.repassword = ''
    } else {
      await userStore.login(form.account, form.password)
      const info = await userStore.fetchUserInfo()
      const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
      const fallback = info.role === 'student' ? '/student/home' : '/admin/dashboard'
      await router.replace(redirect && !redirect.startsWith('/login') ? redirect : fallback)
    }
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  position: relative;
  overflow: hidden;
  background-image: url('@/assets/login-bg.jpg');
  background-size: cover;
  background-position: center;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      125deg,
      rgba(78, 14, 37, 0.72) 0%,
      rgba(26, 39, 56, 0.62) 55%,
      rgba(16, 25, 38, 0.56) 100%
    );
  }
}

.login-card {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 420px;
  padding: 36px 34px 28px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.65);
  box-shadow: 0 24px 64px rgba(10, 16, 28, 0.36);
  overflow: hidden;
}

.card-accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #981a44, #c99736, #1f8a70);
}

.brand-header {
  text-align: center;
  margin-bottom: 24px;

  .brand-emblem {
    width: 46px;
    height: 46px;
    margin: 0 auto 12px;
    border-radius: 12px;
    background: linear-gradient(135deg, #981a44, #c99736);
    color: #fff;
    font-weight: 800;
    font-size: 15px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 8px 18px rgba(152, 26, 68, 0.28);
  }

  h1 {
    margin: 0;
    font-size: 21px;
    font-weight: 700;
    color: var(--gdut-navy);
  }

  p {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--gdut-muted);
  }
}

.submit-btn {
  width: 100%;
  height: 42px;
  font-size: 15px;
  font-weight: 700;
  margin-top: 4px;
  letter-spacing: 2px;
}

.footer-links {
  margin-top: 14px;
  text-align: center;
}

.toggle-link {
  font-size: 13px;
  color: var(--gdut-primary);
  cursor: pointer;
  &:hover {
    text-decoration: underline;
  }
}

.demo-bar {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed #dcdfe6;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;

  .demo-label {
    font-size: 12px;
    color: var(--gdut-muted);
  }

  .demo-btns {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
  }
}
</style>
