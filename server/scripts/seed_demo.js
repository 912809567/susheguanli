/**
 * 幂等演示数据种子脚本：
 * - 保留已有账号（superAdmin / admin / 123456 等）和现有数据
 * - 为西三、西四补充完整房间与多类作息画像学生（自律稳定型、学习忙碌型、休息规律型、作息风险型、普通波动型）
 * - 生成近 30 天贴近真实的起床、归宿（含跨午夜 00:15~01:30）、打扫及宿舍评价样本
 */
const moment = require("moment")
const db = require("../src/db/index")
require("../src/db/db_generator")
const {
  Building,
  Floor,
  Room,
  User,
  Cleaner,
  GetupRecord,
  BackRecord,
  CleanRecord,
  Evaluate
} = require("../src/model")
const { hash } = require("../src/utils/bcypt")

// 确定性伪随机，保证结果稳定自然
let seed = 20260522
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
function randInt(min, max) {
  return Math.floor(rand() * (max - min + 1)) + min
}

// 五类典型作息画像模板
const ARCHETYPES = {
  self_disciplined: {
    getupBase: 7 * 60 + 10, // 07:10
    getupJitter: 20,
    backBase: 21 * 60 + 10, // 21:10
    backJitter: 25,
    coverage: 0.92,
    cleanChance: 0.35
  },
  busy: {
    getupBase: 7 * 60 + 20, // 07:20 早起
    getupJitter: 25,
    backBase: 23 * 60 + 15, // 23:15 晚归（含跨午夜）
    backJitter: 45,
    coverage: 0.88,
    cleanChance: 0.18
  },
  rest_regular: {
    getupBase: 9 * 60 + 15, // 09:15 晚起
    getupJitter: 30,
    backBase: 21 * 60 + 15, // 21:15 早归
    backJitter: 25,
    coverage: 0.85,
    cleanChance: 0.25
  },
  risk: {
    getupBase: 10 * 60 + 30, // 10:30 晚起
    getupJitter: 65,
    backBase: 24 * 60 + 25, // 次日 00:25 跨午夜晚归
    backJitter: 55,
    coverage: 0.78,
    cleanChance: 0.06
  },
  normal_wave: {
    getupBase: 8 * 60 + 5, // 08:05 中间波动
    getupJitter: 70,
    backBase: 22 * 60 + 5, // 22:05 中间波动
    backJitter: 75,
    coverage: 0.8,
    cleanChance: 0.2
  }
}

const DEMO_STUDENTS = [
  // 西三 102（自律学霸寝）
  { account: "2024010201", name: "林致远", phone: "13800138101", building: "西三", layer: 1, roomNo: 102, type: "self_disciplined" },
  { account: "2024010202", name: "陈思齐", phone: "13800138102", building: "西三", layer: 1, roomNo: 102, type: "self_disciplined" },
  { account: "2024010203", name: "周明轩", phone: "13800138103", building: "西三", layer: 1, roomNo: 102, type: "self_disciplined" },
  // 西三 103（实验室忙碌寝）
  { account: "2024010301", name: "黄俊杰", phone: "13800138104", building: "西三", layer: 1, roomNo: 103, type: "busy" },
  { account: "2024010302", name: "吴泽宇", phone: "13800138105", building: "西三", layer: 1, roomNo: 103, type: "busy" },
  { account: "2024010303", name: "郑浩然", phone: "13800138106", building: "西三", layer: 1, roomNo: 103, type: "self_disciplined" },
  // 西三 201（休息规律寝）
  { account: "2024020101", name: "梁嘉豪", phone: "13800138201", building: "西三", layer: 2, roomNo: 201, type: "rest_regular" },
  { account: "2024020102", name: "何子墨", phone: "13800138202", building: "西三", layer: 2, roomNo: 201, type: "rest_regular" },
  { account: "2024020103", name: "罗文博", phone: "13800138203", building: "西三", layer: 2, roomNo: 201, type: "normal_wave" },
  // 西三 202（作息风险重点关注寝）
  { account: "2024020201", name: "张夜航", phone: "13800138204", building: "西三", layer: 2, roomNo: 202, type: "risk" },
  { account: "2024020202", name: "谢晨曦", phone: "13800138205", building: "西三", layer: 2, roomNo: 202, type: "risk" },
  { account: "2024020203", name: "邓云帆", phone: "13800138206", building: "西三", layer: 2, roomNo: 202, type: "normal_wave" },
  // 西三 301（普通均衡寝）
  { account: "2024030101", name: "许景行", phone: "13800138301", building: "西三", layer: 3, roomNo: 301, type: "normal_wave" },
  { account: "2024030102", name: "蔡宇航", phone: "13800138302", building: "西三", layer: 3, roomNo: 301, type: "rest_regular" },
  { account: "2024030103", name: "叶知秋", phone: "13800138303", building: "西三", layer: 3, roomNo: 301, type: "self_disciplined" },
  // 西三 302（早起忙碌寝）
  { account: "2024030201", name: "彭博闻", phone: "13800138304", building: "西三", layer: 3, roomNo: 302, type: "busy" },
  { account: "2024030202", name: "苏子轩", phone: "13800138305", building: "西三", layer: 3, roomNo: 302, type: "risk" },
  // 西四 101 & 102
  { account: "2024040101", name: "陆星辰", phone: "13800138401", building: "西四", layer: 1, roomNo: 101, type: "self_disciplined" },
  { account: "2024040102", name: "唐思源", phone: "13800138402", building: "西四", layer: 1, roomNo: 101, type: "busy" },
  { account: "2024040103", name: "韩奕辰", phone: "13800138403", building: "西四", layer: 1, roomNo: 102, type: "rest_regular" },
  { account: "2024040104", name: "冯书豪", phone: "13800138404", building: "西四", layer: 1, roomNo: 102, type: "risk" }
]

