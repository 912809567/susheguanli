const Router = require("koa-router")
const { Op, fn, col } = require("sequelize")
const moment = require("moment")
const ResBody = require("../struct/ResBody")
const {
  Floor,
  Cleaner,
  Room,
  User,
  GetupRecord,
  BackRecord,
  CleanRecord,
  Evaluate
} = require("../model")
const requireRole = require("../middle/role_checker")
const { assertBuildingAccess } = require("../utils/building_guard")
const router = new Router()

function isGetupEarly(date) {
  return moment(date).hours() < 8
}

function isBackEarly(date) {
  const h = moment(date).hours()
  return h >= 5 && h < 22
}

router.get("/getFloors", async ctx => {
  const { buildingId } = ctx.request.query
  const floors = await Floor.findAll({
    where: { buildingId: buildingId },
    order: [["layer", "ASC"]]
  })
  ctx.body = new ResBody({
    data: { floors }
  })
})

router.get(
  "/getFloorsDetail",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { buildingId } = ctx.request.query
    const floors = await Floor.findAll({
      where: { buildingId: buildingId },
      order: [["layer", "ASC"]],
      include: [{ model: Cleaner }, { model: Room }]
    })
    const roomIds = []
    for (const floor of floors) {
      for (const room of floor.rooms || []) {
        roomIds.push(room.id)
      }
    }
    let countMap = {}
    if (roomIds.length) {
      const counts = await User.findAll({
        where: { roomId: { [Op.in]: roomIds } },
        attributes: ["roomId", [fn("COUNT", col("id")), "cnt"]],
        group: ["roomId"],
        raw: true
      })
      countMap = Object.fromEntries(counts.map(r => [r.roomId, Number(r.cnt)]))
    }
    for (const floor of floors) {
      for (const room of floor.rooms || []) {
        room.setDataValue("studentCount", countMap[room.id] || 0)
      }
    }
    ctx.body = new ResBody({
      data: { floors, count: floors.length }
    })
  }
)

/**
 * 楼栋房态热力图聚合接口：
 * 一次性返回每层每间房的入住饱和度、30 天作息风险分、今日卫生状态与室友简况
 */
