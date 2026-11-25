const Router = require("koa-router")
const { Op, fn, col } = require("sequelize")
const ResBody = require("../struct/ResBody")
const { Room, Floor, User, Building } = require("../model")
const router = new Router()

router.get("/getRooms", async ctx => {
  const { floorId, buildingId, layer } = ctx.request.query
  let rooms = []
  if (floorId) {
    rooms = await Room.findAll({ where: { floorId } })
  } else if (buildingId && !layer) {
    rooms = await Room.findAll({ where: { buildingId } })
  } else if (buildingId && layer) {
    const floor = await Floor.findOne({ where: { buildingId, layer } })
    rooms = floor ? await Room.findAll({ where: { floorId: floor.id } }) : []
  } else {
    rooms = await Room.findAll()
  }

  const roomIds = rooms.map(r => r.id)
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

  for (const room of rooms) {
    const currentPeopleNum = countMap[room.id] || 0
    room.dataValues.currentPeopleNum = currentPeopleNum
    room.dataValues.isFull = Boolean(currentPeopleNum >= room.peopleNum)
  }
  ctx.body = new ResBody({
    data: { rooms }
  })
})

router.get("/getRoomInfo", async ctx => {
  const { roomId } = ctx.request.query
  const roomInfo = await Room.findOne({
    where: { id: roomId },
    include: [{ model: Floor }, { model: Building }, { model: User }]
  })
  ctx.body = new ResBody({ data: roomInfo })
})

module.exports = router.routes()
