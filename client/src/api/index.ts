import request from '@/utils/request'
import type {
  ApiResponse,
  BehaviorProfile,
  BuildingHeatmapData,
  BuildingItem,
  CleanerItem,
  DashboardScreenData,
  EvaluateItem,
  FloorItem,
  GateEvent,
  MatchRecommendResponse,
  MatchVector,
  RecordRow,
  RecordType,
  RoomItem,
  UserInfo
} from '@/types'

// ===== 用户与认证 =====
export const loginApi = (data: { account: string; password: string }) =>
  request.post<any, ApiResponse<{ token: string }>>('/user/login', data)

export const registerApi = (data: { account: string; password: string }) =>
  request.post<any, ApiResponse<UserInfo>>('/user/register', data)

export const getUserInfoApi = () =>
  request.get<any, ApiResponse<UserInfo>>('/user/info')

export const updateUserInfoApi = (data: {
  name?: string
  phone?: string
  roomId?: number | null
  checkTime?: number | null
  password?: string
}) => request.post<any, ApiResponse<UserInfo>>('/user/updateInfo', data)

export const getStudentsApi = (params?: {
  buildingId?: number
  floorId?: number
  roomId?: number
}) => request.get<any, ApiResponse<{ users: UserInfo[] }>>('/user/getStudents', { params })

export const searchAdminApi = (keywords: string) =>
  request.get<any, ApiResponse<{ admins: UserInfo[]; total: number }>>('/user/searchAdmin', {
    params: { keywords }
  })

export const searchUserApi = (keywords: string) =>
  request.get<any, ApiResponse<{ students: UserInfo[]; total: number }>>('/user/searchUser', {
    params: { keywords }
  })

export const addAdminApi = (data: {
  name: string
  account: string
  phone: string
  password: string
  role: 'admin' | 'superAdmin'
}) => request.post<any, ApiResponse<UserInfo>>('/user/addAdmin', data)

export const getAdminTableDataApi = () =>
  request.get<any, ApiResponse<{ admins: UserInfo[]; total: number }>>('/user/getAdminTableData')

export const getStudentInfoByIdOrAccountApi = (params: {
  type: 'id' | 'account'
  value: string | number
}) =>
  request.get<any, ApiResponse<UserInfo>>('/user/getStudentInfoByIdOrAccount', { params })

// ===== 宿舍楼 / 楼层 / 宿舍 / 保洁员 =====
export const getBuildingsApi = () =>
  request.get<any, ApiResponse<{ buildings: BuildingItem[] }>>('/building/getBuildings')

export const getManageBuildingsApi = () =>
  request.get<any, ApiResponse<{ buildings: BuildingItem[]; role: string }>>(
    '/building/getManageBuildings'
  )

export const getBuildingInfoApi = (buildingId: number) =>
  request.get<any, ApiResponse<BuildingItem>>('/building/getBuildingInfo', {
    params: { buildingId }
  })

export const addBuildingWithRoomApi = (data: {
  name: string
  floorCount: number
  roomCount: number
}) => request.post<any, ApiResponse<BuildingItem>>('/building/addBuildingWithRoom', data)

export const delBuildingApi = (id: number) =>
  request.delete<any, ApiResponse<any>>('/building/delBuilding', { params: { id } })

export const getBuildingAdminsApi = (buildingId: number) =>
  request.get<any, ApiResponse<{ admins: UserInfo[]; total: number }>>(
    '/building/getAdminTableData',
    { params: { buildingId } }
  )

export const addAdminToBuildingApi = (adminAccount: string, buildingId: number) =>
  request.post<any, ApiResponse<any>>('/building/addAdminToBuilding', {
    adminAccount,
    buildingId
  })

export const removeBuildingAdminApi = (adminId: number, buildingId: number) =>
  request.delete<any, ApiResponse<{ effectRow: number }>>('/building/removeBuildingAdmin', {
    params: { adminId, buildingId }
  })

export const getBuildingCleanersApi = (buildingId: number) =>
  request.get<any, ApiResponse<{ cleaners: CleanerItem[]; total: number }>>(
    '/building/getCleanerTableData',
    { params: { buildingId } }
  )

export const addCleanerApi = (data: { name: string; phone: string; buildingId: number }) =>
  request.post<any, ApiResponse<CleanerItem>>('/cleaner/addCleaner', data)

export const delCleanerApi = (cleanerId: number) =>
  request.delete<any, ApiResponse<{ effectRow: number }>>('/cleaner/delCleaner', {
    params: { cleanerId }
  })

export const getFloorsApi = (params: { buildingId: number }) =>
  request.get<any, ApiResponse<{ floors: FloorItem[] }>>('/floor/getFloors', { params })

