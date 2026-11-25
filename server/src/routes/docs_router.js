const Router = require("koa-router")
const cache = require("../utils/cache")

const router = new Router()

const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "广东工业大学学生宿舍管理系统 API",
    version: "2.0.0",
    description:
      "现代化前后端分离宿舍管理系统接口文档，包含 RBAC 鉴权、宿舍与人员管理、日常打卡记录、跨午夜作息行为画像分析以及数据大屏实时聚合。"
  },
  servers: [{ url: "/api", description: "当前服务" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    }
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: "Auth & User", description: "认证、个人档案、学生与管理员管理" },
    { name: "Building & Room", description: "宿舍楼、楼层、宿舍房间与保洁员" },
    { name: "Record & Analytics", description: "日常打卡、作息画像分析与数据大屏聚合" },
    { name: "Evaluate", description: "宿舍评价与评分" },
    { name: "System", description: "系统健康检查与缓存状态" }
  ],
  paths: {
    "/user/login": {
      post: {
        tags: ["Auth & User"],
        summary: "用户登录",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["account", "password"],
                properties: {
                  account: { type: "string", example: "superAdmin" },
                  password: { type: "string", example: "123456" }
                }
              }
            }
          }
        },
        responses: { "200": { description: "登录成功，返回 JWT Token" } }
      }
    },
    "/user/register": {
      post: {
        tags: ["Auth & User"],
        summary: "学生注册",
        security: [],
        responses: { "200": { description: "注册成功（不含密码字段）" } }
      }
    },
    "/user/info": {
      get: {
        tags: ["Auth & User"],
        summary: "获取当前登录用户信息（含自动续期 Token）",
        responses: { "200": { description: "当前用户信息" } }
      }
    },
    "/user/updateInfo": {
      post: {
        tags: ["Auth & User"],
        summary: "更新个人资料/密码/新生首次选房（白名单防提权）",
        responses: { "200": { description: "更新后的用户信息" } }
      }
    },
    "/user/getStudentInfoByIdOrAccount": {
      get: {
        tags: ["Auth & User"],
        summary: "按 ID 或学号查询学生完整档案与 30 天作息画像（管理员）",
        parameters: [
          { name: "type", in: "query", schema: { type: "string", enum: ["id", "account"] } },
          { name: "value", in: "query", required: true, schema: { type: "string" } }
        ],
        responses: { "200": { description: "学生档案与作息画像" } }
      }
    },
    "/building/getBuildings": {
      get: {
        tags: ["Building & Room"],
        summary: "获取全部宿舍楼及楼层/房间/学生统计（带缓存）",
        responses: { "200": { description: "宿舍楼列表" } }
      }
    },
    "/building/getManageBuildings": {
      get: {
        tags: ["Building & Room"],
        summary: "获取当前账号管理的宿舍楼列表",
        responses: { "200": { description: "管理的宿舍楼" } }
      }
    },
    "/building/addBuildingWithRoom": {
      post: {
        tags: ["Building & Room"],
        summary: "新增宿舍楼并批量生成楼层与房间（超管）",
        responses: { "200": { description: "创建成功" } }
      }
    },
    "/floor/getFloorsDetail": {
      get: {
        tags: ["Building & Room"],
        summary: "获取宿舍楼各楼层房间入住情况与保洁员（管理员）",
        parameters: [{ name: "buildingId", in: "query", required: true, schema: { type: "integer" } }],
        responses: { "200": { description: "楼层详情列表" } }
      }
    },
    "/room/getRooms": {
      get: {
        tags: ["Building & Room"],
        summary: "查询宿舍房间列表及入住饱和度",
        parameters: [
          { name: "buildingId", in: "query", schema: { type: "integer" } },
          { name: "floorId", in: "query", schema: { type: "integer" } }
        ],
        responses: { "200": { description: "房间列表" } }
      }
    },
    "/record/addRecord": {
      post: {
        tags: ["Record & Analytics"],
        summary: "学生打卡（起床 getup / 归宿 back / 打扫 clean）",
        responses: { "200": { description: "打卡成功" } }
      }
    },
    "/record/getUserBehaviorProfile": {
      get: {
        tags: ["Record & Analytics"],
        summary: "获取学生近 N 天作息行为画像（支持跨午夜归寝判定）",
        parameters: [
          { name: "userId", in: "query", schema: { type: "integer" } },
          { name: "days", in: "query", schema: { type: "integer", default: 30 } }
        ],
        responses: { "200": { description: "作息行为画像对象" } }
      }
    },
    "/record/getDashboardScreenData": {
      get: {
        tags: ["Record & Analytics"],
        summary: "数据大屏与楼栋作息风险预警聚合接口（带缓存，管理员）",
        parameters: [
          { name: "buildingId", in: "query", required: true, schema: { type: "integer" } },
          { name: "trendDays", in: "query", schema: { type: "integer", default: 7 } },
          { name: "profileDays", in: "query", schema: { type: "integer", default: 30 } }
        ],
        responses: { "200": { description: "大屏聚合指标、趋势、画像分布与风险预警名单" } }
      }
    },
    "/record/getRecordTableData": {
      get: {
        tags: ["Record & Analytics"],
        summary: "分页检索起床/归宿/清扫记录（联表查询，管理员）",
        parameters: [
          { name: "type", in: "query", required: true, schema: { type: "string", enum: ["getup", "back", "clean"] } },
          { name: "current", in: "query", schema: { type: "integer", default: 1 } },
          { name: "step", in: "query", schema: { type: "integer", default: 10 } }
        ],
        responses: { "200": { description: "分页记录列表" } }
      }
    },
    "/evaluate/getEvaluates": {
      get: {
        tags: ["Evaluate"],
        summary: "按房间或评价人查询宿舍评价",
        responses: { "200": { description: "评价列表" } }
      }
    },
    "/health": {
      get: {
        tags: ["System"],
        summary: "服务健康检查与缓存模式状态",
        security: [],
        responses: { "200": { description: "运行正常" } }
      }
    }
  }
}

