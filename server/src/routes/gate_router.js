const Router = require("koa-router")
const { Op } = require("sequelize")
const moment = require("moment")
const ResBody = require("../struct/ResBody")
const {
  User,
  Room,
  Building,
  GetupRecord,
  BackRecord,
  CleanRecord
} = require("../model")
const requireRole = require("../middle/role_checker")
const { assertBuildingAccess } = require("../utils/building_guard")
const cache = require("../utils/cache")
const wsHub = require("../utils/ws_hub")

const router = new Router()

router.get("/recent", requireRole(["admin", "superAdmin"]), async ctx => {
  ctx.body = new ResBody({
    data: {
      events: wsHub.getRecentEvents(),
      onlineClients: wsHub.getClientCount()
    }
  })
})

/**
 * 智慧门禁刷卡模拟接口：
 * - 随机或指定楼栋学生触发一次门禁刷卡 / 离寝 / 归宿 / 打扫事件
 * - 若当日尚无该类型记录，同步落库并失效缓存；若当日已打卡，记录为二次门禁通行事件同样实时推流
 */
router.post("/simulate", requireRole(["admin", "superAdmin"]), async ctx => {
  const { buildingId, userId, type = "random" } = ctx.request.body || {}
  if (buildingId) {
    await assertBuildingAccess(ctx.state.user, buildingId)
  }

  let student = null
  if (userId) {
    student = await User.findOne({
      where: { id: userId, role: "student" },
      include: [{ model: Room, include: [{ model: Building }] }]
    })
  } else {
    const roomWhere = buildingId ? { buildingId } : {}
    const candidates = await User.findAll({
      where: { role: "student", roomId: { [Op.ne]: null } },
      include: [
        {
          model: Room,
          where: roomWhere,
          required: true,
          include: [{ model: Building }]
        }
      ]
    })
    if (candidates.length) {
      student = candidates[Math.floor(Math.random() * candidates.length)]
    }
  }

  if (!student || !student.room) {
    throw new Error("400-当前宿舍楼暂无可模拟刷卡的入住学生")
  }

  const eventTypes = ["getup", "back", "clean"]
  const chosenType =
    eventTypes.includes(type) ? type : eventTypes[Math.floor(Math.random() * eventTypes.length)]

  const todayRange = [moment().startOf("day").toDate(), moment().endOf("day").toDate()]
  let persisted = false

  if (chosenType === "getup") {
    const exists = await GetupRecord.findOne({
      where: { userId: student.id, createdAt: { [Op.between]: todayRange } }
    })
    if (!exists) {
      await GetupRecord.create({ userId: student.id, roomId: student.roomId })
      persisted = true
    }
  } else if (chosenType === "back") {
    const exists = await BackRecord.findOne({
      where: { userId: student.id, createdAt: { [Op.between]: todayRange } }
    })
    if (!exists) {
      await BackRecord.create({ userId: student.id, roomId: student.roomId })
      persisted = true
    }
  } else if (chosenType === "clean") {
    const exists = await CleanRecord.findOne({
      where: { roomId: student.roomId, createdAt: { [Op.between]: todayRange } }
    })
    if (!exists) {
      await CleanRecord.create({ userId: student.id, roomId: student.roomId })
      persisted = true
    }
  }

  if (persisted) {
    await cache.invalidatePrefix("dashboard:")
  }

  const now = moment()
  const hour = now.hours()
  let actionLabel = "刷卡归宿"
  let statusTag = "正常"
  if (chosenType === "getup") {
    actionLabel = "闸机离寝（早起打卡）"
    statusTag = hour < 8 ? "早起达标" : "偏晚起床"
  } else if (chosenType === "back") {
    actionLabel = "闸机入寝（归宿打卡）"
    statusTag = hour >= 5 && hour < 22 ? "早归达标" : "晚归预警"
  } else {
    actionLabel = "宿舍卫生打卡"
    statusTag = "已打扫"
  }

  const gateEvent = {
    id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: chosenType,
    actionLabel,
    statusTag,
    persisted,
    userId: student.id,
    studentName: student.name || student.account,
    account: student.account,
    buildingId: student.room.buildingId,
    buildingName: student.room.building ? student.room.building.name : "",
    roomId: student.room.id,
    roomNumber: student.room.number,
    time: now.format("HH:mm:ss"),
    date: now.format("YYYY-MM-DD")
  }

  wsHub.pushGateEvent(gateEvent)
  ctx.body = new ResBody({ data: gateEvent })
})

module.exports = router.routes()
