const { User, Room, Floor, Building } = require("../model")
const RecordController = require("./record_controller")

function formatStudentWithLocation(userInstance) {
  const plain = userInstance.toJSON ? userInstance.toJSON() : { ...userInstance }
  delete plain.password
  delete plain.deletedAt
  const room = plain.room || null
  const floor = room && room.floor ? room.floor : null
  const building =
    room && room.building
      ? room.building
      : floor && floor.building
      ? floor.building
      : null
  delete plain.room
  return Object.assign(plain, {
    roomNumber: room ? room.number : null,
    floorId: floor ? floor.id : null,
    floorLayer: floor ? floor.layer : null,
    buildingId: building ? building.id : null,
    buildingName: building ? building.name : null
  })
}

module.exports = {
  formatStudentWithLocation,

  /**
   * 获取学生用户的完整信息（含作息概率和 30 天作息画像）
   * @param {Number} userId
   */
  async getStudentInfo(userId) {
    const student = await User.findOne({
      where: { id: userId },
      include: [
        {
          model: Room,
          include: [{ model: Floor }, { model: Building }]
        }
      ]
    })
    if (!student) {
      throw new Error("404-未找到该学生信息")
    }
    const baseInfo = formatStudentWithLocation(student)
    const [getupProb, backProb, cleanProb, behaviorProfile] = await Promise.all([
      RecordController.getUserProbability("getup", userId),
      RecordController.getUserProbability("back", userId),
      RecordController.getUserProbability("clean", userId),
      RecordController.getUserBehaviorProfile(userId, 30)
    ])
    return Object.assign(baseInfo, {
      getupProb,
      backProb,
      cleanProb,
      behaviorProfile
    })
  },

  /**
   * 批量获取学生用户们的基础+位置信息（单次联表，消除 N+1）
   * @param {Array} users
   */
  async getStudentsInfo(users) {
    if (!users || !users.length) {
      return []
    }
    const ids = users.map(u => u.id)
    const fullUsers = await User.findAll({
      where: { id: ids },
      include: [
        {
          model: Room,
          include: [{ model: Floor }, { model: Building }]
        }
      ]
    })
    const map = new Map(fullUsers.map(u => [u.id, formatStudentWithLocation(u)]))
    return ids.map(id => map.get(id)).filter(Boolean)
  },

  async setStudentRoomNull(id) {
    const student = await User.findOne({ where: { id, role: "student" } })
    if (!student) {
      return null
    }
    return await student.update({ roomId: null })
  }
}
