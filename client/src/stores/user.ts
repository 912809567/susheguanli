import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getManageBuildingsApi, getUserInfoApi, loginApi } from '@/api'
import { getToken, removeToken, setToken } from '@/utils/request'
import type { BuildingItem, FloorItem, RoomItem, UserInfo, UserRole } from '@/types'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(getToken())
  const user = ref<UserInfo | null>(null)
  const room = ref<RoomItem | null>(null)
  const floor = ref<FloorItem | null>(null)
  const building = ref<BuildingItem | null>(null)
  const manageBuildings = ref<BuildingItem[]>([])
  const loaded = ref<boolean>(false)

  const role = computed<UserRole | ''>(() => user.value?.role || '')
  const isAdmin = computed(() => role.value === 'admin' || role.value === 'superAdmin')
  const isSuperAdmin = computed(() => role.value === 'superAdmin')
  const isStudent = computed(() => role.value === 'student')
  const isNewStudent = computed(() => isStudent.value && !room.value)
  const displayName = computed(() => user.value?.name || user.value?.account || '未登录')

  async function login(account: string, password: string) {
    const res = await loginApi({ account: account.trim(), password })
    token.value = res.data.token
    setToken(res.data.token)
    loaded.value = false
  }

  async function fetchUserInfo() {
    const res = await getUserInfoApi()
    const data = res.data
    if (data.token) {
      token.value = data.token
      setToken(data.token)
    }
    room.value = data.room || null
    floor.value = data.floor || null
    building.value = data.building || null
    user.value = data
    loaded.value = true

    if (data.role === 'admin' || data.role === 'superAdmin') {
      try {
        const bRes = await getManageBuildingsApi()
        manageBuildings.value = bRes.data.buildings || []
      } catch {
        manageBuildings.value = []
      }
    } else {
      manageBuildings.value = []
    }
    return data
  }

  function logout() {
    token.value = ''
    user.value = null
    room.value = null
    floor.value = null
    building.value = null
    manageBuildings.value = []
    loaded.value = false
    removeToken()
  }

  return {
    token,
    user,
    room,
    floor,
    building,
    manageBuildings,
    loaded,
    role,
    isAdmin,
    isSuperAdmin,
    isStudent,
    isNewStudent,
    displayName,
    login,
    fetchUserInfo,
    logout
  }
})
