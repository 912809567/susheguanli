import axios from 'axios'
import { ElMessage } from 'element-plus'
import type { ApiResponse } from '@/types'

const TOKEN_KEY = 'dormitory_jwt_token'

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

let isRedirecting401 = false

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 15000
})

service.interceptors.request.use(
  config => {
    const token = getToken()
    if (token) {
      config.headers.Authorization = token
    }
    return config
  },
  error => Promise.reject(error)
)

service.interceptors.response.use(
  response => {
    const res = response.data as ApiResponse
    if (response.status !== 200 || !res.success) {
      ElMessage.error(res?.msg || '请求失败')
      return Promise.reject(new Error(res?.msg || 'Error'))
    }
    return res as any
  },
  error => {
    const status = error?.response?.status
    const serverMsg = error?.response?.data?.msg

    if (status === 401) {
      if (!isRedirecting401) {
        isRedirecting401 = true
        ElMessage.warning(serverMsg || '登录已过期，请重新登录')
        removeToken()
        const currentHash = window.location.hash.replace(/^#/, '')
        if (!currentHash.startsWith('/login')) {
          window.location.hash = `#/login?redirect=${encodeURIComponent(currentHash || '/')}`
        }
        setTimeout(() => {
          isRedirecting401 = false
        }, 1200)
      }
      return Promise.reject(error)
    }

    const fallback = !error?.response
      ? '网络连接异常，请确认后端服务已启动'
      : error.message || '服务繁忙，请稍后重试'
    ElMessage.error(serverMsg || fallback)
    return Promise.reject(error)
  }
)

export default service
