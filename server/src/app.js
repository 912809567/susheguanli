// ====   require here   ====
// 配置
const { sysConfig } = require("./config")
// package
const http = require("http")
const path = require("path")
const Koa = require("koa")
const Router = require("koa-router")
const KoaBody = require("koa-body")
const koaJwt = require("koa-jwt")
const cors = require("@koa/cors")
const koaStatic = require("koa-static")
const compress = require("koa-compress")
const KoaLoger = require("koa-logger")
// 自定义中间件
const errorHandle = require("./middle/error_handler")
const tokenChecker = require("./middle/token_checker")
const wsHub = require("./utils/ws_hub")
// 其他
const dbGenerator = require("./db/db_generator")
// ==== code from here ====

// 实例化
const app = new Koa()
const router = new Router()

// 建立数据库连接
dbGenerator()

// log
app.use(KoaLoger())

// Gzip 压缩响应体
app.use(
  compress({
    threshold: 2048
  })
)

// 处理跨域
app.use(cors())

// 错误处理
app.use(errorHandle())

// 处理静态资源（带 hash 的静态资源启用长期缓存，index.html 不缓存）
const staticPath = "../static"
app.use(
  koaStatic(path.join(__dirname, staticPath), {
    maxage: 1000 * 60 * 60 * 24 * 7,
    setHeaders(res, filePath) {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache")
      }
    }
  })
)

// 解析 Body
app.use(
  KoaBody({
    multipart: true,
    formidable: {
      maxFieldsSize: 2000 * 1024 * 1024
    }
  })
)

// jwt 处理
app.use(
  koaJwt({ secret: sysConfig.tokenSalt }).unless({
    path: [
      /^\/api\/test/,
      /^\/api\/health/,
      /^\/api\/docs/,
      /^\/api\/openapi\.json/,
      /^\/api\/user\/login/,
      /^\/api\/user\/register/,
      /^((?!\/api).)*$/ // 设置除了私有接口外的其它资源，可以不需要认证访问
    ]
  })
)

app.use(tokenChecker())

// 创建路由
router.use("/api", require("./routes/docs_router"))
router.use("/api/user", require("./routes/user_router"))
router.use("/api/building", require("./routes/building_router"))
router.use("/api/floor", require("./routes/floor_router"))
router.use("/api/room", require("./routes/room_router"))
router.use("/api/evaluate", require("./routes/evaluate_router"))
router.use("/api/record", require("./routes/record_router"))
router.use("/api/cleaner", require("./routes/cleaner_router"))
router.use("/api/match", require("./routes/match_router"))
router.use("/api/gate", require("./routes/gate_router"))

app.use(router.routes())

const server = http.createServer(app.callback())
wsHub.attach(server)

server.listen(sysConfig.port)
console.log(`serve running on: http://localhost:${sysConfig.port} (WebSocket: /ws)`)
