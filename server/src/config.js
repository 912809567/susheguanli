const fs = require("fs")
const path = require("path")

// 轻量加载 server/.env（无需额外依赖）
const envPath = path.join(__dirname, "../.env")
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eqIndex = trimmed.indexOf("=")
    if (eqIndex > 0) {
      const key = trimmed.slice(0, eqIndex).trim()
      const value = trimmed.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, "")
      if (process.env[key] === undefined) {
        process.env[key] = value
      }
    }
  }
}

function toBool(val, fallback) {
  if (val === undefined || val === "") return fallback
  return String(val).toLowerCase() === "true"
}

/**
 * 开发模式说明：
 * 开启 devMode，Token 不会验证有效性，所有的合法 Token 都会通过验证
 * 关闭 devMode 后，Token 会验证有效性，防止 Token 泛滥
 */
const sysConfig = {
  devMode: toBool(process.env.DEV_MODE, false), // 是否开启开发模式
  port: Number(process.env.PORT) || 8080,
  pwdSaltRound: 10,
  tokenSalt: process.env.JWT_SECRET || "dormitory-dev-jwt-secret",
  tokenExp: Number(process.env.JWT_EXP) || 3600 * 24 * 14, // 14 Days 用户单次登录的时长
  maxDevice: Number(process.env.MAX_DEVICE) || 3 // Token 可存放的设备数
}

const databaseConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : "",
  name: process.env.DB_NAME || "dormitory",
  rebuild: toBool(process.env.DB_REBUILD, false), // 是否每次重启服务器时重建数据库
  logging: toBool(process.env.DB_LOGGING, false) // 是否在控制台输出建表语句
}

module.exports = {
  sysConfig,
  databaseConfig
}
