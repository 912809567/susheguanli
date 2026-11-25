const { User } = require("../model")

/**
 * 校验管理员对指定楼栋的访问权限（superAdmin 拥有全部楼栋权限）
 */
async function assertBuildingAccess(ctxUser, buildingId) {
  if (!ctxUser) {
    throw new Error("401-未登录")
  }
  if (ctxUser.role === "superAdmin") {
    return true
  }
  if (ctxUser.role !== "admin") {
    throw new Error("403-无权限访问宿舍楼管理数据")
  }
  const user = await User.findById(ctxUser.userId)
  if (!user) {
    throw new Error("403-管理员身份无效")
  }
  const buildings = await user.getBuildings({ attributes: ["id"] })
  const allowedIds = buildings.map(b => Number(b.id))
  if (!allowedIds.includes(Number(buildingId))) {
    throw new Error("403-您未被授权访问该宿舍楼的数据")
  }
  return true
}

module.exports = {
  assertBuildingAccess
}