async function ensureBuildingFloorRoom(buildingName, layer, roomNo) {
  let building = await Building.findOne({ where: { name: buildingName } })
  if (!building) {
    building = await Building.create({ name: buildingName })
  }
  let floor = await Floor.findOne({ where: { buildingId: building.id, layer } })
  if (!floor) {
    floor = await Floor.create({ layer, buildingId: building.id })
  }
  let room = await Room.findOne({ where: { buildingId: building.id, number: roomNo } })
  if (!room) {
    room = await Room.create({
      number: roomNo,
      status: 1,
      peopleNum: 6,
      floorId: floor.id,
      buildingId: building.id
    })
  }
  return { building, floor, room }
}

async function seedRecordsForStudent(user, archetypeKey, days = 30) {
  const existingCount = await GetupRecord.count({ where: { userId: user.id } })
  if (existingCount >= 12) return 0

  const cfg = ARCHETYPES[archetypeKey] || ARCHETYPES.normal_wave
  const getupBatch = []
  const backBatch = []
  const cleanBatch = []

  const existingCleanDates = new Set(
    (
      await CleanRecord.findAll({
        where: { roomId: user.roomId },
        attributes: ["createdAt"],
        raw: true
      })
    ).map(r => moment(r.createdAt).format("YYYY-MM-DD"))
  )

  for (let d = days - 1; d >= 0; d--) {
    const dayMoment = moment().subtract(d, "days").startOf("day")
    const dateKey = dayMoment.format("YYYY-MM-DD")

    // 早起记录
    if (rand() <= cfg.coverage) {
      const mins = Math.max(
        5 * 60 + 20,
        Math.min(13 * 60, cfg.getupBase + randInt(-cfg.getupJitter, cfg.getupJitter))
      )
      const ts = moment(dayMoment).add(mins, "minutes").toDate()
      getupBatch.push({ userId: user.id, roomId: user.roomId, createdAt: ts, updatedAt: ts })
    }

    // 归宿记录（支持跨午夜 00:00~02:00，落在次日凌晨但仍在查询窗口内）
    if (rand() <= cfg.coverage) {
      const mins = Math.max(
        19 * 60 + 10,
        Math.min(25 * 60 + 40, cfg.backBase + randInt(-cfg.backJitter, cfg.backJitter))
      )
      let tsMoment
      if (mins >= 1440) {
        // 落在当天凌晨 00:xx~01:xx，确保不超过当前时间
        tsMoment = moment(dayMoment).add(mins - 1440, "minutes")
      } else {
        tsMoment = moment(dayMoment).add(mins, "minutes")
      }
      if (tsMoment.isSameOrBefore(moment())) {
        const ts = tsMoment.toDate()
        backBatch.push({ userId: user.id, roomId: user.roomId, createdAt: ts, updatedAt: ts })
      }
    }

    // 打扫记录（每间宿舍每天最多 1 条）
    if (!existingCleanDates.has(dateKey) && rand() <= cfg.cleanChance) {
      existingCleanDates.add(dateKey)
      const ts = moment(dayMoment).add(randInt(14 * 60, 20 * 60), "minutes").toDate()
      if (moment(ts).isSameOrBefore(moment())) {
        cleanBatch.push({ userId: user.id, roomId: user.roomId, createdAt: ts, updatedAt: ts })
      }
    }
  }

  if (getupBatch.length) await GetupRecord.bulkCreate(getupBatch)
  if (backBatch.length) await BackRecord.bulkCreate(backBatch)
  if (cleanBatch.length) await CleanRecord.bulkCreate(cleanBatch)
  return getupBatch.length + backBatch.length + cleanBatch.length
}

