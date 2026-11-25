import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getToken } from '@/utils/request'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/screen',
    name: 'FullScreen',
    component: () => import('@/views/admin/FullScreenView.vue'),
    meta: { title: '宿舍数据驾驶舱', roles: ['admin', 'superAdmin'] }
  },
  // 管理端 PC 布局
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    redirect: '/admin/dashboard',
    meta: { roles: ['admin', 'superAdmin'] },
    children: [
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/DashboardView.vue'),
        meta: { title: '管理概览', roles: ['admin', 'superAdmin'] }
      },
      {
        path: 'admins',
        name: 'AdminManage',
        component: () => import('@/views/admin/AdminManageView.vue'),
        meta: { title: '管理员管理', roles: ['superAdmin'] }
      },
      {
        path: 'buildings',
        name: 'BuildingManage',
        component: () => import('@/views/admin/BuildingManageView.vue'),
        meta: { title: '宿舍楼管理', roles: ['superAdmin'] }
      },
      {
        path: 'floors',
        name: 'FloorManage',
        component: () => import('@/views/admin/FloorManageView.vue'),
        meta: { title: '楼栋房态热力图', roles: ['admin', 'superAdmin'] }
      },
      {
        path: 'match',
        name: 'RoomMatch',
        component: () => import('@/views/admin/RoomMatchView.vue'),
        meta: { title: '智能分宿匹配', roles: ['admin', 'superAdmin'] }
      },
      {
        path: 'rooms',
        name: 'RoomInfo',
        component: () => import('@/views/admin/RoomInfoView.vue'),
        meta: { title: '宿舍信息', roles: ['admin', 'superAdmin'] }
      },
      {
        path: 'students',
        name: 'StudentInfo',
        component: () => import('@/views/admin/StudentInfoView.vue'),
        meta: { title: '学生信息与作息画像', roles: ['admin', 'superAdmin'] }
      },
      {
        path: 'records/:type',
        name: 'RecordManage',
        component: () => import('@/views/admin/RecordManageView.vue'),
        meta: { title: '记录查看', roles: ['admin', 'superAdmin'] }
      },
      {
        path: 'profile',
        name: 'AdminProfile',
        component: () => import('@/views/shared/ProfileView.vue'),
        meta: { title: '个人中心', roles: ['admin', 'superAdmin'] }
      }
    ]
  },
  // 学生端 Mobile-First H5 布局
  {
    path: '/student',
    component: () => import('@/layouts/StudentLayout.vue'),
    redirect: '/student/home',
    meta: { roles: ['student'] },
    children: [
      {
        path: 'home',
        name: 'StudentHome',
        component: () => import('@/views/student/HomeView.vue'),
        meta: { title: '我的宿舍', roles: ['student'] }
      },
      {
        path: 'checkin',
        name: 'StudentCheckin',
        component: () => import('@/views/student/CheckinView.vue'),
        meta: { title: '每日打卡', roles: ['student'] }
      },
      {
        path: 'behavior',
        name: 'StudentBehavior',
        component: () => import('@/views/student/BehaviorView.vue'),
        meta: { title: '我的作息画像', roles: ['student'] }
      },
      {
        path: 'profile',
        name: 'StudentProfile',
        component: () => import('@/views/shared/ProfileView.vue'),
        meta: { title: '个人中心', roles: ['student'] }
      }
    ]
  },
  // 兼容旧版路由入口重定向
  { path: '/', redirect: '/dashboard' },
  { path: '/dashboard', name: 'RootDispatch', component: () => import('@/views/LoginView.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach(async to => {
  document.title = to.meta?.title
    ? `${to.meta.title} - 广东工业大学学生宿舍管理系统`
    : '广东工业大学学生宿舍管理系统'

  const userStore = useUserStore()
  const hasToken = Boolean(getToken())

  if (!hasToken) {
    if (to.meta?.public) return true
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (!userStore.loaded) {
    try {
      await userStore.fetchUserInfo()
    } catch {
      userStore.logout()
      return { path: '/login' }
    }
  }

  const homePath = userStore.isStudent ? '/student/home' : '/admin/dashboard'

  if (to.path === '/login' || to.path === '/dashboard' || to.path === '/') {
    return homePath
  }

  const allowedRoles = to.meta?.roles as string[] | undefined
  if (allowedRoles && !allowedRoles.includes(userStore.role)) {
    return homePath
  }

  return true
})

export default router
