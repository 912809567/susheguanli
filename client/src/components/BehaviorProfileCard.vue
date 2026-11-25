<template>
  <div v-loading="loading" class="behavior-card surface-card">
    <div class="card-head">
      <div>
        <div class="card-title">{{ title }}</div>
        <div v-if="profile" class="card-sub">
          统计区间 {{ profile.startDate }} ~ {{ profile.endDate }} · 覆盖率
          {{ formatPct(profile.coverage) }} · {{ profile.confidenceText }}
        </div>
      </div>
      <div class="head-actions">
        <el-radio-group :model-value="days" size="small" @change="onDaysChange">
          <el-radio-button :value="7">近 7 天</el-radio-button>
          <el-radio-button :value="30">近 30 天</el-radio-button>
          <el-radio-button :value="90">近 90 天</el-radio-button>
        </el-radio-group>
        <el-tag v-if="profile" :type="tagType(profile.riskLevel)" effect="dark">
          {{ profile.profileType }}
        </el-tag>
      </div>
    </div>

    <template v-if="profile">
      <el-alert
        :title="profile.riskText"
        :type="alertType(profile.riskLevel)"
        :closable="false"
        show-icon
        style="margin-bottom: 16px"
      />

      <div class="dim-grid">
        <div class="dim-box">
          <div class="dim-top">
            <span>早起指数</span>
            <strong>{{ formatPct(profile.getup.earlyRate) }}</strong>
          </div>
          <el-progress :percentage="pctNum(profile.getup.earlyRate)" color="#981a44" />
          <div class="dim-meta">
            <span>记录 {{ profile.getup.count }} 天</span>
            <span>覆盖率 {{ formatPct(profile.getup.coverage) }}</span>
            <span>平均 {{ profile.getup.avgTime }}</span>
            <span>波动 {{ formatStd(profile.getup.stdMinutes) }}</span>
            <span>{{ profile.getup.label }}</span>
          </div>
        </div>

        <div class="dim-box">
          <div class="dim-top">
            <span>早归指数</span>
            <strong>{{ formatPct(profile.back.earlyRate) }}</strong>
          </div>
          <el-progress :percentage="pctNum(profile.back.earlyRate)" status="success" />
          <div class="dim-meta">
            <span>记录 {{ profile.back.count }} 天</span>
            <span>覆盖率 {{ formatPct(profile.back.coverage) }}</span>
            <span>平均 {{ profile.back.avgTime }}</span>
            <span>波动 {{ formatStd(profile.back.stdMinutes) }}</span>
            <span>{{ profile.back.label }}</span>
          </div>
        </div>

        <div v-if="cleanProb !== undefined" class="dim-box">
          <div class="dim-top">
            <span>宿舍卫生参与度</span>
            <strong>{{ formatPct(cleanProb) }}</strong>
          </div>
          <el-progress :percentage="pctNum(cleanProb)" color="#c99736" />
          <div class="dim-meta">
            <span>{{ cleanSummary }}</span>
            <span>作息稳定性：{{ profile.stable ? '较稳定' : '存在波动' }}</span>
          </div>
        </div>
      </div>
    </template>
    <el-empty v-else description="暂无作息画像数据" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { BehaviorProfile } from '@/types'

const props = withDefaults(
  defineProps<{
    profile: BehaviorProfile | null
    days: number
    loading?: boolean
    cleanProb?: string | number
    title?: string
  }>(),
  {
    loading: false,
    title: '作息行为画像与卫生参与分析'
  }
)

const emit = defineEmits<{
  (e: 'change-days', days: number): void
}>()

function onDaysChange(val: any) {
  emit('change-days', Number(val))
}

function pctNum(val: string | number | undefined) {
  const n = Number(((Number(val) || 0) * 100).toFixed(1))
  return Math.max(0, Math.min(100, n))
}

function formatPct(val: string | number | undefined) {
  return `${pctNum(val)}%`
}

function formatStd(std: number | null) {
  return std === null || std === undefined ? '--' : `±${Math.round(std)} 分钟`
}

function tagType(level: BehaviorProfile['riskLevel']) {
  return level || 'info'
}

function alertType(level: BehaviorProfile['riskLevel']) {
  return level === 'danger' ? 'error' : level || 'info'
}

const cleanSummary = computed(() => {
  const r = Number(props.cleanProb) || 0
  if (r >= 0.4) return '卫生参与积极'
  if (r >= 0.15) return '卫生参与正常'
  return '卫生参与频次偏低'
})
</script>

<style lang="scss" scoped>
.card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.card-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--gdut-primary);
}

.card-sub {
  margin-top: 4px;
  font-size: 12px;
  color: #697586;
}

.head-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.dim-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 14px;
}

.dim-box {
  padding: 16px;
  border-radius: 10px;
  border: 1px solid #eceef4;
  background: #fcfbfd;
}

.dim-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;

  span {
    font-weight: 600;
    color: #525f70;
  }

  strong {
    font-size: 22px;
    color: var(--gdut-navy);
  }
}

.dim-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;

  span {
    padding: 3px 8px;
    border-radius: 999px;
    font-size: 12px;
    color: #5d6a7c;
    background: rgba(35, 49, 66, 0.055);
  }
}
</style>
