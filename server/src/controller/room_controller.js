const { User, Room, Floor, Building } = require("../model")

module.exports = {
  async getStudents(roomId) {
    const { formatStudentWithLocation } = require("./user_controller")
    const users = await User.findAll({
      where: { roomId, role: "student" },
      include: [
        {
          model: Room,
          include: [{ model: Floor }, { model: Building }]
        }
      ]
    })
    return users.map(formatStudentWithLocation)
  }
}