export const getFloorsDetailApi = (buildingId: number) =>
  request.get<any, ApiResponse<{ floors: FloorItem[]; count: number }>>('/floor/getFloorsDetail', {
    params: { buildingId }
  })

export const addCleanerToFloorApi = (floorId: number, cleanerId: number | '') =>
  request.post<any, ApiResponse<FloorItem>>('/floor/addCleanerToFloor', { floorId, cleanerId })

export const getRoomsApi = (params?: { buildingId?: number; floorId?: number; layer?: number }) =>
  request.get<any, ApiResponse<{ rooms: RoomItem[] }>>('/room/getRooms', { params })

export const getRoomInfoApi = (roomId: number) =>
  request.get<any, ApiResponse<RoomItem>>('/room/getRoomInfo', { params: { roomId } })

// ===== 宿舍评价 =====
export const getEvaluatesApi = (params: { roomId?: number; userId?: number }) =>
  request.get<any, ApiResponse<{ evaluates: EvaluateItem[] }>>('/evaluate/getEvaluates', {
    params
  })

export const addEvaluateApi = (data: { note: string; score: number; roomId: number }) =>
  request.post<any, ApiResponse<EvaluateItem>>('/evaluate/addEvaluate', data)

export const removeEvaluateApi = (evaluateId: number) =>
  request.delete<any, ApiResponse<any>>('/evaluate/removeEvaluate', { params: { evaluateId } })

// ===== 记录、作息画像与大屏 =====
export const addRecordApi = (type: RecordType) =>
  request.post<any, ApiResponse<{ done: boolean; type: RecordType }>>('/record/addRecord', { type })

export const getUserRecordsApi = (params: {
  type: RecordType
  userId?: number
  days: number
  pure?: boolean
}) =>
  request.get<any, ApiResponse<{ records: RecordRow[]; type: RecordType }>>(
    '/record/getUserRecords',
    { params }
  )

export const getRoomRecordsApi = (params: {
  type: RecordType
  roomId: number
  days: number
  pure?: boolean
}) =>
  request.get<any, ApiResponse<{ records: RecordRow[]; type: RecordType }>>(
    '/record/getRoomRecords',
    { params }
  )

export const getLineChartDataApi = (params: { type: 'getup' | 'back'; roomId: number }) =>
  request.get<
    any,
    ApiResponse<{ charData: { columns: string[]; rows: Record<string, any>[] }; type: string }>
  >('/record/getLineChartData', { params })

export const getUserBehaviorProfileApi = (params: { userId?: number; days?: number }) =>
  request.get<any, ApiResponse<BehaviorProfile>>('/record/getUserBehaviorProfile', { params })

export const getUserProbabilityApi = (userId?: number) =>
  request.get<any, ApiResponse<{ getup: string; back: string; clean: string }>>(
    '/record/getUserProbability',
    { params: { userId } }
  )

export const getDashboardScreenDataApi = (params: {
  buildingId: number
  trendDays?: number
  profileDays?: number
}) =>
  request.get<any, ApiResponse<DashboardScreenData>>('/record/getDashboardScreenData', { params })

export const getRecordTableDataApi = (params: {
  type: RecordType
  current?: number
  step?: number
  buildingId?: number
  floorId?: number
  roomId?: number
  userId?: number
  startTime?: number
  endTime?: number
}) =>
  request.get<
    any,
    ApiResponse<{ current: number; step: number; type: RecordType; count: number; rows: RecordRow[] }>
  >('/record/getRecordTableData', { params })

// ===== 智能分宿匹配 / 房态热力图 / 门禁模拟 =====
export const recommendRoomsApi = (data: {
  userId?: number
  preferences?: MatchVector
  buildingId?: number
  limit?: number
}) => request.post<any, ApiResponse<MatchRecommendResponse>>('/match/recommend', data)

export const assignStudentRoomApi = (data: { userId: number; targetRoomId: number }) =>
  request.post<any, ApiResponse<any>>('/match/assign', data)

export const getBuildingHeatmapApi = (buildingId: number) =>
  request.get<any, ApiResponse<BuildingHeatmapData>>('/floor/getHeatmap', {
    params: { buildingId }
  })

export const simulateGateApi = (data: {
  buildingId?: number
  userId?: number
  type?: RecordType | 'random'
}) => request.post<any, ApiResponse<GateEvent>>('/gate/simulate', data)

export const getRecentGateEventsApi = () =>
  request.get<any, ApiResponse<{ events: GateEvent[]; onlineClients: number }>>('/gate/recent')
