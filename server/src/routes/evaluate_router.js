const Router = require("koa-router")
const ResBody = require("../struct/ResBody")
const { Evaluate, Room, User } = require("../model")
const { EvaluateController } = require("../controller")
const requireRole = require("../middle/role_checker")
const utils = require("../utils/index")

const router = new Router()

router.get("/getEvaluates", async ctx => {
  const { roomId, userId } = ctx.request.query
  let evaluates = []
  if (roomId) {
    evaluates = await Evaluate.findAll({
      where: { roomId },
      include: [{ model: User, attributes: ["id", "name"] }],
      order: [["createdAt", "DESC"]]
    })
  } else if (userId) {
    evaluates = await Evaluate.findAll({
      where: { userId },
      include: [{ model: User, attributes: ["id", "name"] }],
      order: [["createdAt", "DESC"]]
    })
  }
  ctx.body = new ResBody({
    data: { evaluates: await EvaluateController.getEvaluatesInfo(evaluates) }
  })
})

router.post(
  "/addEvaluate",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { userId } = ctx.state.user
    const { note, score, roomId } = ctx.request.body
    utils.checkParams({ note, score, roomId })
    const result = await Evaluate.create({ note, score, userId, roomId })
    ctx.body = new ResBody({ data: result })
  }
)

router.delete(
  "/removeEvaluate",
  requireRole(["admin", "superAdmin"]),
  async ctx => {
    const { userId, role } = ctx.state.user
    const { evaluateId } = ctx.request.query
    utils.checkParams({ evaluateId })
    const evaluate = await Evaluate.findOne({ where: { id: evaluateId } })
    if (!evaluate) {
      throw new Error("404-评价记录不存在")
    }
    if (evaluate.userId !== userId && role !== "superAdmin") {
      throw new Error("403-无权限删除")
    }
    const result = await evaluate.destroy()
    ctx.body = new ResBody({ data: { effectRows: result } })
  }
)

module.exports = router.routes()