async function run() {
  await db.sequelize.authenticate()
  const pwdHash = hash("123456")
  const checkTime = moment().subtract(35, "days").toDate()

  // 确保西三 1~4 层都有多个房间，方便热力图与分宿匹配展示
  for (const [bName, layers, roomsPerLayer] of [
    ["西三", [1, 2, 3, 4], 4],
    ["西四", [1, 2], 3]
  ]) {
    for (const layer of layers) {
      for (let j = 1; j <= roomsPerLayer; j++) {
        await ensureBuildingFloorRoom(bName, layer, layer * 100 + j)
      }
    }
  }

  // 给演示学生补齐账号和 30 天记录
  let createdUsers = 0
  let createdRecords = 0
  for (const item of DEMO_STUDENTS) {
    const { room } = await ensureBuildingFloorRoom(item.building, item.layer, item.roomNo)
    let user = await User.findOne({ where: { account: item.account } })
    if (!user) {
      user = await User.create({
        account: item.account,
        name: item.name,
        phone: item.phone,
        password: pwdHash,
        role: "student",
        roomId: room.id,
        checkTime
      })
      createdUsers++
    }
    createdRecords += await seedRecordsForStudent(user, item.type, 30)
  }

  // 给原有学生（如 123456 孙权等）补充近 30 天记录（若记录很少）
  const legacyTypes = {
    "123456": "self_disciplined",
    "111111": "busy",
    "222222": "rest_regular",
    "333333": "risk"
  }
  for (const [acc, type] of Object.entries(legacyTypes)) {
    const u = await User.findOne({ where: { account: acc } })
    if (u && u.roomId) {
      createdRecords += await seedRecordsForStudent(u, type, 30)
    }
  }

  // 确保楼栋保洁员与楼层绑定，及部分房间评价
  const superAdmin = await User.findOne({ where: { role: "superAdmin" } })
  const xisan = await Building.findOne({ where: { name: "西三" } })
  if (xisan) {
    const existingCleaner = await Cleaner.findOne({ where: { buildingId: xisan.id } })
    let cleaner = existingCleaner
    if (!cleaner) {
      cleaner = await Cleaner.create({ name: "李阿姨", phone: "13700137001", buildingId: xisan.id })
    }
    await Floor.update(
      { cleanerId: cleaner.id },
      { where: { buildingId: xisan.id, cleanerId: null } }
    )
    if (superAdmin) {
      const sampleRooms = await Room.findAll({ where: { buildingId: xisan.id }, limit: 6 })
      const notes = [
        { score: 96, note: "地面整洁、物品摆放有序，示范宿舍！" },
        { score: 91, note: "整体干净卫生，阳台略微凌乱已提醒整理。" },
        { score: 85, note: "卫生良好，注意及时倾倒垃圾桶。" },
        { score: 78, note: "桌面杂物偏多，建议加强日常整理。" }
      ]
      for (let i = 0; i < sampleRooms.length; i++) {
        const cnt = await Evaluate.count({ where: { roomId: sampleRooms[i].id } })
        if (cnt === 0) {
          const tpl = notes[i % notes.length]
          await Evaluate.create({
            roomId: sampleRooms[i].id,
            userId: superAdmin.id,
            score: tpl.score,
            note: tpl.note
          })
        }
      }
    }
  }

  console.log(`SEED_DONE: createdUsers=${createdUsers}, createdRecords=${createdRecords}`)
  process.exit(0)
}

run().catch(err => {
  console.error("SEED_ERROR:", err)
  process.exit(1)
})
