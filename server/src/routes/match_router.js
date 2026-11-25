const Router = require("koa-router")
const ResBody = require("../struct/ResBody")
const MatchController = require("../controller/match_controller")
const requireRole = require("../middle/role_checker")
const utils = require("../utils")

const router = new Router()

router.post(
  "/recommend",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { userId, preferences, buildingId, limit } = ctx.request.body || {}
    const data = await MatchController.recommendRooms({
      userId,
      preferences,
      buildingId,
      limit
    })
    ctx.body = new ResBody({ data })
  }
)

router.post(
  "/assign",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { userId, targetRoomId } = ctx.request.body || {}
    utils.checkParams({ userId, targetRoomId })
    const data = await MatchController.assignStudentToRoom({ userId, targetRoomId })
    ctx.body = new ResBody({ data })
  }
)

module.exports = router.routes()
