const { Op } = require("sequelize")
const moment = require("moment")
const db = require("../db/index")
const {
  User,
  Room,
  Floor,
  Building,
  GetupRecord,
  BackRecord,
  CleanRecord
} = require("../model")
const cache = require("../utils/cache")

const GETUP_EARLY_HOUR = 8
const BACK_EARLY_HOUR = 22
const BACK_MIDNIGHT_CUTOFF = 5

function isGetupEarly(date) {
  return moment(date).hours() < GETUP_EARLY_HOUR
}

function isBackEarly(date) {
  const h = moment(date).hours()
  return h >= BACK_MIDNIGHT_CUTOFF && h < BACK_EARLY_HOUR
}

function toMinutes(date, shiftMidnight = false) {
  const m = moment(date)
  let h = m.hours()
  if (shiftMidnight && h < BACK_MIDNIGHT_CUTOFF) h += 24
  return h * 60 + m.minutes()
}

function stdDev(nums) {
  if (!nums.length) return 60
  const avg = nums.reduce((a, b) => a + b, 0) / nums.length
  const v = nums.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / nums.length
  return Math.sqrt(v)
}

function clampScore(v) {
  return Math.max(0, Math.min(100, Math.round(v)))
}

/**
 * 从某学生的 30 天记录提取 4 维作息特征向量（0~100）：
 * [早起倾向, 早归倾向, 作息规律度, 卫生积极度]
 */
function buildStudentVector(getupList, backList, cleanCount) {
  const earlyGetup = getupList.length
    ? (getupList.filter(r => isGetupEarly(r.createdAt)).length / getupList.length) * 100
    : 50
  const earlyBack = backList.length
    ? (backList.filter(r => isBackEarly(r.createdAt)).length / backList.length) * 100
    : 50

  const gStd = getupList.length >= 2 ? stdDev(getupList.map(r => toMinutes(r.createdAt))) : 60
  const bStd = backList.length >= 2 ? stdDev(backList.map(r => toMinutes(r.createdAt, true))) : 60
  const avgStd = (gStd + bStd) / 2
  const stability = 100 - (avgStd / 150) * 100

  // 近 30 天打扫 5 次即达到满分 100
  const cleanActive = Math.min(100, (cleanCount / 5) * 100)

  return {
    earlyGetup: clampScore(earlyGetup),
    earlyBack: clampScore(earlyBack),
    stability: clampScore(stability),
    cleanActive: clampScore(cleanActive)
  }
}

function vectorToArray(v) {
  return [v.earlyGetup, v.earlyBack, v.stability, v.cleanActive]
}

/**
 * 综合契合度算法：0.55 * 加权余弦相似度 + 0.45 * (1 - 归一化欧氏距离)
 */
function computeCompatibility(vecA, vecB) {
  const a = vectorToArray(vecA)
  const b = vectorToArray(vecB)
  const weights = [1.2, 1.3, 1.0, 0.8]

  let dot = 0
  let normA = 0
  let normB = 0
  let sqDiff = 0
  let maxSq = 0

  for (let i = 0; i < 4; i++) {
    const wa = (a[i] + 5) * weights[i]
    const wb = (b[i] + 5) * weights[i]
    dot += wa * wb
    normA += wa * wa
    normB += wb * wb
    sqDiff += weights[i] * Math.pow(a[i] - b[i], 2)
    maxSq += weights[i] * 10000
  }

  const cosine = normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0.7
  const distSim = 1 - Math.sqrt(sqDiff / maxSq)
  return clampScore((0.52 * cosine + 0.48 * distSim) * 100)
}

function buildMatchReasons(targetVec, roomVec, occupants) {
  if (!occupants.length) {
    return {
      highlights: ["全新空闲宿舍，可自由建立理想作息氛围"],
      cautions: ["暂无同住室友，入住初期需自行协商卫生轮值"]
    }
  }
  const highlights = []
  const cautions = []

  const diffGetup = Math.abs(targetVec.earlyGetup - roomVec.earlyGetup)
  const diffBack = Math.abs(targetVec.earlyBack - roomVec.earlyBack)
  const diffStable = Math.abs(targetVec.stability - roomVec.stability)
  const diffClean = Math.abs(targetVec.cleanActive - roomVec.cleanActive)

  if (diffGetup <= 22) highlights.push("早晨起床节奏高度接近，互不打扰")
  else if (diffGetup >= 45) cautions.push("早起习惯存在明显差异，建议关注早晨闹钟静音")

  if (diffBack <= 22) highlights.push("夜间归寝与熄灯时间高度契合")
  else if (diffBack >= 45) cautions.push("归宿时间差异较大，可能出现晚归开关灯冲突")

  if (diffStable <= 22) highlights.push("作息规律程度一致，生活节奏同步")
  if (diffClean <= 25) highlights.push("宿舍卫生参与理念相近")
  else if (diffClean >= 50) cautions.push("卫生积极度有差距，建议入住前约定值日表")

  if (!highlights.length) highlights.push("整体作息处于中等兼容区间，可通过沟通磨合")
  return { highlights, cautions }
}

