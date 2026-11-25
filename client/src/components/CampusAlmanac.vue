<template>
  <section class="campus-almanac">
    <div class="almanac-left">
      <div class="date-row">
        <span class="kicker">今日校园黄历</span>
        <strong class="date-num">{{ todayText }}</strong>
      </div>
      <p class="quote">{{ fortune.quote }}</p>
    </div>

    <div class="almanac-right">
      <div class="pill-line">
        <span class="badge good">宜</span>
        <div class="pills">
          <span v-for="item in fortune.good" :key="item" class="pill good">{{ item }}</span>
        </div>
      </div>
      <div class="pill-line">
        <span class="badge bad">忌</span>
        <div class="pills">
          <span v-for="item in fortune.bad" :key="item" class="pill bad">{{ item }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'

const goodItems = [
  '早八不迟到',
  '去图书馆占座',
  '整理宿舍桌面',
  '主动倒垃圾',
  '复习专业课',
  '和室友拼饭',
  '洗晒床单',
  '提交实验报告',
  '运动二十分钟',
  '给手机充满电'
]

const badItems = [
  '熬夜赶作业',
  '外卖盒堆三天',
  '门禁前极限冲刺',
  '忘带校园卡',
  '宿舍音量过大',
  '拖延洗衣服',
  '空腹喝冰美式',
  'ddl 前才开始',
  '占座不学习',
  '群消息已读不回'
]

const quotes = [
  '今天适合把小事提前做完，晚上会感谢白天的自己。',
  '宿舍整洁度上升，学习效率也会偷偷跟着上升。',
  '保持一点点自律，就能少一点点狼狈。',
  '今日幸运地点：离插座最近的位置。',
  '不要和闹钟讲道理，它只是负责叫醒未来的你。',
  '打扫不是妥协，是给生活重新开局。',
  '今天的你适合稳一点，别把所有事留给晚上。',
  '如果一定要摆烂，也请摆得有计划。'
]

function pick(list: string[], seed: number, count: number): string[] {
  const result: string[] = []
  let index = seed % list.length
  while (result.length < count) {
    const item = list[index % list.length]
    if (!result.includes(item)) result.push(item)
    index += (seed % 3) + 2
  }
  return result
}

const todayText = computed(() => dayjs().format('YYYY-MM-DD'))

const fortune = computed(() => {
  const d = new Date()
  const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  return {
    good: pick(goodItems, seed, 3),
    bad: pick(badItems, seed + 7, 3),
    quote: quotes[seed % quotes.length]
  }
})
</script>

<style lang="scss" scoped>
.campus-almanac {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 16px;
  padding: 14px 20px;
  border: 1px solid var(--gdut-border);
  border-radius: 10px;
  background: linear-gradient(95deg, rgba(152, 26, 68, 0.055) 0%, rgba(201, 151, 54, 0.04) 45%, #fff 100%);
  box-shadow: var(--gdut-shadow);
}

.almanac-left {
  min-width: 0;
  flex: 1;
}

.date-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.kicker {
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--gdut-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}

.date-num {
  font-size: 16px;
  color: var(--gdut-navy);
  font-variant-numeric: tabular-nums;
}

.quote {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--gdut-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.almanac-right {
  display: flex;
  flex-direction: column;
  gap: 7px;
  flex-shrink: 0;
}

.pill-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.badge {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &.good {
    background: var(--gdut-green);
    color: #fff;
  }

  &.bad {
    background: var(--gdut-primary);
    color: #fff;
  }
}

.pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pill {
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;

  &.good {
    color: #11634f;
    background: rgba(31, 138, 112, 0.1);
  }

  &.bad {
    color: #981a44;
    background: rgba(152, 26, 68, 0.08);
  }
}

@media (max-width: 900px) {
  .campus-almanac {
    flex-direction: column;
    align-items: flex-start;
  }
  .quote {
    white-space: normal;
  }
}
</style>
