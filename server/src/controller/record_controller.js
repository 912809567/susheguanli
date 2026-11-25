const {
  User,
  GetupRecord,
  CleanRecord,
  BackRecord,
  Room,
  Floor,
  Building
} = require("../model")
const { Op } = require("sequelize")
const moment = require("moment")

const getupEarlyPoint = 8
const backEarlyPoint = 22
const backMidnightCutoffHour = 5 // 凌晨 00:00~04:59 归寝视作跨午夜晚归
const defaultProfileDays = 30
const minProfileCoverage = 0.5
const highProfileRate = 0.7
const lowProfileRate = 0.3
const stableStdMinutes = 90

function toRate(count, total) {
  if (!total) {
    return 0
  }
  return Number((count / total).toFixed(4))
}

function isGetupEarly(date) {
  return moment(date).hours() < getupEarlyPoint
}

function isBackEarly(date) {
  const hour = moment(date).hours()
  return hour >= backMidnightCutoffHour && hour < backEarlyPoint
}

function toMinutes(date, { shiftMidnight = false } = {}) {
  const m = moment(date)
  let hour = m.hours()
  if (shiftMidnight && hour < backMidnightCutoffHour) {
    hour += 24
  }
  return hour * 60 + m.minutes()
}

function average(numbers) {
  if (!numbers.length) {
    return null
  }
  return numbers.reduce((sum, item) => sum + item, 0) / numbers.length
}

function standardDeviation(numbers) {
  const avg = average(numbers)
  if (avg === null) {
    return null
  }
  const variance =
    numbers.reduce((sum, item) => sum + Math.pow(item - avg, 2), 0) /
    numbers.length
  return Number(Math.sqrt(variance).toFixed(2))
}

function formatMinuteTime(minutes) {
  if (minutes === null || minutes === undefined) {
    return "--"
  }
  const totalRounded = Math.round(minutes)
  const isNextDay = totalRounded >= 1440
  const normalized = ((totalRounded % 1440) + 1440) % 1440
  const hour = Math.floor(normalized / 60)
  const minute = normalized % 60
  const timeStr = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
  return isNextDay ? `次日 ${timeStr}` : timeStr
}

function buildBehaviorDimension(records, days, type) {
  const isBack = type === "back"
  const minutes = records.map(record =>
    toMinutes(record.createdAt, { shiftMidnight: isBack })
  )
  const earlyCount = records.filter(record =>
    isBack ? isBackEarly(record.createdAt) : isGetupEarly(record.createdAt)
  ).length
  const uniqueDays = new Set(
    records.map(record => moment(record.createdAt).format("YYYY-MM-DD"))
  ).size
  const coverage = Math.min(1, toRate(uniqueDays, days))
  const earlyRate = toRate(earlyCount, records.length)
  const avgMinutes = average(minutes)
  const stdMinutes = standardDeviation(minutes)
  let label = "中间型"

  if (!records.length) {
    label = "数据不足"
  } else if (earlyRate >= highProfileRate) {
    label = "偏早型"
  } else if (earlyRate <= lowProfileRate) {
    label = "偏晚型"
  }

  return {
    count: records.length,
    earlyCount,
    lateCount: records.length - earlyCount,
    coverage,
    earlyRate,
    avgTime: formatMinuteTime(avgMinutes),
    stdMinutes,
    stable: stdMinutes !== null && stdMinutes <= stableStdMinutes,
    label
  }
}

