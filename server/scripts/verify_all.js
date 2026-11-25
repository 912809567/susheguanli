/**
 * 一键全量自动化回归验收脚本（默认针对 http://localhost:8080）
 * 覆盖：Health / OpenAPI / 登录与脱敏 / 防提权 / RBAC / 大屏聚合与缓存 / 房态热力图 / 智能分宿匹配 / WebSocket 门禁推送
 */
const assert = require("assert")
const WebSocket = require("ws")

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:8080"
const WS_URL = BASE.replace(/^http/, "ws") + "/ws"

async function req(method, path, token, body) {
  const t0 = Date.now()
  const res = await fetch(BASE + path, {
    method,
    headers: Object.assign(
      { "Content-Type": "application/json" },
      token ? { Authorization: token } : {}
    ),
    body: body ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {
    json = text
  }
  return { status: res.status, ms: Date.now() - t0, json }
}

async function run() {
  const results = []
  const pass = (name, detail) => {
    results.push({ name, detail })
    console.log(`  [PASS] ${name}${detail ? " — " + detail : ""}`)
  }

  console.log(`\nRunning Dormitory Management v2.0 verification against ${BASE} ...\n`)

  // 1. Health & OpenAPI
  const health = await req("GET", "/api/health")
  assert.strictEqual(health.status, 200)
  assert.strictEqual(health.json.data.status, "ok")
  pass("Health endpoint", `cache=${health.json.data.cache.mode}, ${health.ms}ms`)

  const openapi = await req("GET", "/api/openapi.json")
  assert.strictEqual(openapi.status, 200)
  assert.strictEqual(openapi.json.openapi, "3.0.3")
  pass("OpenAPI 3.0 spec", `paths=${Object.keys(openapi.json.paths).length}`)

  // 2. Auth & password redaction
  const adminLogin = await req("POST", "/api/user/login", null, {
    account: "superAdmin",
    password: "123456"
  })
  const stuLogin = await req("POST", "/api/user/login", null, {
    account: "123456",
    password: "123456"
  })
  const adminToken = adminLogin.json?.data?.token
  const stuToken = stuLogin.json?.data?.token
  assert.ok(adminToken, "superAdmin login token")
  assert.ok(stuToken, "student login token")

  const adminInfo = await req("GET", "/api/user/info", adminToken)
  assert.strictEqual("password" in adminInfo.json.data, false)
  pass("Auth & password redaction", `role=${adminInfo.json.data.role}`)

  // 3. Security: privilege escalation & RBAC
  await req("POST", "/api/user/updateInfo", stuToken, { role: "superAdmin" })
  const stuInfoAfter = await req("GET", "/api/user/info", stuToken)
  assert.strictEqual(stuInfoAfter.json.data.role, "student")
  pass("Prevent privilege escalation on /updateInfo")

  const rbacDash = await req("GET", "/api/record/getDashboardScreenData?buildingId=1", stuToken)
  const rbacMatch = await req("POST", "/api/match/recommend", stuToken, {})
  const rbacHeat = await req("GET", "/api/floor/getHeatmap?buildingId=1", stuToken)
  const rbacOther = await req("GET", "/api/record/getUserBehaviorProfile?userId=99999", stuToken)
  assert.strictEqual(rbacDash.status, 403)
  assert.strictEqual(rbacMatch.status, 403)
  assert.strictEqual(rbacHeat.status, 403)
  assert.strictEqual(rbacOther.status, 403)
  pass("RBAC & IDOR protection", "4/4 unauthorized requests blocked with 403")

  // 4. Core performance & caching
  const buildings = await req("GET", "/api/building/getBuildings", adminToken)
  assert.strictEqual(buildings.status, 200)
  const bid = buildings.json.data.buildings[0].id

  const dash1 = await req("GET", `/api/record/getDashboardScreenData?buildingId=${bid}`, adminToken)
  const dash2 = await req("GET", `/api/record/getDashboardScreenData?buildingId=${bid}`, adminToken)
  assert.strictEqual(dash1.status, 200)
  assert.strictEqual(dash2.status, 200)
  pass(
    "Dashboard aggregation & cache",
    `1st=${dash1.ms}ms, 2nd(cached)=${dash2.ms}ms, focus=${dash1.json.data.totalFocusCount}`
  )

  // 5. Building Room Heatmap
  const heatmap = await req("GET", `/api/floor/getHeatmap?buildingId=${bid}`, adminToken)
  assert.strictEqual(heatmap.status, 200)
  assert.ok(heatmap.json.data.summary.totalRooms > 0)
  pass(
    "Building Room Heatmap API",
    `rooms=${heatmap.json.data.summary.totalRooms}, students=${heatmap.json.data.summary.totalStudents}, ${heatmap.ms}ms`
  )

  // 6. Smart Room Matching Engine
  const matchRes = await req("POST", "/api/match/recommend", adminToken, {
    preferences: { earlyGetup: 90, earlyBack: 88, stability: 85, cleanActive: 80 },
    buildingId: bid,
    limit: 5
  })
  assert.strictEqual(matchRes.status, 200)
  assert.ok(matchRes.json.data.recommendations.length > 0)
  const top1 = matchRes.json.data.recommendations[0]
  pass(
    "Smart Room Matching Engine",
    `TOP1=${top1.buildingName} ${top1.roomNumber}室 (${top1.matchScore}%), ${matchRes.ms}ms`
  )

  // 7. WebSocket live gate push
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_URL)
    const timeout = setTimeout(() => {
      ws.close()
      reject(new Error("WebSocket gate_event timeout"))
    }, 5000)

    ws.on("open", async () => {
      try {
        const sim = await req("POST", "/api/gate/simulate", adminToken, {
          buildingId: bid,
          type: "random"
        })
        assert.strictEqual(sim.status, 200)
      } catch (err) {
        clearTimeout(timeout)
        ws.close()
        reject(err)
      }
    })

    ws.on("message", raw => {
      const msg = JSON.parse(String(raw))
      if (msg.type === "gate_event") {
        clearTimeout(timeout)
        ws.close()
        pass(
          "WebSocket live gate push",
          `${msg.payload.studentName} (${msg.payload.roomNumber}室) ${msg.payload.actionLabel}`
        )
        resolve()
      }
    })

    ws.on("error", err => {
      clearTimeout(timeout)
      reject(err)
    })
  })

  console.log(`\nALL ${results.length} VERIFICATION CHECKS PASSED.\n`)
}

run().catch(err => {
  console.error("\nVERIFICATION FAILED:", err)
  process.exit(1)
})
