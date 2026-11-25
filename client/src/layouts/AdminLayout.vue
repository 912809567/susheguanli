<template>
  <div class="admin-layout">
    <aside class="sidebar" :class="{ collapsed: isCollapsed }">
      <div class="brand" @click="router.push('/admin/dashboard')">
        <div class="brand-badge">广工</div>
        <div v-if="!isCollapsed" class="brand-text">
          <div class="brand-name">宿舍管理系统</div>
          <div class="brand-sub">GDUT Dormitory</div>
        </div>
      </div>

      <el-menu
        :default-active="route.path"
        :collapse="isCollapsed"
        router
        background-color="transparent"
        text-color="rgba(255,255,255,0.82)"
        active-text-color="#ffffff"
        class="side-menu"
      >
        <el-menu-item index="/admin/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <span>管理概览</span>
        </el-menu-item>

        <el-menu-item v-if="userStore.isSuperAdmin" index="/admin/admins">
          <el-icon><UserFilled /></el-icon>
          <span>管理员管理</span>
        </el-menu-item>

        <el-menu-item v-if="userStore.isSuperAdmin" index="/admin/buildings">
          <el-icon><OfficeBuilding /></el-icon>
          <span>宿舍楼管理</span>
        </el-menu-item>

        <el-menu-item index="/admin/floors">
          <el-icon><Grid /></el-icon>
          <span>房态热力图</span>
        </el-menu-item>

        <el-menu-item index="/admin/match">
          <el-icon><MagicStick /></el-icon>
          <span>智能分宿匹配</span>
        </el-menu-item>

        <el-menu-item index="/admin/rooms">
          <el-icon><House /></el-icon>
          <span>宿舍信息</span>
        </el-menu-item>

        <el-menu-item index="/admin/students">
          <el-icon><User /></el-icon>
          <span>学生信息与画像</span>
        </el-menu-item>

        <el-sub-menu index="records">
          <template #title>
            <el-icon><Notebook /></el-icon>
            <span>记录查看</span>
          </template>
          <el-menu-item index="/admin/records/getup">起床记录</el-menu-item>
          <el-menu-item index="/admin/records/back">归宿记录</el-menu-item>
          <el-menu-item index="/admin/records/clean">清扫记录</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </aside>

    <div class="main-shell">
      <header class="topbar">
        <div class="topbar-left">
          <el-button text class="collapse-btn" @click="isCollapsed = !isCollapsed">
            <el-icon :size="18">
              <Expand v-if="isCollapsed" />
              <Fold v-else />
            </el-icon>
          </el-button>
          <span class="crumb-title">{{ route.meta?.title || '管理概览' }}</span>
        </div>

        <div class="topbar-right">
          <a class="api-doc-link" href="/api/docs" target="_blank">
            <el-icon><Document /></el-icon>
            <span>API 文档</span>
          </a>
          <div class="divider" />
          <el-dropdown trigger="click" @command="handleCommand">
            <div class="user-chip">
              <div class="avatar-circle">{{ avatarChar }}</div>
              <div class="user-meta">
                <span class="user-name">{{ userStore.displayName }}</span>
                <span v-if="showRoleSub" class="user-role">{{ roleText }}</span>
              </div>
              <el-icon class="caret"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人中心</el-dropdown-item>
                <el-dropdown-item command="screen">独立数据大屏</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="content-area">
        <div class="content-container">
          <router-view />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const isCollapsed = ref(false)

const avatarChar = computed(() => (userStore.displayName || '管').slice(0, 1).toUpperCase())
const roleText = computed(() => (userStore.isSuperAdmin ? '超级管理员' : '楼栋管理员'))
const showRoleSub = computed(() => userStore.displayName !== roleText.value)

function handleCommand(cmd: string) {
  if (cmd === 'profile') {
    router.push('/admin/profile')
  } else if (cmd === 'screen') {
    window.open(router.resolve('/screen').href, '_blank')
  } else if (cmd === 'logout') {
    userStore.logout()
    router.replace('/login')
  }
}
</script>

<style lang="scss" scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  width: 220px;
  flex-shrink: 0;
  overflow-y: auto;
  background: linear-gradient(180deg, #981a44 0%, #6a1130 100%);
  color: #fff;
  transition: width 0.2s ease;
  box-shadow: 4px 0 20px rgba(74, 24, 42, 0.14);
  z-index: 30;

  &.collapsed {
    width: 64px;
  }
}

.brand {
  height: 58px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  cursor: pointer;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.brand-badge {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, #c99736, #f3d592);
  color: #53152d;
  font-size: 12px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-text {
  line-height: 1.2;
  white-space: nowrap;
}

.brand-name {
  font-size: 15px;
  font-weight: 700;
}

.brand-sub {
  font-size: 10px;
  opacity: 0.7;
  margin-top: 2px;
}

.side-menu {
  border-right: 0;
  padding: 10px 8px;

  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    height: 44px;
    line-height: 44px;
    border-radius: 8px;
    margin-bottom: 4px;
    font-size: 14px;
  }

  :deep(.el-menu-item.is-active) {
    background: rgba(255, 255, 255, 0.18);
    font-weight: 600;
    box-shadow: inset 3px 0 0 #e6ba60;
  }

  :deep(.el-menu-item:hover),
  :deep(.el-sub-menu__title:hover) {
    background: rgba(255, 255, 255, 0.11);
  }
}

.main-shell {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  height: 58px;
  padding: 0 24px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--gdut-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 20;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.collapse-btn {
  padding: 6px;
  color: #4b5563;
}

.crumb-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--gdut-navy);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.api-doc-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: #4b5563;
  text-decoration: none;
  padding: 6px 10px;
  border-radius: 6px;
  transition: all 0.15s ease;

  &:hover {
    color: var(--gdut-primary);
    background: var(--gdut-primary-soft);
  }
}

.divider {
  width: 1px;
  height: 18px;
  background: #e5e7eb;
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 8px;
  transition: background 0.15s ease;

  &:hover {
    background: #f3f4f6;
  }
}

.avatar-circle {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, #981a44, #c99736);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.user-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.user-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--gdut-navy);
}

.user-role {
  font-size: 11px;
  color: var(--gdut-muted);
}

.caret {
  font-size: 12px;
  color: var(--gdut-muted);
}

.content-area {
  flex: 1;
  padding: 20px 24px 36px;
  background: var(--gdut-bg);
}

.content-container {
  max-width: 1360px;
  margin: 0 auto;
}

@media (max-width: 768px) {
  .content-area {
    padding: 14px;
  }
  .api-doc-link,
  .divider,
  .user-meta {
    display: none;
  }
}
</style>