function buildProfileType(getup, back) {
  const noRecord = getup.count === 0 || back.count === 0
  const lowConfidence =
    getup.coverage < minProfileCoverage || back.coverage < minProfileCoverage
  const confidenceLevel = lowConfidence ? "low" : "high"
  const confidenceText = lowConfidence
    ? "样本覆盖率偏低，分类结果仅供参考"
    : "样本覆盖率较高，分类结果较可靠"

  if (noRecord) {
    return {
      profileType: "数据不足",
      profileTypeCode: "insufficient",
      riskLevel: "warning",
      riskText: "早起或归寝记录缺失，暂不建议直接定性",
      confidenceLevel: "none",
      confidenceText: "缺少关键记录"
    }
  }

  const earlyGetup = getup.earlyRate >= highProfileRate
  const lateGetup = getup.earlyRate <= lowProfileRate
  const earlyBack = back.earlyRate >= highProfileRate
  const lateBack = back.earlyRate <= lowProfileRate
  const stable = getup.stable && back.stable

  if (earlyGetup && earlyBack) {
    return {
      profileType: stable ? "自律稳定型" : "早起早归型",
      profileTypeCode: "self_disciplined",
      riskLevel: lowConfidence ? "warning" : "success",
      riskText: lowConfidence
        ? `早起和早归表现较好；${confidenceText}`
        : "早起和早归表现较好，作息风险较低",
      confidenceLevel,
      confidenceText
    }
  }
  if (earlyGetup && lateBack) {
    return {
      profileType: "学习忙碌型",
      profileTypeCode: "busy",
      riskLevel: "warning",
      riskText: `起床较早但归寝偏晚，建议关注休息时间；${confidenceText}`,
      confidenceLevel,
      confidenceText
    }
  }
  if (lateGetup && earlyBack) {
    return {
      profileType: "休息规律型",
      profileTypeCode: "rest_regular",
      riskLevel: lowConfidence ? "warning" : "info",
      riskText: `归寝较早但起床偏晚，整体风险中等；${confidenceText}`,
      confidenceLevel,
      confidenceText
    }
  }
  if (lateGetup && lateBack) {
    return {
      profileType: "作息风险型",
      profileTypeCode: "risk",
      riskLevel: "danger",
      riskText: `晚起和晚归同时明显，建议重点关注；${confidenceText}`,
      confidenceLevel,
      confidenceText
    }
  }

  return {
    profileType: stable ? "普通稳定型" : "普通波动型",
    profileTypeCode: stable ? "normal_stable" : "normal_wave",
    riskLevel: lowConfidence || !stable ? "warning" : "info",
    riskText: stable
      ? `作息处于中间水平，波动较小；${confidenceText}`
      : `作息处于中间水平，但波动较大；${confidenceText}`,
    confidenceLevel,
    confidenceText
  }
}

function getRecordModelByType(type) {
  switch (type) {
    case "getup":
      return GetupRecord
    case "back":
      return BackRecord
    case "clean":
      return CleanRecord
    default:
      throw new Error("400-无效的记录类型")
  }
}

async function getUserRecordsByRange(type, userId, days, pure = false) {
  const Model = getRecordModelByType(type)
  const safeDays = Math.max(1, Math.min(parseInt(days, 10) || 7, 180))
  const user = await User.findOne({
    where: { id: userId },
    include: [{ model: Room }]
  })
  if (!user) {
    throw new Error("404-用户不存在")
  }
  const roomId = user.roomId
  const roomNumber = user.room ? user.room.number : null
  const startMoment = moment()
    .subtract(safeDays - 1, "days")
    .startOf("day")
  const endMoment = moment().endOf("day")

  const records = await Model.findAll({
    where: {
      userId,
      roomId,
      createdAt: {
        [Op.between]: [startMoment.toDate(), endMoment.toDate()]
      }
    },
    attributes: { exclude: ["updatedAt", "deletedAt"] },
    order: [["createdAt", "ASC"]]
  })

  const recordByDate = new Map()
  for (const r of records) {
    const plain = r.toJSON()
    const dateKey = moment(plain.createdAt).format("YYYY-MM-DD")
    if (!recordByDate.has(dateKey)) {
      recordByDate.set(dateKey, plain)
    }
  }

  const allRecords = []
  for (let i = 0; i < safeDays; i++) {
    const dayMoment = moment(startMoment).add(i, "days")
    const dateKey = dayMoment.format("YYYY-MM-DD")
    let record = recordByDate.get(dateKey)
    if (record) {
      record.time = moment(record.createdAt).format("HH:mm")
    } else if (!pure) {
      record = Model.build({
        id: "fake" + i,
        roomId,
        userId,
        createdAt: dayMoment.toDate()
      }).toJSON()
      record.time = null
    } else {
      continue
    }
    record.date = dateKey
    record.userName = user.name
    record.roomNumber = roomNumber
    allRecords.push(record)
  }

  return allRecords.reverse()
}

