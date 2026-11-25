const { User, Room, Floor, Building } = require("../model")

module.exports = {
  getStudents: async function(floorId) {
    const { formatStudentWithLocation } = require("./user_controller")
    const users = await User.findAll({
      where: { role: "student" },
      include: [
        {
          model: Room,
          where: { floorId },
          required: true,
          include: [{ model: Floor }, { model: Building }]
        }
      ]
    })
    return users.map(formatStudentWithLocation)
  }
}
