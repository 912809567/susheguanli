<template>
  <div class="behavior-view">
    <BehaviorProfileCard
      title="我的作息行为画像"
      :profile="profile"
      :days="days"
      :loading="loading"
      :clean-prob="cleanProb"
      @change-days="onChangeDays"
    />

    <div v-if="profile" class="surface-card tips-card">
      <div class="tips-title">个性化作息建议</div>
      <ul class="tips-list">
        <li v-for="tip in suggestions" :key="tip">{{ tip }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import BehaviorProfileCard from '@/components/BehaviorProfileCard.vue'
import { getUserBehaviorProfileApi, getUserProbabilityApi } from '@/api'
import type { BehaviorProfile } from '@/types'

const days = ref(30)
const loading = ref(false)
const profile = ref<BehaviorProfile | null>(null)
const cleanProb = ref<string>('0')

const suggestions = computed(() => {
  const p = profile.value
  if (!p) return []
  const list: string[] = []
  if (p.profileTypeCode === 'insufficient') {
    list.push('近期打卡样本偏少，建议坚持每日起床与归宿打卡，系统将为你生成更准确的作息画像。')
  }
  if (p.getup.earlyRate < 0.5 && p.getup.count > 0) {
    list.push(`近 ${days.value} 天平均起床时间为 ${p.getup.avgTime}，建议将闹钟提前 20–30 分钟以提升上午精力。`)
  }
  if (p.back.earlyRate < 0.5 && p.back.count > 0) {
    list.push(`近 ${days.value} 天平均归寝时间为 ${p.back.avgTime}，尽量在 22:00 前返回宿舍并减少睡前刷手机。`)
  }
  if (!p.stable && p.getup.count > 0 && p.back.count > 0) {
    list.push('你的作息时间波动较大，周末尽量不要比工作日推迟超过 1.5 小时起床。')
  }
  if (!list.length) {
    list.push('你的整体作息节奏非常健康规律，继续保持早睡早起的好习惯！')
  }
  return list
})

async function loadData(targetDays = days.value) {
  loading.value = true
  try {
    const [pRes, probRes] = await Promise.all([
      getUserBehaviorProfileApi({ days: targetDays }),
      getUserProbabilityApi()
    ])
    profile.value = pRes.data
    cleanProb.value = probRes.data.clean
  } finally {
    loading.value = false
  }
}

function onChangeDays(val: number) {
  days.value = val
  loadData(val)
}

onMounted(() => loadData(30))
</script>

<style lang="scss" scoped>
.tips-card {
  margin-top: 14px;
  padding: 18px;
}

.tips-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--gdut-primary);
  margin-bottom: 10px;
}

.tips-list {
  margin: 0;
  padding-left: 18px;
  color: #4b5668;
  font-size: 13px;
  line-height: 1.85;
}
</style>