async function getRecordLineChartData(type, roomId) {
  const Model = getRecordModelByType(type)
  const checkEarly = type === "back" ? isBackEarly : isGetupEarly
  const users = await User.findAll({
    where: { roomId, role: "student" },
    attributes: ["id", "name"]
  })
  const data = { columns: ["周期"], rows: [] }
  const dataCount = 5
  const dataStep = 7
  const maxDays = dataCount * dataStep

  for (let i = 0; i < dataCount; i++) {
    data.rows.push({ 周期: `最近${(i + 1) * dataStep}天` })
  }
  if (!users.length) {
    return data
  }

  const endMoment = moment().endOf("day")
  const maxStart = moment()
    .subtract(maxDays - 1, "days")
    .startOf("day")
  const userIds = users.map(u => u.id)

  const records = await Model.findAll({
    where: {
      userId: { [Op.in]: userIds },
      roomId,
      createdAt: {
        [Op.between]: [maxStart.toDate(), endMoment.toDate()]
      }
    },
    attributes: ["userId", "createdAt"],
    raw: true
  })

  const recordsByUser = new Map()
  for (const r of records) {
    if (!recordsByUser.has(r.userId)) {
      recordsByUser.set(r.userId, [])
    }
    recordsByUser.get(r.userId).push(r)
  }

  for (const user of users) {
    const label = user.name || `用户${user.id}`
    data.columns.push(label)
    const userRecords = recordsByUser.get(user.id) || []
    for (let i = 0; i < dataCount; i++) {
      const days = (i + 1) * dataStep
      const windowStart = moment()
        .subtract(days - 1, "days")
        .startOf("day")
        .valueOf()
      let earlyTimes = 0
      for (const r of userRecords) {
        if (moment(r.createdAt).valueOf() >= windowStart && checkEarly(r.createdAt)) {
          earlyTimes++
        }
      }
      data.rows[i][label] = (earlyTimes / days).toFixed(4)
    }
  }
  return data
}

async function getUnifiedTableData(
  type,
  { current = 1, step = 10, buildingId, floorId, roomId, userId, startTime, endTime }
) {
  const Model = getRecordModelByType(type)
  const safeCurrent = Math.max(1, parseInt(current, 10) || 1)
  const safeStep = Math.max(1, Math.min(parseInt(step, 10) || 10, 500))

  const startDate = startTime
    ? moment(startTime).startOf("day").toDate()
    : moment(0).toDate()
  const endDate = endTime
    ? moment(endTime).endOf("day").toDate()
    : moment().endOf("day").toDate()

  const where = {
    createdAt: {
      [Op.between]: [startDate, endDate]
    }
  }
  if (userId) {
    where.userId = userId
  } else if (roomId) {
    where.roomId = roomId
  }

  const roomWhere = {}
  let requireRoom = false
  if (!userId && !roomId) {
    if (floorId) {
      roomWhere.floorId = floorId
      requireRoom = true
    } else if (buildingId) {
      roomWhere.buildingId = buildingId
      requireRoom = true
    }
  }

  const result = await Model.findAndCountAll({
    where,
    include: [
      {
        model: User,
        attributes: ["id", "name", "account", "phone", "role", "checkTime"]
      },
      {
        model: Room,
        where: requireRoom ? roomWhere : undefined,
        required: requireRoom,
        include: [
          { model: Floor, attributes: ["id", "layer"] },
          { model: Building, attributes: ["id", "name"] }
        ]
      }
    ],
    limit: safeStep,
    offset: safeStep * (safeCurrent - 1),
    order: [["createdAt", "DESC"]],
    distinct: true
  })

  const rows = result.rows.map(row => {
    const plain = row.toJSON()
    const user = plain.user || {}
    const room = plain.room || {}
    const floor = room.floor || {}
    const building = room.building || {}

    let early = null
    if (type === "getup") {
      early = isGetupEarly(plain.createdAt)
    } else if (type === "back") {
      early = isBackEarly(plain.createdAt)
    }

    return {
      id: plain.id,
      userId: plain.userId,
      roomId: plain.roomId,
      createdAt: plain.createdAt,
      updatedAt: plain.updatedAt,
      account: user.account || "",
      name: user.name || "未知学生",
      phone: user.phone || "",
      role: user.role || "student",
      checkTime: user.checkTime || null,
      roomNumber: room.number || null,
      floorId: floor.id || null,
      floorLayer: floor.layer || null,
      buildingId: building.id || null,
      buildingName: building.name || "",
      time: moment(plain.createdAt).format("HH:mm"),
      date: moment(plain.createdAt).format("YYYY-MM-DD"),
      early
    }
  })

  return {
    count: result.count,
    rows
  }
}

