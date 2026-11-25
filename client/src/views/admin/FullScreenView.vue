<template>
  <div class="fullscreen-page">
    <div class="top-bar">
      <div>
        <div class="sub">广东工业大学学生宿舍管理系统</div>
        <h1>宿舍数据驾驶舱</h1>
      </div>
      <div class="actions">
        <el-select v-model="buildingId" placeholder="选择宿舍楼" style="width: 180px">
          <el-option v-for="b in buildings" :key="b.id" :label="b.name" :value="b.id" />
        </el-select>
        <el-button @click="router.push('/admin/dashboard')">返回系统</el-button>
      </div>
    </div>

    <DataScreen v-if="buildingId" :building-id="buildingId" :standalone="true" />
    <div v-else class="empty">暂无可展示的宿舍楼数据</div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import DataScreen from '@/components/DataScreen.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const buildings = computed(() => userStore.manageBuildings)
const buildingId = ref<number>(Number(route.query.buildingId) || 0)

watch(
  buildings,
  list => {
    if (!buildingId.value && list.length) {
      buildingId.value = list[0].id
    }
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.fullscreen-page {
  min-height: 100vh;
  padding: 24px 28px;
  background:
    radial-gradient(circle at 12% 12%, rgba(152, 26, 68, 0.36), transparent 32%),
    radial-gradient(circle at 88% 18%, rgba(201, 151, 54, 0.22), transparent 28%),
    linear-gradient(135deg, #121b29, #233142 50%, #53152d);
}

.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 20px;

  .sub {
    color: rgba(255, 255, 255, 0.72);
    font-size: 14px;
  }

  h1 {
    margin: 4px 0 0;
    color: #fff;
    font-size: 30px;
  }
}

.actions {
  display: flex;
  gap: 10px;
}

.empty {
  padding: 120px 0;
  text-align: center;
  color: rgba(255, 255, 255, 0.7);
}
</style>
