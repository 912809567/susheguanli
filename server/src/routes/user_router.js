const Router = require("koa-router")
const { Op } = require("sequelize")
const ResBody = require("../struct/ResBody")
const bcypt = require("../utils/bcypt")
const { sysConfig } = require("../config")
const { User, Token, Building, Room } = require("../model")
const {
  UserController,
  RoomController,
  FloorController,
  BuildingController
} = require("../controller")
const utils = require("../utils")
const requireRole = require("../middle/role_checker")

const router = new Router()

router.post("/register", async ctx => {
  let { account, password } = ctx.request.body
  utils.checkParams({ account, password })
  account = String(account).trim()
  if (String(password).length < 6) {
    throw new Error("400-密码长度不能少于 6 位")
  }
  if ((await User.findByAccount(account)) !== null) {
    const e = new Error("400-该学号/职工号已被注册")
    throw e
  }
  let user = await User.createUser(account, password)
  ctx.body = new ResBody({ data: user })
})

router.post("/login", async ctx => {
  let { account, password } = ctx.request.body
  utils.checkParams({ account, password })
  let user = await User.findByAccountWithPassword(String(account).trim())
  if (user === null) {
    let e = new Error("400-用户名错误")
    throw e
  }
  let result = bcypt.verify(password, user.password)
  if (result) {
    const token = await Token.createToken(user.id)
    ctx.body = new ResBody({ data: { token } })
  } else {
    ctx.body = new ResBody({ success: false, msg: "密码错误" })
  }
})

router.get("/info", async ctx => {
  let token = ctx.req.headers.authorization
  const { tokenId, userId, exp, role } = ctx.state.user
  // 1. 检查距离Token的过期时间
  const current = parseInt(String(new Date().valueOf() / 1000))
  if (exp - current < sysConfig.tokenExp / 2) {
    // 2. 如果相差超过一半时间，就创建一个新Token并返回
    Token.deleteById(tokenId)
    token = await Token.createToken(userId)
  }
  // 获取用户信息，前端在拿到用户信息后必须重新 set token，保证 token 为最新的
  let user = await User.findOne({ where: { id: userId } })
  if (!user) {
    let e = new Error("404-未找到相关用户信息")
    throw e
  }
  const userData = user.toJSON()
  if (role === "student" && user.roomId) {
    const room = await user.getRoom()
    if (room) {
      const floor = await room.getFloor()
      const building = floor ? await floor.getBuilding() : null
      userData.room = room
      userData.floor = floor
      userData.building = building
    }
  }
  userData.token = token
  ctx.body = new ResBody({ data: userData })
})

router.post("/updateInfo", async ctx => {
  const { userId } = ctx.state.user
  const resbody = ctx.request.body || {}
  const user = await User.findOne({ where: { id: userId } })
  if (!user) {
    throw new Error("404-用户不存在")
  }

  // 白名单字段更新，严禁客户端篡改 role / account / id
  const allowedFields = ["name", "phone"]
  for (const field of allowedFields) {
    if (resbody[field] !== undefined && resbody[field] !== "") {
      user[field] = String(resbody[field]).trim()
    }
  }

  // 仅允许尚未分配宿舍的新生通过引导页首次绑定宿舍，并校验床位上限
  if (resbody.roomId && user.role === "student" && !user.roomId) {
    const targetRoom = await Room.findOne({ where: { id: resbody.roomId } })
    if (!targetRoom) {
      throw new Error("400-所选宿舍不存在")
    }
    if (targetRoom.status !== 1) {
      throw new Error("400-该宿舍当前不可入住")
    }
    const currentCount = await User.count({ where: { roomId: targetRoom.id } })
    if (currentCount >= targetRoom.peopleNum) {
      throw new Error("400-该宿舍床位已满，请选择其他宿舍")
    }
    user.roomId = targetRoom.id
    user.checkTime = resbody.checkTime ? new Date(resbody.checkTime) : new Date()
  }

  if (resbody.password) {
    if (String(resbody.password).length < 6) {
      throw new Error("400-密码长度不能少于 6 位")
    }
    user.password = bcypt.hash(resbody.password)
  }

  await user.save()
  const updated = user.toJSON()
  delete updated.password
  ctx.body = new ResBody({ data: updated })
})

router.get("/getStudents", async ctx => {
  const { role, userId } = ctx.state.user
  const { buildingId, floorId, roomId } = ctx.request.query
  let users = []

  // 学生仅允许查询自己所在宿舍的室友信息，防止越权遍历全校学生
  if (role === "student") {
    const currentUser = await User.findOne({ where: { id: userId } })
    if (!currentUser || !currentUser.roomId) {
      ctx.body = new ResBody({ data: { users: [] } })
      return
    }
    users = await RoomController.getStudents(currentUser.roomId)
    ctx.body = new ResBody({ data: { users } })
    return
  }

  if (roomId) {
    users = await RoomController.getStudents(roomId)
  } else if (floorId) {
    users = await FloorController.getStudents(floorId)
  } else if (buildingId) {
    users = await BuildingController.getStudents(buildingId)
  } else {
    users = await User.findAll({ where: { role: "student" } })
    users = await UserController.getStudentsInfo(users)
  }
  ctx.body = new ResBody({
    data: { users }
  })
})

router.get("/searchAdmin", requireRole(["superAdmin"]), async ctx => {
  const { keywords = "" } = ctx.request.query
  let admins = []
  if (keywords.trim()) {
    admins = await User.findAll({
      where: {
        role: "admin",
        [Op.or]: {
          name: { [Op.like]: `%${keywords.trim()}%` },
          account: { [Op.like]: `%${keywords.trim()}%` }
        }
      }
    })
  }
  ctx.body = new ResBody({ data: { admins, total: admins.length } })
})

router.get("/searchUser", requireRole(["admin", "superAdmin"]), async ctx => {
  const { keywords = "" } = ctx.request.query
  let students = []
  if (keywords.trim()) {
    students = await User.findAll({
      where: {
        role: "student",
        [Op.or]: {
          name: { [Op.like]: `%${keywords.trim()}%` },
          account: { [Op.like]: `%${keywords.trim()}%` }
        }
      }
    })
  }
  ctx.body = new ResBody({ data: { students, total: students.length } })
})

router.post("/addAdmin", requireRole(["superAdmin"]), async ctx => {
  let { name, account, phone, password, role } = ctx.request.body
  utils.checkParams({ name, account, phone, password, role })
  if (!["admin", "superAdmin"].includes(role)) {
    throw new Error("400-无效的管理员角色类型")
  }
  if ((await User.findByAccount(account)) !== null) {
    const e = new Error("400-该学号/职工号已被注册")
    throw e
  }
  let user = await User.create({
    name,
    phone,
    account,
    password: bcypt.hash(password),
    role
  })
  const plain = user.toJSON()
  delete plain.password
  ctx.body = new ResBody({ data: plain })
})

router.get(
  "/getAdminTableData",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const admins = await User.findAll({
      where: {
        role: { [Op.or]: ["admin", "superAdmin"] }
      },
      include: [{ model: Building }]
    })
    ctx.body = new ResBody({ data: { admins, total: admins.length } })
  }
)

router.get(
  "/getStudentInfoByIdOrAccount",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { type, value } = ctx.request.query
    utils.checkParams({ value })
    let userId = value
    if (type !== "id") {
      const user = await User.findOne({ where: { account: value } })
      if (!user) {
        throw new Error("404-无法找到该用户")
      }
      userId = user.id
    }
    const userInfo = await UserController.getStudentInfo(userId)
    ctx.body = new ResBody({ data: userInfo })
  }
)

module.exports = router.routes()
