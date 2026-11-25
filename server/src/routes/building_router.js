const Router = require("koa-router")
const { Op, fn, col } = require("sequelize")
const ResBody = require("../struct/ResBody")
const { Building, User, Room, Floor } = require("../model")
const { BuildingController } = require("../controller")
const requireRole = require("../middle/role_checker")
const cache = require("../utils/cache")
const router = new Router()
const utils = require("../utils/index.js")

router.get("/getBuildings", async ctx => {
  const cacheKey = "buildings:list"
  const cached = await cache.get(cacheKey)
  if (cached) {
    ctx.body = new ResBody({ data: { buildings: cached } })
    return
  }

  const [buildings, floorCounts, roomCounts, studentCounts] = await Promise.all([
    Building.findAll(),
    Floor.findAll({
      attributes: ["buildingId", [fn("COUNT", col("id")), "cnt"]],
      group: ["buildingId"],
      raw: true
    }),
    Room.findAll({
      attributes: ["buildingId", [fn("COUNT", col("id")), "cnt"]],
      group: ["buildingId"],
      raw: true
    }),
    User.findAll({
      where: { role: "student", roomId: { [Op.ne]: null } },
      attributes: [
        [col("room.buildingId"), "buildingId"],
        [fn("COUNT", col("user.id")), "cnt"]
      ],
      include: [{ model: Room, attributes: [], required: true }],
      group: ["room.buildingId"],
      raw: true
    })
  ])

  const floorMap = Object.fromEntries(floorCounts.map(r => [r.buildingId, Number(r.cnt)]))
  const roomMap = Object.fromEntries(roomCounts.map(r => [r.buildingId, Number(r.cnt)]))
  const studentMap = Object.fromEntries(studentCounts.map(r => [r.buildingId, Number(r.cnt)]))

  const payload = buildings.map(building => {
    const plain = building.toJSON()
    plain.floorCount = floorMap[building.id] || 0
    plain.roomCount = roomMap[building.id] || 0
    plain.studentCount = studentMap[building.id] || 0
    return plain
  })
  await cache.set(cacheKey, payload, 30)
  ctx.body = new ResBody({ data: { buildings: payload } })
})

router.get("/getManageBuildings", async ctx => {
  const { role, userId } = ctx.state.user
  const user = await User.findById(userId)
  let buildings = []
  switch (user && user.role) {
    case "superAdmin":
      buildings = await Building.findAll()
      break
    case "admin":
      buildings = await user.getBuildings()
      break
    default:
      buildings = []
      break
  }
  ctx.body = new ResBody({ data: { buildings, role } })
})

router.get("/getBuildingInfo", async ctx => {
  const { buildingId } = ctx.request.query
  utils.checkParams({ buildingId })
  const building = await Building.findOne({ where: { id: buildingId } })
  if (!building) {
    throw new Error("404-宿舍楼不存在")
  }
  const [floorCount, roomCount, studentCount] = await Promise.all([
    Floor.count({ where: { buildingId } }),
    Room.count({ where: { buildingId } }),
    User.count({
      where: { role: "student" },
      include: [{ model: Room, where: { buildingId }, attributes: [], required: true }]
    })
  ])
  const result = building.toJSON()
  result.floorCount = floorCount
  result.roomCount = roomCount
  result.studentCount = studentCount
  ctx.body = new ResBody({ data: result })
})

router.post(
  "/addBuildingWithRoom",
  requireRole(["superAdmin"]),
  async ctx => {
    const { name, floorCount, roomCount } = ctx.request.body
    utils.checkParams({ name, floorCount, roomCount })
    const building = await Building.createBuilding({ name })
    for (let i = 1; i <= floorCount; i++) {
      const floor = await Floor.createFloor({ layer: i, buildingId: building.id })
      await Building.addFloor(building.id, floor)
      const roomPayload = []
      for (let j = 1; j <= roomCount; j++) {
        roomPayload.push({
          number: i * 100 + j,
          status: 1,
          peopleNum: 6,
          floorId: floor.id,
          buildingId: building.id
        })
      }
      await Room.bulkCreate(roomPayload)
    }
    await cache.invalidatePrefix("buildings:")
    await cache.invalidatePrefix("dashboard:")
    ctx.body = new ResBody({ data: building })
  }
)

router.del("/delBuilding", requireRole(["superAdmin"]), async ctx => {
  const { id } = ctx.request.query
  utils.checkParams({ id })
  const result = await BuildingController.delBuilding(id)
  await cache.invalidatePrefix("buildings:")
  await cache.invalidatePrefix("dashboard:")
  ctx.body = new ResBody({ data: result })
})

router.get(
  "/getAdminTableData",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { buildingId } = ctx.request.query
    utils.checkParams({ buildingId })
    const building = await Building.findOne({ where: { id: buildingId } })
    if (!building) {
      throw new Error("404-宿舍楼不存在")
    }
    const admins = await building.getAdmins()
    ctx.body = new ResBody({ data: { admins, total: admins.length } })
  }
)

router.get(
  "/getCleanerTableData",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { buildingId } = ctx.request.query
    utils.checkParams({ buildingId })
    const building = await Building.findOne({ where: { id: buildingId } })
    if (!building) {
      throw new Error("404-宿舍楼不存在")
    }
    const cleaners = await building.getCleaners()
    ctx.body = new ResBody({ data: { cleaners, total: cleaners.length } })
  }
)

router.post(
  "/addAdminToBuilding",
  requireRole(["superAdmin"]),
  async ctx => {
    const { adminAccount, buildingId } = ctx.request.body
    utils.checkParams({ adminAccount, buildingId })
    const admin = await User.findOne({
      where: { account: adminAccount, role: "admin" }
    })
    if (!admin) {
      throw new Error("404-找不到该管理员用户")
    }
    const result = await Building.addAdmin(buildingId, admin.id)
    if (!result) {
      throw new Error("403-目标管理员已为当前宿舍楼的管理员，添加失败")
    }
    ctx.body = new ResBody({ data: { result } })
  }
)

router.del(
  "/removeBuildingAdmin",
  requireRole(["superAdmin"]),
  async ctx => {
    const { adminId, buildingId } = ctx.request.query
    utils.checkParams({ adminId, buildingId })
    const building = await Building.findOne({ where: { id: buildingId } })
    const admin = await User.findOne({ where: { id: adminId } })
    if (!building || !admin) {
      throw new Error("404-宿舍楼或管理员不存在")
    }
    const result = await building.removeAdmin(admin)
    ctx.body = new ResBody({ data: { effectRow: result } })
  }
)

module.exports = router.routes()
