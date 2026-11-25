export type UserRole = 'student' | 'admin' | 'superAdmin'
export type RecordType = 'getup' | 'back' | 'clean'

export interface ApiResponse<T = any> {
  success: boolean
  msg?: string
  data: T
}

export interface BuildingItem {
  id: number
  name: string
  floorCount?: number
  roomCount?: number
  studentCount?: number
  createdAt?: string
}

export interface FloorItem {
  id: number
  layer: number
  buildingId: number
  cleanerId?: number | null
  cleaner?: CleanerItem | null
  rooms?: RoomItem[]
}

export interface RoomItem {
  id: number
  number: number
  status: number
  peopleNum: number
  floorId: number
  buildingId: number
  currentPeopleNum?: number
  studentCount?: number
  isFull?: boolean
  floor?: FloorItem
  building?: BuildingItem
  users?: UserInfo[]
}

export interface CleanerItem {
  id: number
  name: string
  phone: string
  buildingId: number
}

export interface EvaluateItem {
  id: number
  note: string
  score: number
  userId: number
  roomId: number
  userName?: string
  createdAt: string
}

export interface BehaviorDimension {
  count: number
  earlyCount: number
  lateCount: number
  coverage: number
  earlyRate: number
  avgTime: string
  stdMinutes: number | null
  stable: boolean
  label: string
}

export interface BehaviorProfile {
  userId: number
  days: number
  startDate: string
  endDate: string
  windowMode: string
  coverage: number
  getup: BehaviorDimension
  back: BehaviorDimension
  stable: boolean
  profileType: string
  profileTypeCode: string
  riskLevel: 'success' | 'info' | 'warning' | 'danger'
  riskText: string
  confidenceLevel: 'none' | 'low' | 'high'
  confidenceText: string
}

export interface UserInfo {
  id: number
  account: string
  name?: string
  phone?: string
  role: UserRole
  roomId?: number | null
  checkTime?: string | null
  createdAt?: string
  token?: string
  room?: RoomItem | null
  floor?: FloorItem | null
  building?: BuildingItem | null
  buildings?: BuildingItem[]
  roomNumber?: number | null
  floorId?: number | null
  floorLayer?: number | null
  buildingId?: number | null
  buildingName?: string | null
  getupProb?: string
  backProb?: string
  cleanProb?: string
  behaviorProfile?: BehaviorProfile
}

export interface RecordRow {
  id: number | string
  userId: number
  roomId: number
  account?: string
  name?: string
  userName?: string
  roomNumber?: number | null
  floorLayer?: number | null
  buildingName?: string
  date: string
  time: string | null
  early: boolean | null
  createdAt: string
}

export interface FocusStudentItem {
  userId: number
  name: string
  account: string
  roomId: number
  roomNumber: number | string
  profileType: string
  riskLevel: 'danger' | 'warning'
  reason: string
  riskText: string
  getupEarlyRate: number
  backEarlyRate: number
  avgGetupTime: string
  avgBackTime: string
  coverage: number
  score: number
}

export interface DashboardScreenData {
  building: {
    id: number
    name: string
    floorCount: number
    roomCount: number
    studentCount: number
  }
  counts: {
    getup: number
    back: number
    clean: number
  }
  rates: {
    getupEarlyRate: number
    backEarlyRate: number
    cleanRate: number
  }
  latestDate: string
  trend: Array<{
    fullDate: string
    date: string
    getup: number
    back: number
    clean: number
  }>
  profileDistribution: Array<{
    type: string
    count: number
  }>
  focusStudents: FocusStudentItem[]
  totalFocusCount: number
}

export interface MatchVector {
  earlyGetup: number
  earlyBack: number
  stability: number
  cleanActive: number
}

export interface MatchRecommendation {
  roomId: number
  roomNumber: number
  buildingId: number
  buildingName: string
  floorLayer: number | null
  occupantCount: number
  peopleNum: number
  freeBeds: number
  roomStyle: string
  matchScore: number
  roomVector: MatchVector
  highlights: string[]
  cautions: string[]
  roommates: Array<{ id: number; name: string; account: string }>
}

export interface MatchRecommendResponse {
  mode: 'student' | 'preference'
  targetStudent: {
    id: number
    name: string
    account: string
    currentRoom: string
  } | null
  targetVector: MatchVector
  totalCandidates: number
  recommendations: MatchRecommendation[]
}

export interface HeatmapStudent {
  id: number
  name: string
  account: string
  phone: string
  profileLabel: string
  riskLevel: 'success' | 'info' | 'warning' | 'danger'
  getupEarlyRate: number | null
  backEarlyRate: number | null
}

export interface HeatmapRoom {
  id: number
  number: number
  peopleNum: number
  studentCount: number
  occupancyRate: number
  avgRiskScore: number
  highRiskCount: number
  cleanedToday: boolean
  cleanCount7d: number
  latestScore: number | null
  latestNote: string
  students: HeatmapStudent[]
}

export interface HeatmapFloor {
  id: number
  layer: number
  cleanerId: number | null
  cleaner?: CleanerItem | null
  rooms: HeatmapRoom[]
}

export interface BuildingHeatmapData {
  summary: {
    totalRooms: number
    totalBeds: number
    totalStudents: number
    occupancyRate: number
    highRiskRooms: number
    cleanedTodayRooms: number
  }
  floors: HeatmapFloor[]
}

export interface GateEvent {
  id: string
  type: RecordType
  actionLabel: string
  statusTag: string
  persisted: boolean
  userId: number
  studentName: string
  account: string
  buildingId: number
  buildingName: string
  roomId: number
  roomNumber: number
  time: string
  date: string
}