router.get("/openapi.json", async ctx => {
  ctx.body = openApiSpec
})

router.get("/health", async ctx => {
  ctx.body = {
    success: true,
    data: {
      status: "ok",
      uptimeSeconds: Math.round(process.uptime()),
      cache: cache.getStats(),
      timestamp: new Date().toISOString()
    }
  }
})

router.get("/docs", async ctx => {
  ctx.type = "text/html; charset=utf-8"
  ctx.body = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>宿舍管理系统 OpenAPI 文档</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui.css" />
  <style>
    body { margin: 0; background: #f6f7fb; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; }
    .topbar { display: none !important; }
    .doc-banner { background: linear-gradient(135deg, #981a44, #233142); color: #fff; padding: 18px 28px; display: flex; justify-content: space-between; align-items: center; }
    .doc-banner a { color: #fff7e8; text-decoration: none; border: 1px solid rgba(255,255,255,.35); padding: 6px 14px; border-radius: 6px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="doc-banner">
    <div>
      <strong style="font-size:18px;">广东工业大学学生宿舍管理系统 · OpenAPI 3.0</strong>
      <div style="font-size:12px;opacity:.82;margin-top:4px;">支持直接在线调试 · 点击 Authorize 输入 Bearer Token</div>
    </div>
    <div>
      <a href="/api/openapi.json" target="_blank">下载 OpenAPI JSON</a>
      <a href="/" style="margin-left:10px;">返回系统</a>
    </div>
  </div>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
  <script>
    if (window.SwaggerUIBundle) {
      window.SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#swagger-ui', persistAuthorization: true });
    } else {
      document.getElementById('swagger-ui').innerHTML = '<div style="padding:32px;">离线模式下可直接访问 <a href="/api/openapi.json">/api/openapi.json</a> 查看完整接口定义。</div>';
    }
  </script>
</body>
</html>`
})

module.exports = router.routes()
