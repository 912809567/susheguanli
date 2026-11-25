<template>
  <div class="group-selector">
    <el-select
      v-model="model.buildingId"
      placeholder="选择宿舍楼"
      clearable
      @change="onBuildingChange"
    >
      <el-option v-for="b in buildings" :key="b.id" :label="b.name" :value="b.id" />
    </el-select>

    <el-select
      v-model="model.floorId"
      placeholder="选择楼层"
      clearable
      :disabled="!model.buildingId"
      @change="onFloorChange"
    >
      <el-option v-for="f in floors" :key="f.id" :label="`${f.layer} 层`" :value="f.id" />
    </el-select>

    <el-select
      v-model="model.roomId"
      placeholder="选择宿舍"
      clearable
      :disabled="!model.floorId"
      @change="onRoomChange"
    >
      <el-option v-for="r in rooms" :key="r.id" :label="`${r.number} 室`" :value="r.id" />
    </el-select>

    <el-select
      v-if="showStudent"
      v-model="model.userId"
      placeholder="选择学生"
      clearable
      :disabled="!model.roomId"
    >
      <el-option
        v-for="u in students"
        :key="u.id"
        :label="`${u.name || u.account} (${u.account})`"
        :value="u.id"
      />
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUserStore } from '@/stores/user'
import { getFloorsApi, getRoomsApi, getStudentsApi } from '@/api'
import type { FloorItem, RoomItem, UserInfo } from '@/types'

export interface SelectorState {
  buildingId?: number
  floorId?: number
  roomId?: number
  userId?: number
}

const props = withDefaults(
  defineProps<{
    modelValue: SelectorState
    showStudent?: boolean
  }>(),
  {
    showStudent: true
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: SelectorState): void
}>()

const userStore = useUserStore()
const buildings = computed(() => userStore.manageBuildings)
const floors = ref<FloorItem[]>([])
const rooms = ref<RoomItem[]>([])
const students = ref<UserInfo[]>([])

const model = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val)
})

async function onBuildingChange(val?: number) {
  model.value.floorId = undefined
  model.value.roomId = undefined
  model.value.userId = undefined
  floors.value = []
  rooms.value = []
  students.value = []
  if (val) {
    const res = await getFloorsApi({ buildingId: val })
    floors.value = res.data.floors || []
  }
}

async function onFloorChange(val?: number) {
  model.value.roomId = undefined
  model.value.userId = undefined
  rooms.value = []
  students.value = []
  if (val) {
    const res = await getRoomsApi({ floorId: val })
    rooms.value = res.data.rooms || []
  }
}

async function onRoomChange(val?: number) {
  model.value.userId = undefined
  students.value = []
  if (val && props.showStudent) {
    const res = await getStudentsApi({ roomId: val })
    students.value = res.data.users || []
  }
}

onMounted(() => {
  if (model.value.buildingId) {
    getFloorsApi({ buildingId: model.value.buildingId }).then(res => {
      floors.value = res.data.floors || []
    })
  }
})
</script>

<style scoped>
.group-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}
.group-selector :deep(.el-select) {
  width: 170px;
}
@media (max-width: 640px) {
  .group-selector :deep(.el-select) {
    width: 100%;
  }
}
</style>
