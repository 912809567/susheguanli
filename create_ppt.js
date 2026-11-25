const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");

function renderIconSvg(IconComponent, color = "#000000", size = 256) {
  return ReactDOMServer.renderToStaticMarkup(
    React.createElement(IconComponent, { color, size: String(size) })
  );
}

async function iconToBase64Png(IconComponent, color, size = 256) {
  const svg = renderIconSvg(IconComponent, color, size);
  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + pngBuffer.toString("base64");
}

async function main() {
  const {
    FaBuilding,
    FaLayerGroup,
    FaUsers,
    FaShieldAlt,
    FaDatabase,
    FaChartBar,
    FaCheckCircle,
    FaClock,
    FaMagic,
    FaMobileAlt,
    FaDesktop,
    FaBolt,
    FaDocker,
    FaBroadcastTower,
    FaMoon,
    FaFileExcel
  } = require("react-icons/fa");

  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.author = "GDUT Dormitory Management System v2.0";
  pres.title = "广东工业大学学生宿舍管理系统 v2.0";

  // 广工主题现代配色
  const C = {
    primary: "981A44",
    primaryDark: "6A1130",
    navy: "233142",
    navyDark: "141D2B",
    gold: "C99736",
    goldLight: "F0CF85",
    green: "1F8A70",
    danger: "D43F3A",
    muted: "6B7280",
    text: "1F2937",
    bg: "F5F6FA",
    white: "FFFFFF",
    border: "E5E7EB"
  };

  const icons = {
    building: await iconToBase64Png(FaBuilding, "#" + C.primary),
    layer: await iconToBase64Png(FaLayerGroup, "#" + C.primary),
    users: await iconToBase64Png(FaUsers, "#" + C.navy),
    shield: await iconToBase64Png(FaShieldAlt, "#" + C.primary),
    db: await iconToBase64Png(FaDatabase, "#" + C.navy),
    chart: await iconToBase64Png(FaChartBar, "#" + C.primary),
    check: await iconToBase64Png(FaCheckCircle, "#" + C.green),
    clock: await iconToBase64Png(FaClock, "#" + C.gold),
    magic: await iconToBase64Png(FaMagic, "#" + C.primary),
    mobile: await iconToBase64Png(FaMobileAlt, "#" + C.green),
    desktop: await iconToBase64Png(FaDesktop, "#" + C.primary),
    bolt: await iconToBase64Png(FaBolt, "#" + C.gold),
    docker: await iconToBase64Png(FaDocker, "#" + C.navy),
    ws: await iconToBase64Png(FaBroadcastTower, "#" + C.green),
    moon: await iconToBase64Png(FaMoon, "#" + C.navy),
    excel: await iconToBase64Png(FaFileExcel, "#" + C.green)
  };

  function addHeader(slide, title, subtitle, pageNo) {
    slide.background = { color: C.bg };
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.08,
      fill: { color: C.primary }
    });
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0.55,
      y: 0.36,
      w: 0.08,
      h: 0.42,
      fill: { color: C.gold }
    });
    slide.addText(title, {
      x: 0.72,
      y: 0.3,
      w: 7.5,
      h: 0.45,
      fontSize: 24,
      fontFace: "Microsoft YaHei",
      color: C.text,
      bold: true,
      margin: 0
    });
    slide.addText(subtitle, {
      x: 0.72,
      y: 0.74,
      w: 8.2,
      h: 0.28,
      fontSize: 11,
      fontFace: "Microsoft YaHei",
      color: C.muted,
      margin: 0
    });
    slide.addText(`GDUT Dormitory v2.0  |  ${pageNo}`, {
      x: 7.4,
      y: 5.26,
      w: 2.1,
      h: 0.24,
      fontSize: 9,
      fontFace: "Calibri",
      color: C.muted,
      align: "right"
    });
  }

  function addCard(slide, { x, y, w, h, title, desc, icon, accentColor = C.primary }) {
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x,
      y,
      w,
      h,
      rectRadius: 0.08,
      fill: { color: C.white },
      line: { color: C.border, pt: 1 }
    });
    slide.addShape(pres.shapes.RECTANGLE, {
      x: x + 0.01,
      y,
      w: w - 0.02,
      h: 0.05,
      fill: { color: accentColor }
    });
    if (icon) {
      slide.addImage({ data: icon, x: x + 0.2, y: y + 0.22, w: 0.36, h: 0.36 });
    }
    slide.addText(title, {
      x: icon ? x + 0.66 : x + 0.2,
      y: y + 0.2,
      w: w - (icon ? 0.8 : 0.4),
      h: 0.36,
      fontSize: 14,
      fontFace: "Microsoft YaHei",
      color: C.text,
      bold: true,
      margin: 0
    });
    slide.addText(desc, {
      x: x + 0.2,
      y: y + 0.66,
      w: w - 0.4,
      h: h - 0.8,
      fontSize: 11,
      fontFace: "Microsoft YaHei",
      color: C.muted,
      valign: "top",
      margin: 0
    });
  }

  // SLIDE 1: 封面
  {
    const slide = pres.addSlide();
    slide.background = { color: C.navyDark };
    slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.1, fill: { color: C.gold } });
    slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0.1, w: 0.35, h: 5.525, fill: { color: C.primary } });
    slide.addText("GRADUATION PROJECT  ·  VERSION 2.0", {
      x: 0.9,
      y: 1.15,
      w: 8,
      h: 0.35,
      fontSize: 12,
      fontFace: "Calibri",
      color: C.goldLight,
      bold: true
    });
    slide.addText("广东工业大学学生宿舍管理系统", {
      x: 0.9,
      y: 1.6,
      w: 8.6,
      h: 0.9,
      fontSize: 36,
      fontFace: "Microsoft YaHei",
      color: C.white,
      bold: true
    });
    slide.addText("现代全栈架构 × 作息行为画像 × 智能分宿匹配 × 实时房态大屏", {
      x: 0.9,
      y: 2.55,
      w: 8.4,
      h: 0.5,
      fontSize: 16,
      fontFace: "Microsoft YaHei",
      color: "E5E7EB"
    });

    const badges = ["Vue 3 + TypeScript", "ECharts 5 + WebSocket", "Koa + Sequelize", "Redis + Docker"];
    badges.forEach((txt, i) => {
      slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: 0.9 + i * 2.15,
        y: 3.45,
        w: 1.98,
        h: 0.42,
        rectRadius: 0.08,
        fill: { color: i === 0 ? C.primary : C.navy },
        line: { color: C.gold, pt: 0.8 }
      });
      slide.addText(txt, {
        x: 0.9 + i * 2.15,
        y: 3.47,
        w: 1.98,
        h: 0.38,
        fontSize: 11,
        fontFace: "Calibri",
        color: C.white,
        align: "center",
        valign: "middle",
        bold: true
      });
    });

    slide.addShape(pres.shapes.RECTANGLE, { x: 0.35, y: 5.15, w: 9.65, h: 0.475, fill: { color: C.primaryDark } });
    slide.addText("智慧宿管一体化解决方案  ·  PC 驾驶舱 & Mobile-First 学生端 H5", {
      x: 0.9,
      y: 5.23,
      w: 8.2,
      h: 0.3,
      fontSize: 11,
      fontFace: "Microsoft YaHei",
      color: C.goldLight
    });
  }

  // SLIDE 2: 业务背景与系统演进
  {
    const slide = pres.addSlide();
    addHeader(slide, "项目背景与 v2.0 演进目标", "从传统 CRUD 信息台账升级为“实时感知 + 智能决策”的智慧宿管平台", "02 / 10");
    addCard(slide, {
      x: 0.55, y: 1.2, w: 4.35, h: 1.85,
      icon: icons.clock, accentColor: C.primary,
      title: "痛点一：传统记录缺乏行为洞察",
      desc: "人工查寝与孤立打卡难以识别作息异常与跨午夜晚归风险，宿管缺少直观的预警抓手。"
    });
    addCard(slide, {
      x: 5.1, y: 1.2, w: 4.35, h: 1.85,
      icon: icons.magic, accentColor: C.gold,
      title: "痛点二：分宿随机易引发室友冲突",
      desc: "早八自律党与熬夜党随机分配，缺乏数据驱动的作息契合度评估与智能调宿工具。"
    });
    addCard(slide, {
      x: 0.55, y: 3.25, w: 4.35, h: 1.85,
      icon: icons.bolt, accentColor: C.green,
      title: "痛点三：N+1 查询与老旧技术栈",
      desc: "原版基于 Vue 2 / Webpack 4 且存在大量循环查库，升级为 Vue 3 + Vite + 双模缓存后响应降至 10ms 级。"
    });
    addCard(slide, {
      x: 5.1, y: 3.25, w: 4.35, h: 1.85,
      icon: icons.shield, accentColor: C.navy,
      title: "痛点四：权限校验薄弱与单端交互",
      desc: "补齐 RBAC 与楼栋级隔离、防止越权提权，并拆分 PC 管理端与 Mobile-First 学生端 H5。"
    });
  }

  // SLIDE 3: 现代全栈技术架构
  {
    const slide = pres.addSlide();
    addHeader(slide, "现代全栈技术架构", "前后端完全解耦、TypeScript 类型安全、双模缓存与容器化一键部署", "03 / 10");
    addCard(slide, {
      x: 0.55, y: 1.2, w: 2.85, h: 3.85,
      icon: icons.desktop, accentColor: C.primary,
      title: "前端工程 (client/)",
      desc: "• Vue 3.5 + TypeScript 5.7\n• Vite 6（7 秒极速构建）\n• Pinia 3 + Vue Router 4\n• Element Plus 主题定制\n• 原生 ECharts 5 + ResizeObserver\n• xlsx 表格一键导出\n• PC 驾驶舱 / H5 移动端双布局"
    });
    addCard(slide, {
      x: 3.58, y: 1.2, w: 2.85, h: 3.85,
      icon: icons.db, accentColor: C.navy,
      title: "后端服务 (server/)",
      desc: "• Node.js + Koa + koa-router\n• Sequelize ORM + MySQL 8\n• JWT + bcryptjs + RBAC 中间件\n• 原生 WebSocket (/ws) 实时推流\n• Redis / 内存双模 TTL 缓存\n• koa-compress Gzip 响应压缩\n• OpenAPI 3.0 交互文档 (/api/docs)"
    });
    addCard(slide, {
      x: 6.61, y: 1.2, w: 2.84, h: 3.85,
      icon: icons.docker, accentColor: C.green,
      title: "工程化与部署",
      desc: "• Docker 多阶段构建镜像\n• Docker Compose 自动编排\n  (MySQL 8 + Redis 7 + App)\n• .env 敏感配置隔离\n• seed_demo.js 幂等种子数据\n• verify_all.js 自动化回归测试\n• /api/health 服务健康探针"
    });
  }

  // SLIDE 4: PC 管理端 & Mobile-First 学生端双端体验
  {
    const slide = pres.addSlide();
    addHeader(slide, "双端差异化交互体验", "按角色定制专属视图，兼顾管理端信息密度与学生端移动端高频使用", "04 / 10");
    addCard(slide, {
      x: 0.55, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.desktop, accentColor: C.primary,
      title: "PC 管理驾驶舱（宿管 / 超管）",
      desc: "• 广工红固定侧边栏 + 统一 1360px 栅格\n• 管理概览：4 列统计卡 + 单行校园黄历 + 数据大屏\n• 房态热力图：三视图图层切换 + 室友画像抽屉\n• 智能分宿匹配：4 维偏好滑块 + 双层对比雷达图\n• 记录查看：级联/时间筛选 + 一键导出 Excel\n• 楼栋、保洁员、管理员分配与宿舍评价全闭环"
    });
    addCard(slide, {
      x: 5.1, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.mobile, accentColor: C.green,
      title: "Mobile-First 学生端 H5（学生）",
      desc: "• 底部 4 Tab 固定导航：宿舍 / 打卡 / 画像 / 我的\n• 新生入住引导：级联选空床位，后端校验满员防超员\n• 三合一打卡中心：起床 / 归宿（支持跨午夜）/ 打扫\n• 实时数字时钟 + 防连点 + 宿舍趋势折线对比图\n• 个人作息画像页：支持 7/30/90 天切换与个性化建议\n• 个人资料与密码自助管理"
    });
  }

  // SLIDE 5: 跨午夜作息行为画像算法
  {
    const slide = pres.addSlide();
    addHeader(slide, "学生作息行为画像与跨午夜算法", "引入时间偏移与多维统计指标，替代简单概率划分", "05 / 10");
    addCard(slide, {
      x: 0.55, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.moon, accentColor: C.navy,
      title: "核心算法修正：跨午夜归寝建模",
      desc: "• 传统误区：直接用 HH < 22 判定早归，导致凌晨 00:30 归寝被误判为早归，且 23:30 与 00:30 均值拉偏至 12:00。\n\n• 改进方案：将 00:00–04:59 归寝定义为次日凌晨晚归并做 +1440 分钟偏移。\n\n• 实测验证：23:30 与 00:30 归寝准确判定早归率 0%、平均归寝「次日 00:00」、波动标准差 ±30 分钟。"
    });
    addCard(slide, {
      x: 5.1, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.chart, accentColor: C.primary,
      title: "8 类综合作息画像与可信度评估",
      desc: "• 计算维度：早起指数、早归指数、记录覆盖率、平均起居时间、波动标准差（稳定性阈值 90 分钟）。\n\n• 画像分类：自律稳定型、早起早归型、学习忙碌型、休息规律型、作息风险型、普通稳定型、普通波动型、数据不足。\n\n• 动态窗口：支持近 7 / 30 / 90 天切换，低覆盖率自动降级可信度提醒。"
    });
  }

  // SLIDE 6: 智能分宿与室友作息匹配引擎
  {
    const slide = pres.addSlide();
    addHeader(slide, "智能分宿与室友作息匹配引擎", "基于 4 维特征向量的加权余弦相似度匹配，用数据化解宿舍作息矛盾", "06 / 10");
    addCard(slide, {
      x: 0.55, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.magic, accentColor: C.primary,
      title: "特征向量与匹配算法",
      desc: "• 4 维归一化特征（0~100）：\n  [早起倾向, 早归倾向, 作息规律度, 卫生积极度]\n\n• 综合契合度模型：\n  Score = 0.52 × 加权余弦相似度 + 0.48 × (1 - 归一化欧氏距离)\n  （对早归与早起维度赋予更高权重）\n\n• 事务化落库：一键调宿采用数据库事务校验床位上限并自动刷新楼栋与大屏缓存。"
    });
    addCard(slide, {
      x: 5.1, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.users, accentColor: C.gold,
      title: "双模式推荐与雷达图可视化",
      desc: "• 新生偏好模式：滑动 4 维偏好或一键选择预设（早八自律学霸 / 早起忙碌科研 / 规律早睡 / 熬夜自由派）。\n\n• 学生调宿模式：自动提取目标学生近 30 天真实画像向量，排除原宿舍后筛选 Top 6 空床位宿舍。\n\n• 交互亮点：ECharts 5 双层对比雷达图 + 宿舍风格标签 + 匹配亮点与潜在摩擦提醒。"
    });
  }

  // SLIDE 7: 楼栋房态热力图 + WebSocket 实时门禁大屏
  {
    const slide = pres.addSlide();
    addHeader(slide, "楼栋房态热力图与 WebSocket 实时门禁", "空间房态可视化 + 实时事件流推送，让管理驾驶舱真正“活”起来", "07 / 10");
    addCard(slide, {
      x: 0.55, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.layer, accentColor: C.primary,
      title: "楼栋房态三视图热力图",
      desc: "• 单次聚合接口 (/api/floor/getHeatmap) 一次返回全楼入住率、30 天作息风险分、今日卫生与评分。\n\n• 三图层一键切换：\n  1. 作息风险热力（标红高风险与预警宿舍）\n  2. 入住饱和度（直观定位空床位）\n  3. 今日卫生状态（今日已扫 / 近 7 天记录）\n\n• 点击任意房间右侧滑出室友画像抽屉，支持直达学生详情。"
    });
    addCard(slide, {
      x: 5.1, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.ws, accentColor: C.green,
      title: "WebSocket 智慧门禁实时推送",
      desc: "• 服务端基于 ws 挂载 /ws 端点，支持心跳保活与最近事件缓存。\n\n• 大屏内置「模拟门禁刷卡」与「自动人流回放」，模拟校园闸机离寝/归宿/卫生事件。\n\n• 实时联动：刷卡后大屏顶部闸机流水条即时播报，KPI 计数、趋势折线与最新动态表无刷新自动更新。"
    });
  }

  // SLIDE 8: 性能优化与数据大屏重构
  {
    const slide = pres.addSlide();
    addHeader(slide, "系统性能深度优化（N+1 → 10ms 级）", "消除循环查库瓶颈，引入聚合查询、联合索引与双模缓存", "08 / 10");

    const rows = [
      [
        { text: "优化项", options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: "优化前瓶颈", options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: "优化后方案与实测", options: { bold: true, color: C.white, fill: { color: C.navy } } }
      ],
      ["数据大屏统计", "前端拉 3×200 条明细，每行触发 11 次 SQL（数千次查询）", "专用聚合接口 + 双模缓存，首次 ~13ms，缓存命中 <3ms"],
      ["按天记录与折线图", "for 循环按天逐条 findOne（4 人宿舍超 400 次 SQL）", "单次区间 findAll 内存映射，折线图接口实测 3ms"],
      ["楼栋/楼层/房间统计", "遍历每栋楼每个房间逐一 count/getUsers", "SQL GROUP BY 批量聚合，实测 2–17ms"],
      ["前端体积与构建", "Vue 2 + Webpack 4，登录背景图 4.15 MiB", "Vue 3 + Vite 6（7s 构建），背景图压缩至 404 KB + Gzip"]
    ];

    slide.addTable(rows, {
      x: 0.55,
      y: 1.22,
      w: 8.9,
      colW: [2.0, 3.3, 3.6],
      border: { pt: 0.6, color: C.border },
      fontSize: 11,
      fontFace: "Microsoft YaHei",
      color: C.text,
      rowH: 0.72,
      valign: "middle",
      fill: { color: C.white }
    });
  }

  // SLIDE 9: 安全加固、OpenAPI 与自动化验收
  {
    const slide = pres.addSlide();
    addHeader(slide, "安全加固、OpenAPI 文档与质量保障", "从权限漏洞修复到自动化回归验证，达到工程级交付标准", "09 / 10");
    addCard(slide, {
      x: 0.55, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.shield, accentColor: C.primary,
      title: "纵深安全防御体系",
      desc: "• 修复提权漏洞：/updateInfo 白名单字段更新，彻底阻断学生篡改 role 提权。\n• 全局密码脱敏：User 模型 defaultScope 排除 password，杜绝哈希泄露。\n• 统一 RBAC + 楼栋隔离：学生越权访问大屏、匹配、热力图或他人画像均拦截返回 403。\n• 敏感配置外置：数据库连接与 JWT 密钥由 .env 加载，不入仓库。"
    });
    addCard(slide, {
      x: 5.1, y: 1.2, w: 4.35, h: 3.85,
      icon: icons.check, accentColor: C.green,
      title: "可观测性与全量自动化验证",
      desc: "• OpenAPI 3.0 文档（/api/docs）：可视化在线调试全部接口并支持 Bearer JWT 鉴权。\n• 健康检查探针（/api/health）：实时输出运行时长与 Redis/内存缓存状态。\n• 一键验收脚本（npm run verify）：自动跑完登录脱敏、防提权、4 项 RBAC 拦截、缓存、热力图、匹配引擎与 WebSocket 推送全套断言。"
    });
  }

  // SLIDE 10: 总结与展望
  {
    const slide = pres.addSlide();
    slide.background = { color: C.navyDark };
    slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.1, fill: { color: C.gold } });
    slide.addText("总结与未来展望", {
      x: 0.8,
      y: 0.65,
      w: 8.4,
      h: 0.6,
      fontSize: 28,
      fontFace: "Microsoft YaHei",
      color: C.white,
      bold: true
    });

    const items = [
      { t: "架构全面现代化", d: "完成 Vue 3 + TS + Vite 6 + Pinia + Element Plus 双端重构与 Docker 一键部署。" },
      { t: "数据驱动决策闭环", d: "打通 跨午夜作息画像 → 房态热力监控 → 风险预警导出 → 余弦相似度智能分宿。" },
      { t: "后续演进方向", d: "接入大模型 AI 宿管助手（Tool Calling 自动生成周报）与宿舍报修/晚归报备工单闭环。" }
    ];
    items.forEach((it, idx) => {
      const y = 1.55 + idx * 1.05;
      slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: 0.8,
        y,
        w: 8.4,
        h: 0.86,
        rectRadius: 0.08,
        fill: { color: C.navy },
        line: { color: C.gold, pt: 0.7 }
      });
      slide.addText(it.t, {
        x: 1.05,
        y: y + 0.1,
        w: 7.9,
        h: 0.3,
        fontSize: 15,
        fontFace: "Microsoft YaHei",
        color: C.goldLight,
        bold: true
      });
      slide.addText(it.d, {
        x: 1.05,
        y: y + 0.44,
        w: 7.9,
        h: 0.32,
        fontSize: 12,
        fontFace: "Microsoft YaHei",
        color: "E5E7EB"
      });
    });

    slide.addText("感谢聆听  ·  敬请各位老师批评指正", {
      x: 0.8,
      y: 4.92,
      w: 8.4,
      h: 0.4,
      fontSize: 16,
      fontFace: "Microsoft YaHei",
      color: C.white,
      align: "center",
      bold: true
    });
  }

  await pres.writeFile({ fileName: "宿舍管理系统.pptx" });
  console.log("PPT generated successfully: 宿舍管理系统.pptx (10 slides)");
}

main().catch(err => {
  console.error("PPT_GEN_ERROR:", err);
  process.exit(1);
});