module.exports = {
  // getup 相关
  async addGetupRecord(userId) {
    const user = await User.findOne({ where: { id: userId } })
    if (!user || !user.roomId) {
      throw new Error("400-尚未绑定宿舍，无法打卡")
    }
    const todayRecord = await GetupRecord.findOne({
      where: {
        userId: user.id,
        roomId: user.roomId,
        createdAt: {
          [Op.between]: [moment().startOf("day").toDate(), moment().endOf("day").toDate()]
        }
      }
    })
    if (todayRecord) {
      throw new Error("400-当天已经有记录，记录失败!")
    }
    return await GetupRecord.create({ userId: user.id, roomId: user.roomId })
  },
  async getUserGetupRecords(userId, days, pure = false) {
    return await getUserRecordsByRange("getup", userId, days, pure)
  },
  async getRoomGetupRecords(roomId, days, pure = false) {
    const users = await User.findAll({
      where: { roomId, role: "student" },
      attributes: ["id", "name"]
    })
    const entries = await Promise.all(
      users.map(async user => [
        user.name,
        await getUserRecordsByRange("getup", user.id, days, pure)
      ])
    )
    return Object.fromEntries(entries)
  },
  async getGetupRecordLineCharData(roomId) {
    return await getRecordLineChartData("getup", roomId)
  },
  async getGetupTableData(options) {
    return await getUnifiedTableData("getup", options)
  },

  // back 相关
  async addBackRecord(userId) {
    const user = await User.findOne({ where: { id: userId } })
    if (!user || !user.roomId) {
      throw new Error("400-尚未绑定宿舍，无法打卡")
    }
    const todayRecord = await BackRecord.findOne({
      where: {
        userId: user.id,
        roomId: user.roomId,
        createdAt: {
          [Op.between]: [moment().startOf("day").toDate(), moment().endOf("day").toDate()]
        }
      }
    })
    if (todayRecord) {
      throw new Error("400-当天已经有记录，记录失败!")
    }
    return await BackRecord.create({ userId: user.id, roomId: user.roomId })
  },
  async getUserBackRecords(userId, days, pure = false) {
    return await getUserRecordsByRange("back", userId, days, pure)
  },
  async getRoomBackRecords(roomId, days, pure = false) {
    const users = await User.findAll({
      where: { roomId, role: "student" },
      attributes: ["id", "name"]
    })
    const entries = await Promise.all(
      users.map(async user => [
        user.name,
        await getUserRecordsByRange("back", user.id, days, pure)
      ])
    )
    return Object.fromEntries(entries)
  },
  async getBackRecordLineCharData(roomId) {
    return await getRecordLineChartData("back", roomId)
  },
  async getBackTableData(options) {
    return await getUnifiedTableData("back", options)
  },

  // clean 相关
  async addCleanRecord(userId) {
    const user = await User.findOne({ where: { id: userId } })
    if (!user || !user.roomId) {
      throw new Error("400-尚未绑定宿舍，无法打卡")
    }
    const todayRecord = await CleanRecord.findOne({
      where: {
        roomId: user.roomId,
        createdAt: {
          [Op.between]: [moment().startOf("day").toDate(), moment().endOf("day").toDate()]
        }
      }
    })
    if (todayRecord) {
      throw new Error("400-当天已经有清扫记录，记录失败")
    }
    return await CleanRecord.create({
      userId: user.id,
      roomId: user.roomId
    })
  },
  async getUserCleanRecords(userId, days) {
    const safeDays = Math.max(1, Math.min(parseInt(days, 10) || 7, 180))
    const user = await User.findOne({
      where: { id: userId },
      include: [{ model: Room }]
    })
    if (!user) {
      throw new Error("404-用户不存在")
    }
    const startTime = moment()
      .subtract(safeDays - 1, "days")
      .startOf("day")
      .toDate()
    const todayEnd = moment().endOf("day").toDate()
    const records = await CleanRecord.findAll({
      where: {
        userId,
        roomId: user.roomId,
        createdAt: {
          [Op.between]: [startTime, todayEnd]
        }
      },
      attributes: { exclude: ["updatedAt", "deletedAt"] },
      order: [["createdAt", "DESC"]]
    })
    return records.map(record => {
      const plain = record.toJSON()
      plain.time = moment(plain.createdAt).format("HH:mm")
      plain.date = moment(plain.createdAt).format("YYYY-MM-DD")
      plain.userName = user.name
      plain.roomNumber = user.room ? user.room.number : null
      return plain
    })
  },
  async getRoomCleanRecords(roomId, days) {
    const safeDays = Math.max(1, Math.min(parseInt(days, 10) || 7, 180))
    const room = await Room.findOne({ where: { id: roomId } })
    if (!room) {
      return []
    }
    const startTime = moment()
      .subtract(safeDays - 1, "days")
      .startOf("day")
      .toDate()
    const todayEnd = moment().endOf("day").toDate()
    const records = await CleanRecord.findAll({
      where: {
        roomId,
        createdAt: {
          [Op.between]: [startTime, todayEnd]
        }
      },
      include: [{ model: User, attributes: ["id", "name"] }],
      attributes: { exclude: ["updatedAt", "deletedAt"] },
      order: [["createdAt", "DESC"]]
    })
    return records.map(record => {
      const plain = record.toJSON()
      plain.date = moment(plain.createdAt).format("YYYY-MM-DD")
      plain.time = moment(plain.createdAt).format("HH:mm")
      plain.userName = plain.user ? plain.user.name : "未知"
      plain.roomNumber = room.number
      delete plain.user
      return plain
    })
  },
  async getCleanTableData(options) {
    return await getUnifiedTableData("clean", options)
  },

  // 通用：学生作息行为画像（支持跨午夜归寝判定与均值计算）
  async getUserBehaviorProfile(userId, days = defaultProfileDays) {
    const safeDays = Math.max(1, Math.min(parseInt(days, 10) || defaultProfileDays, 180))

    const [latestGetupRecord, latestBackRecord] = await Promise.all([
      GetupRecord.findOne({
        where: { userId },
        order: [["createdAt", "DESC"]]
      }),
      BackRecord.findOne({
        where: { userId },
        order: [["createdAt", "DESC"]]
      })
    ])
    const latestTimes = [latestGetupRecord, latestBackRecord]
      .filter(Boolean)
      .map(record => moment(record.createdAt))
    let endMoment = moment()
    let windowMode = "current"

    if (latestTimes.length) {
      const latestMoment = moment.max(latestTimes)
      const recentStart = moment()
        .subtract(safeDays - 1, "days")
        .startOf("day")
      if (latestMoment.isBefore(recentStart)) {
        endMoment = latestMoment
        windowMode = "latestRecord"
      }
    }

    const startTime = moment(endMoment)
      .subtract(safeDays - 1, "days")
      .startOf("day")
      .toDate()
    const endTime = moment(endMoment).endOf("day").toDate()

    const [getupRecords, backRecords] = await Promise.all([
      GetupRecord.findAll({
        where: {
          userId,
          createdAt: { [Op.between]: [startTime, endTime] }
        },
        order: [["createdAt", "ASC"]]
      }),
      BackRecord.findAll({
        where: {
          userId,
          createdAt: { [Op.between]: [startTime, endTime] }
        },
        order: [["createdAt", "ASC"]]
      })
    ])

    const getup = buildBehaviorDimension(getupRecords, safeDays, "getup")
    const back = buildBehaviorDimension(backRecords, safeDays, "back")
    const type = buildProfileType(getup, back)
    const coverage = Number((((getup.coverage + back.coverage) / 2) || 0).toFixed(4))

    return {
      userId: Number(userId),
      days: safeDays,
      startDate: moment(startTime).format("YYYY-MM-DD"),
      endDate: moment(endTime).format("YYYY-MM-DD"),
      windowMode,
      coverage,
      getup,
      back,
      stable: getup.stable && back.stable,
      ...type
    }
  },

  async getUserProbability(type, userId) {
    const user = await User.findById(userId)
    if (!user) {
      return "0.0000"
    }
    const startTime = user.checkTime || user.createdAt || new Date()
    const Model = getRecordModelByType(type)
    const allRecords = await Model.findAll({
      where: {
        userId,
        createdAt: { [Op.gte]: startTime }
      },
      attributes: ["createdAt"],
      raw: true
    })

    let qualifiedCount = allRecords.length
    if (type === "getup") {
      qualifiedCount = allRecords.filter(r => isGetupEarly(r.createdAt)).length
    } else if (type === "back") {
      qualifiedCount = allRecords.filter(r => isBackEarly(r.createdAt)).length
    }
    const days = Math.abs(moment(startTime).diff(moment(), "days"))
    return Math.min(1, qualifiedCount / (days + 1)).toFixed(4)
  },

  /**
   * 专用数据大屏与作息预警聚合接口（毫秒级批量查询，彻底替代前端拉 600 行明细）
   */
  async getDashboardScreenData(buildingId, { trendDays = 7, profileDays = 30 } = {}) {
    const safeTrendDays = Math.max(3, Math.min(parseInt(trendDays, 10) || 7, 30))
    const safeProfileDays = Math.max(7, Math.min(parseInt(profileDays, 10) || 30, 90))

    const building = await Building.findOne({ where: { id: buildingId } })
    if (!building) {
      throw new Error("404-宿舍楼不存在")
    }

    const rooms = await Room.findAll({
      where: { buildingId },
      attributes: ["id", "number", "floorId"],
      raw: true
    })
    const roomIds = rooms.map(r => r.id)
    const roomNumberMap = new Map(rooms.map(r => [r.id, r.number]))

    const [floorCount, students] = await Promise.all([
      Floor.count({ where: { buildingId } }),
      roomIds.length
        ? User.findAll({
            where: { role: "student", roomId: { [Op.in]: roomIds } },
            attributes: ["id", "name", "account", "roomId"],
            raw: true
          })
        : Promise.resolve([])
    ])

    if (!roomIds.length) {
      return {
        building: {
          id: building.id,
          name: building.name,
          floorCount,
          roomCount: 0,
          studentCount: 0
        },
        counts: { getup: 0, back: 0, clean: 0 },
        rates: { getupEarlyRate: 0, backEarlyRate: 0, cleanRate: 0 },
        latestDate: moment().format("YYYY-MM-DD"),
        trend: [],
        profileDistribution: [],
        focusStudents: []
      }
    }

    const roomCondition = { roomId: { [Op.in]: roomIds } }
    const [
      getupCount,
      backCount,
      cleanCount,
      latestGetup,
      latestBack,
      latestClean
    ] = await Promise.all([
      GetupRecord.count({ where: roomCondition }),
      BackRecord.count({ where: roomCondition }),
      CleanRecord.count({ where: roomCondition }),
      GetupRecord.findOne({ where: roomCondition, order: [["createdAt", "DESC"]], attributes: ["createdAt"], raw: true }),
      BackRecord.findOne({ where: roomCondition, order: [["createdAt", "DESC"]], attributes: ["createdAt"], raw: true }),
      CleanRecord.findOne({ where: roomCondition, order: [["createdAt", "DESC"]], attributes: ["createdAt"], raw: true })
    ])

    const latestCandidates = [latestGetup, latestBack, latestClean]
      .filter(Boolean)
      .map(r => moment(r.createdAt))
    const latestMoment = latestCandidates.length ? moment.max(latestCandidates) : moment()

    const windowDays = Math.max(safeTrendDays, safeProfileDays)
    const windowStart = moment(latestMoment)
      .subtract(windowDays - 1, "days")
      .startOf("day")
      .toDate()
    const windowEnd = moment(latestMoment).endOf("day").toDate()

    const [windowGetup, windowBack, windowClean] = await Promise.all([
      GetupRecord.findAll({
        where: { ...roomCondition, createdAt: { [Op.between]: [windowStart, windowEnd] } },
        attributes: ["userId", "createdAt"],
        raw: true
      }),
      BackRecord.findAll({
        where: { ...roomCondition, createdAt: { [Op.between]: [windowStart, windowEnd] } },
        attributes: ["userId", "createdAt"],
        raw: true
      }),
      CleanRecord.findAll({
        where: { ...roomCondition, createdAt: { [Op.between]: [windowStart, windowEnd] } },
        attributes: ["userId", "createdAt"],
        raw: true
      })
    ])

    // 近 N 天趋势
    const trendDateKeys = []
    const trendMap = {}
    for (let i = safeTrendDays - 1; i >= 0; i--) {
      const m = moment(latestMoment).subtract(i, "days")
      const fullKey = m.format("YYYY-MM-DD")
      trendDateKeys.push(fullKey)
      trendMap[fullKey] = {
        fullDate: fullKey,
        date: m.format("MM-DD"),
        getup: 0,
        back: 0,
        clean: 0
      }
    }

    for (const r of windowGetup) {
      const k = moment(r.createdAt).format("YYYY-MM-DD")
      if (trendMap[k]) trendMap[k].getup += 1
    }
    for (const r of windowBack) {
      const k = moment(r.createdAt).format("YYYY-MM-DD")
      if (trendMap[k]) trendMap[k].back += 1
    }
    for (const r of windowClean) {
      const k = moment(r.createdAt).format("YYYY-MM-DD")
      if (trendMap[k]) trendMap[k].clean += 1
    }
    const trend = trendDateKeys.map(k => trendMap[k])

    // 达标率（基于统计窗口内记录）
    const getupEarlyCount = windowGetup.filter(r => isGetupEarly(r.createdAt)).length
    const backEarlyCount = windowBack.filter(r => isBackEarly(r.createdAt)).length
    const getupEarlyRate = toRate(getupEarlyCount, windowGetup.length)
    const backEarlyRate = toRate(backEarlyCount, windowBack.length)
    const cleanBase = getupCount + backCount
    const cleanRate = cleanBase ? Math.min(1, toRate(cleanCount, cleanBase)) : 0

    // 按学生聚合窗口记录并生成真实作息画像与风险预警榜单
    const profileStartMs = moment(latestMoment)
      .subtract(safeProfileDays - 1, "days")
      .startOf("day")
      .valueOf()

    const getupByUser = new Map()
    for (const r of windowGetup) {
      if (moment(r.createdAt).valueOf() < profileStartMs) continue
      if (!getupByUser.has(r.userId)) getupByUser.set(r.userId, [])
      getupByUser.get(r.userId).push(r)
    }
    const backByUser = new Map()
    for (const r of windowBack) {
      if (moment(r.createdAt).valueOf() < profileStartMs) continue
      if (!backByUser.has(r.userId)) backByUser.set(r.userId, [])
      backByUser.get(r.userId).push(r)
    }

    const distributionMap = {}
    const riskWeight = { danger: 3, warning: 2, info: 1, success: 0 }
    const focusStudents = []

    for (const student of students) {
      const sGetup = getupByUser.get(student.id) || []
      const sBack = backByUser.get(student.id) || []
      const getupDim = buildBehaviorDimension(sGetup, safeProfileDays, "getup")
      const backDim = buildBehaviorDimension(sBack, safeProfileDays, "back")
      const pType = buildProfileType(getupDim, backDim)
      const coverage = Number((((getupDim.coverage + backDim.coverage) / 2) || 0).toFixed(4))

      distributionMap[pType.profileType] = (distributionMap[pType.profileType] || 0) + 1

      if (pType.riskLevel === "danger" || pType.riskLevel === "warning") {
        const lateScore =
          (riskWeight[pType.riskLevel] || 0) * 100 +
          (getupDim.lateCount + backDim.lateCount) * 5 +
          Math.round((1 - coverage) * 10)
        focusStudents.push({
          userId: student.id,
          name: student.name || "未命名",
          account: student.account,
          roomId: student.roomId,
          roomNumber: roomNumberMap.get(student.roomId) || "--",
          profileType: pType.profileType,
          riskLevel: pType.riskLevel,
          reason: pType.profileType === "数据不足"
            ? "打卡记录偏少"
            : pType.profileType,
          riskText: pType.riskText,
          getupEarlyRate: getupDim.earlyRate,
          backEarlyRate: backDim.earlyRate,
          avgGetupTime: getupDim.avgTime,
          avgBackTime: backDim.avgTime,
          coverage,
          score: lateScore
        })
      }
    }

    focusStudents.sort((a, b) => b.score - a.score)

    const profileDistribution = Object.entries(distributionMap).map(([type, count]) => ({
      type,
      count
    }))

    return {
      building: {
        id: building.id,
        name: building.name,
        floorCount,
        roomCount: rooms.length,
        studentCount: students.length
      },
      counts: {
        getup: getupCount,
        back: backCount,
        clean: cleanCount
      },
      rates: {
        getupEarlyRate,
        backEarlyRate,
        cleanRate
      },
      latestDate: latestMoment.format("YYYY-MM-DD"),
      trend,
      profileDistribution,
      focusStudents: focusStudents.slice(0, 20),
      totalFocusCount: focusStudents.length
    }
  }
}
