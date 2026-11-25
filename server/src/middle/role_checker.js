module.exports = function requireRole(allowedRoles = []) {
  return async function(ctx, next) {
    const user = ctx.state.user
    if (!user || !allowedRoles.includes(user.role)) {
      throw new Error("403-无权限访问该接口")
    }
    await next()
  }
}