router.get(
  "/getHeatmap",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { buildingId } = ctx.request.query
    await assertBuildingAccess(ctx.state.user, buildingId)

    const floors = await Floor.findAll({
      where: { buildingId },
      order: [["layer", "ASC"]],
      include: [
        { model: Cleaner },
        {
          model: Room,
          include: [{ model: User, attributes: ["id", "name", "account", "phone"] }]
        }
      ]
    })

    const roomIds = []
    const studentIds = []
    for (const floor of floors) {
      for (const room of floor.rooms || []) {
        roomIds.push(room.id)
        for (const u of room.users || []) studentIds.push(u.id)
      }
    }

    const start30d = moment().subtract(29, "days").startOf("day").toDate()
    const start7d = moment().subtract(6, "days").startOf("day").toDate()
    const todayStart = moment().startOf("day").toDate()
    const nowEnd = moment().endOf("day").toDate()

    const [getups, backs, cleans7d, evaluates] = roomIds.length
      ? await Promise.all([
          studentIds.length
            ? GetupRecord.findAll({
                where: {
                  userId: { [Op.in]: studentIds },
                  createdAt: { [Op.between]: [start30d, nowEnd] }
                },
                attributes: ["userId", "createdAt"],
                raw: true
              })
            : Promise.resolve([]),
          studentIds.length
            ? BackRecord.findAll({
                where: {
                  userId: { [Op.in]: studentIds },
                  createdAt: { [Op.between]: [start30d, nowEnd] }
                },
                attributes: ["userId", "createdAt"],
                raw: true
              })
            : Promise.resolve([]),
          CleanRecord.findAll({
            where: {
              roomId: { [Op.in]: roomIds },
              createdAt: { [Op.between]: [start7d, nowEnd] }
            },
            attributes: ["roomId", "createdAt"],
            raw: true
          }),
          Evaluate.findAll({
            where: { roomId: { [Op.in]: roomIds } },
            order: [["createdAt", "DESC"]],
            attributes: ["roomId", "score", "note", "createdAt"],
            raw: true
          })
        ])
      : [[], [], [], []]

    const getupByUser = new Map()
    for (const r of getups) {
      if (!getupByUser.has(r.userId)) getupByUser.set(r.userId, [])
      getupByUser.get(r.userId).push(r)
    }
    const backByUser = new Map()
    for (const r of backs) {
      if (!backByUser.has(r.userId)) backByUser.set(r.userId, [])
      backByUser.get(r.userId).push(r)
    }
    const cleanByRoom = new Map()
    for (const r of cleans7d) {
      if (!cleanByRoom.has(r.roomId)) cleanByRoom.set(r.roomId, [])
      cleanByRoom.get(r.roomId).push(r)
    }
    const latestEvalByRoom = new Map()
    for (const e of evaluates) {
      if (!latestEvalByRoom.has(e.roomId)) latestEvalByRoom.set(e.roomId, e)
    }

    const todayMs = todayStart.valueOf()
    let totalRooms = 0
    let totalBeds = 0
    let totalStudents = 0
    let highRiskRooms = 0
    let cleanedTodayRooms = 0

    const heatmapFloors = floors.map(floor => {
      const sortedRooms = [...(floor.rooms || [])].sort((a, b) => a.number - b.number)
      const roomItems = sortedRooms.map(room => {
        totalRooms++
        totalBeds += room.peopleNum || 0
        const users = room.users || []
        totalStudents += users.length

        let highRiskCount = 0
        let riskScoreSum = 0
        const studentSummaries = users.map(u => {
          const gList = getupByUser.get(u.id) || []
          const bList = backByUser.get(u.id) || []
          const gEarlyRate = gList.length
            ? gList.filter(r => isGetupEarly(r.createdAt)).length / gList.length
            : null
          const bEarlyRate = bList.length
            ? bList.filter(r => isBackEarly(r.createdAt)).length / bList.length
            : null

          let riskLevel = "info"
          let profileLabel = "普通型"
          let stuRiskScore = 25

          if (gEarlyRate === null || bEarlyRate === null) {
            riskLevel = "warning"
            profileLabel = "数据不足"
            stuRiskScore = 45
          } else if (gEarlyRate <= 0.3 && bEarlyRate <= 0.3) {
            riskLevel = "danger"
            profileLabel = "作息风险型"
            stuRiskScore = 92
            highRiskCount++
          } else if (gEarlyRate >= 0.7 && bEarlyRate <= 0.3) {
            riskLevel = "warning"
            profileLabel = "学习忙碌型"
            stuRiskScore = 58
          } else if (gEarlyRate >= 0.7 && bEarlyRate >= 0.7) {
            riskLevel = "success"
            profileLabel = "自律稳定型"
            stuRiskScore = 10
          } else if (gEarlyRate <= 0.3 && bEarlyRate >= 0.7) {
            riskLevel = "info"
            profileLabel = "休息规律型"
            stuRiskScore = 36
          }

          riskScoreSum += stuRiskScore
          return {
            id: u.id,
            name: u.name || u.account,
            account: u.account,
            phone: u.phone || "",
            profileLabel,
            riskLevel,
            getupEarlyRate: gEarlyRate !== null ? Number(gEarlyRate.toFixed(2)) : null,
            backEarlyRate: bEarlyRate !== null ? Number(bEarlyRate.toFixed(2)) : null
          }
        })

        const avgRiskScore = users.length ? Math.round(riskScoreSum / users.length) : 0
        if (highRiskCount > 0 || avgRiskScore >= 70) highRiskRooms++

        const roomCleans = cleanByRoom.get(room.id) || []
        const cleanedToday = roomCleans.some(c => moment(c.createdAt).valueOf() >= todayMs)
        if (cleanedToday) cleanedTodayRooms++
        const latestEval = latestEvalByRoom.get(room.id) || null

        return {
          id: room.id,
          number: room.number,
          peopleNum: room.peopleNum,
          studentCount: users.length,
          occupancyRate: room.peopleNum ? Math.round((users.length / room.peopleNum) * 100) : 0,
          avgRiskScore,
          highRiskCount,
          cleanedToday,
          cleanCount7d: roomCleans.length,
          latestScore: latestEval ? latestEval.score : null,
          latestNote: latestEval ? latestEval.note : "",
          students: studentSummaries
        }
      })

      return {
        id: floor.id,
        layer: floor.layer,
        cleanerId: floor.cleanerId,
        cleaner: floor.cleaner,
        rooms: roomItems
      }
    })

    ctx.body = new ResBody({
      data: {
        summary: {
          totalRooms,
          totalBeds,
          totalStudents,
          occupancyRate: totalBeds ? Math.round((totalStudents / totalBeds) * 100) : 0,
          highRiskRooms,
          cleanedTodayRooms
        },
        floors: heatmapFloors
      }
    })
  }
)

router.post(
  "/addCleanerToFloor",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    let { floorId, cleanerId } = ctx.request.body
    if (cleanerId === "") {
      cleanerId = null
    }
    const floor = await Floor.findOne({ where: { id: floorId } })
    if (!floor) {
      throw new Error("404-楼层不存在")
    }
    floor.cleanerId = cleanerId
    const result = await floor.save()
    ctx.body = new ResBody({ data: result })
  }
)

module.exports = router.routes()
