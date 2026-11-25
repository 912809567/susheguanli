<template>
  <div class="student-h5-shell">
    <header class="h5-header">
      <div class="header-inner">
        <div>
          <div class="school-sub">广东工业大学 · 智慧宿舍学生端</div>
          <h1>{{ route.meta?.title || '我的宿舍' }}</h1>
        </div>
        <div class="header-user" @click="router.push('/student/profile')">
          <div class="avatar">{{ avatarChar }}</div>
        </div>
      </div>
    </header>

    <main class="h5-body">
      <router-view />
    </main>

    <nav class="h5-tabbar">
      <div
        v-for="tab in tabs"
        :key="tab.path"
        class="tab-item"
        :class="{ active: route.path === tab.path }"
        @click="router.push(tab.path)"
      >
        <el-icon :size="20">
          <component :is="tab.icon" />
        </el-icon>
        <span>{{ tab.label }}</span>
      </div>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const avatarChar = computed(() => (userStore.displayName || '学').slice(0, 1).toUpperCase())

const tabs = [
  { path: '/student/home', label: '宿舍', icon: 'House' },
  { path: '/student/checkin', label: '打卡', icon: 'AlarmClock' },
  { path: '/student/behavior', label: '画像', icon: 'TrendCharts' },
  { path: '/student/profile', label: '我的', icon: 'User' }
]
</script>

<style lang="scss" scoped>
.student-h5-shell {
  min-height: 100vh;
  background: var(--gdut-bg);
  padding-bottom: 78px;
}

.h5-header {
  background: linear-gradient(135deg, #981a44 0%, #233142 100%);
  color: #fff;
  padding: 20px 18px 26px;
  border-radius: 0 0 22px 22px;
  box-shadow: 0 12px 28px rgba(74, 24, 42, 0.2);
}

.header-inner {
  max-width: 720px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.school-sub {
  font-size: 12px;
  opacity: 0.8;
}

h1 {
  margin: 4px 0 0;
  font-size: 22px;
  color: #fff;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.22);
  border: 2px solid rgba(255, 255, 255, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  cursor: pointer;
}

.h5-body {
  max-width: 720px;
  margin: -14px auto 0;
  padding: 0 14px 20px;
}

.h5-tabbar {
  position: fixed;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  width: 100%;
  max-width: 720px;
  height: 62px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  border-top: 1px solid var(--gdut-border);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  z-index: 30;
  box-shadow: 0 -6px 20px rgba(35, 49, 66, 0.06);
}

.tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  color: #7d8999;
  font-size: 11px;
  cursor: pointer;

  &.active {
    color: var(--gdut-primary);
    font-weight: 700;
  }
}
</style>
