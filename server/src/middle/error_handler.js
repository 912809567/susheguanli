const ResBody = require("../struct/ResBody")

module.exports = function() {
  return async function(ctx, next) {
    try {
      await next()
    } catch (err) {
      const rawMessage = err && err.message ? String(err.message) : "服务器内部错误"
      const dashIndex = rawMessage.indexOf("-")
      const prefixCode = dashIndex > 0 ? parseInt(rawMessage.slice(0, dashIndex), 10) : NaN

      if (!isNaN(prefixCode) && prefixCode >= 400 && prefixCode < 600) {
        ctx.status = prefixCode
        err.message = rawMessage.slice(dashIndex + 1)
      } else if (err.status === 401 || err.statusCode === 401) {
        ctx.status = 401
        err.message = "身份认证已过期，请重新登录"
      } else if (err.status && err.status >= 400 && err.status < 600) {
        ctx.status = err.status
      } else {
        ctx.status = 500
      }

      ctx.body = new ResBody({
        success: false,
        msg: err.message
      })
      ctx.app.emit("error", err, ctx)
    }
  }
}