function describeRoomStyle(vec, count) {
  if (!count) return "空置新房"
  if (vec.earlyGetup >= 68 && vec.earlyBack >= 68) return "自律学霸型宿舍"
  if (vec.earlyGetup >= 65 && vec.earlyBack <= 40) return "早起忙碌型宿舍"
  if (vec.earlyGetup <= 40 && vec.earlyBack >= 65) return "早睡晚起型宿舍"
  if (vec.earlyGetup <= 40 && vec.earlyBack <= 40) return "夜猫子型宿舍"
  return "均衡生活型宿舍"
}

module.exports = {
  async recommendRooms({ userId, preferences, buildingId, limit = 6 }) {
    const startDate = moment().subtract(29, "days").startOf("day").toDate()
    const endDate = moment().endOf("day").toDate()

    let targetStudent = null
    let targetVector = {
      earlyGetup: clampScore(preferences?.earlyGetup ?? 75),
      earlyBack: clampScore(preferences?.earlyBack ?? 75),
      stability: clampScore(preferences?.stability ?? 75),
      cleanActive: clampScore(preferences?.cleanActive ?? 70)
    }

    if (userId) {
      targetStudent = await User.findOne({
        where: { id: userId, role: "student" },
        include: [{ model: Room, include: [{ model: Building }] }]
      })
      if (!targetStudent) {
        throw new Error("404-未找到目标学生")
      }
      const [gRecs, bRecs, cCnt] = await Promise.all([
        GetupRecord.findAll({
          where: { userId, createdAt: { [Op.between]: [startDate, endDate] } },
          attributes: ["createdAt"],
          raw: true
        }),
        BackRecord.findAll({
          where: { userId, createdAt: { [Op.between]: [startDate, endDate] } },
          attributes: ["createdAt"],
          raw: true
        }),
        CleanRecord.count({
          where: { userId, createdAt: { [Op.between]: [startDate, endDate] } }
        })
      ])
      targetVector = buildStudentVector(gRecs, bRecs, cCnt)
    }

    const roomWhere = { status: 1 }
    if (buildingId) roomWhere.buildingId = buildingId

    const rooms = await Room.findAll({
      where: roomWhere,
      include: [
        { model: Building, attributes: ["id", "name"] },
        { model: Floor, attributes: ["id", "layer"] },
        { model: User, attributes: ["id", "name", "account"] }
      ],
      order: [
        ["buildingId", "ASC"],
        ["number", "ASC"]
      ]
    })

    // 过滤未满员房间（且调宿模式下排除学生当前房间）
    const candidateRooms = rooms.filter(r => {
      const occupants = r.users || []
      if (occupants.length >= r.peopleNum) return false
      if (targetStudent && targetStudent.roomId === r.id) return false
      return true
    })

    const allOccupantIds = []
    for (const r of candidateRooms) {
      for (const u of r.users || []) allOccupantIds.push(u.id)
    }

    // 一次性批量拉取候选房间全部室友近 30 天记录
    const [allGetup, allBack, allClean] = allOccupantIds.length
      ? await Promise.all([
          GetupRecord.findAll({
            where: {
              userId: { [Op.in]: allOccupantIds },
              createdAt: { [Op.between]: [startDate, endDate] }
            },
            attributes: ["userId", "createdAt"],
            raw: true
          }),
          BackRecord.findAll({
            where: {
              userId: { [Op.in]: allOccupantIds },
              createdAt: { [Op.between]: [startDate, endDate] }
            },
            attributes: ["userId", "createdAt"],
            raw: true
          }),
          CleanRecord.findAll({
            where: {
              userId: { [Op.in]: allOccupantIds },
              createdAt: { [Op.between]: [startDate, endDate] }
            },
            attributes: ["userId"],
            raw: true
          })
        ])
      : [[], [], []]

    const getupMap = new Map()
    for (const r of allGetup) {
      if (!getupMap.has(r.userId)) getupMap.set(r.userId, [])
      getupMap.get(r.userId).push(r)
    }
    const backMap = new Map()
    for (const r of allBack) {
      if (!backMap.has(r.userId)) backMap.set(r.userId, [])
      backMap.get(r.userId).push(r)
    }
    const cleanCountMap = new Map()
    for (const r of allClean) {
      cleanCountMap.set(r.userId, (cleanCountMap.get(r.userId) || 0) + 1)
    }

    const recommendations = candidateRooms.map(room => {
      const occupants = room.users || []
      let roomVector = { earlyGetup: 50, earlyBack: 50, stability: 50, cleanActive: 50 }
      let matchScore = 76

      if (occupants.length > 0) {
        const sum = { earlyGetup: 0, earlyBack: 0, stability: 0, cleanActive: 0 }
        for (const u of occupants) {
          const v = buildStudentVector(
            getupMap.get(u.id) || [],
            backMap.get(u.id) || [],
            cleanCountMap.get(u.id) || 0
          )
          sum.earlyGetup += v.earlyGetup
          sum.earlyBack += v.earlyBack
          sum.stability += v.stability
          sum.cleanActive += v.cleanActive
        }
        roomVector = {
          earlyGetup: Math.round(sum.earlyGetup / occupants.length),
          earlyBack: Math.round(sum.earlyBack / occupants.length),
          stability: Math.round(sum.stability / occupants.length),
          cleanActive: Math.round(sum.cleanActive / occupants.length)
        }
        matchScore = computeCompatibility(targetVector, roomVector)
      }

      const { highlights, cautions } = buildMatchReasons(targetVector, roomVector, occupants)
      return {
        roomId: room.id,
        roomNumber: room.number,
        buildingId: room.buildingId,
        buildingName: room.building ? room.building.name : "",
        floorLayer: room.floor ? room.floor.layer : null,
        occupantCount: occupants.length,
        peopleNum: room.peopleNum,
        freeBeds: room.peopleNum - occupants.length,
        roomStyle: describeRoomStyle(roomVector, occupants.length),
        matchScore,
        roomVector,
        highlights,
        cautions,
        roommates: occupants.map(u => ({
          id: u.id,
          name: u.name || u.account,
          account: u.account
        }))
      }
    })

    recommendations.sort((a, b) => b.matchScore - a.matchScore)

    return {
      mode: userId ? "student" : "preference",
      targetStudent: targetStudent
        ? {
            id: targetStudent.id,
            name: targetStudent.name || targetStudent.account,
            account: targetStudent.account,
            currentRoom: targetStudent.room
              ? `${targetStudent.room.building?.name || ""} ${targetStudent.room.number} 室`
              : "暂未分配"
          }
        : null,
      targetVector,
      totalCandidates: candidateRooms.length,
      recommendations: recommendations.slice(0, Math.max(1, Math.min(Number(limit) || 6, 12)))
    }
  },

  async assignStudentToRoom({ userId, targetRoomId }) {
    const t = await db.sequelize.transaction()
    try {
      const student = await User.findOne({
        where: { id: userId, role: "student" },
        transaction: t
      })
      if (!student) throw new Error("404-学生不存在")

      const room = await Room.findOne({
        where: { id: targetRoomId },
        include: [{ model: Building, attributes: ["id", "name"] }],
        transaction: t
      })
      if (!room) throw new Error("404-目标宿舍不存在")
      if (room.status !== 1) throw new Error("400-目标宿舍当前不可入住")
      if (student.roomId === room.id) throw new Error("400-该学生已在此宿舍中")

      const currentCount = await User.count({
        where: { roomId: room.id },
        transaction: t
      })
      if (currentCount >= room.peopleNum) {
        throw new Error("400-目标宿舍床位已满，无法分配")
      }

      student.roomId = room.id
      if (!student.checkTime) {
        student.checkTime = new Date()
      }
      await student.save({ transaction: t })
      await t.commit()

      await cache.invalidatePrefix("buildings:")
      await cache.invalidatePrefix("dashboard:")

      return {
        userId: student.id,
        studentName: student.name || student.account,
        roomId: room.id,
        roomNumber: room.number,
        buildingName: room.building ? room.building.name : ""
      }
    } catch (err) {
      await t.rollback()
      throw err
    }
  }
}
