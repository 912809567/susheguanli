const { Op } = require("sequelize")
const { Building, Room, Floor, User } = require("../model")

module.exports = {
  getStudents: async function(buildingId) {
    const { formatStudentWithLocation } = require("./user_controller")
    const users = await User.findAll({
      where: { role: "student" },
      include: [
        {
          model: Room,
          where: { buildingId },
          required: true,
          include: [{ model: Floor }, { model: Building }]
        }
      ]
    })
    return users.map(formatStudentWithLocation)
  },
  delBuilding: async function(id) {
    const rooms = await Room.findAll({
      where: { buildingId: id },
      attributes: ["id"],
      raw: true
    })
    const roomIds = rooms.map(r => r.id)
    if (roomIds.length) {
      await User.update(
        { roomId: null },
        { where: { roomId: { [Op.in]: roomIds }, role: "student" } }
      )
    }
    return await Building.destroy({ where: { id } })
  }
}
