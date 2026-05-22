const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");

// Icon rendering utilities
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
  // Load icons
  const { FaBuilding, FaLayerGroup, FaDoorOpen, FaUsers, FaClipboardList, FaStar, FaShieldAlt, FaDatabase, FaChartBar, FaBroom, FaCheckCircle, FaCog, FaUserCog, FaClock, FaMoon, FaSun } = require("react-icons/fa");

  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.author = "Dormitory Management System";
  pres.title = "宿舍管理系统";

  // Color palette
  const C = {
    primaryDark: "0F4C5C",
    primary: "1A7A7B",
    primaryLight: "2E9C9D",
    accent: "E08D3D",
    accentLight: "F0B87B",
    dark: "1E293B",
    darkGray: "334155",
    muted: "64748B",
    lightBg: "F0F4F8",
    lighterBg: "F8FAFC",
    white: "FFFFFF",
    green: "059669",
    red: "DC2626",
    cardBorder: "E2E8F0",
  };

  // Factory functions to avoid object reuse issues
  const makeShadow = () => ({ type: "outer", color: "000000", blur: 6, offset: 2, angle: 135, opacity: 0.1 });
  const makeCardShadow = () => ({ type: "outer", color: "000000", blur: 4, offset: 1, angle: 135, opacity: 0.08 });

  // Pre-render icons
  const iconBuilding = await iconToBase64Png(FaBuilding, "#" + C.primary, 256);
  const iconFloor = await iconToBase64Png(FaLayerGroup, "#" + C.primary, 256);
  const iconRoom = await iconToBase64Png(FaDoorOpen, "#" + C.primary, 256);
  const iconUsers = await iconToBase64Png(FaUsers, "#" + C.primary, 256);
  const iconRecords = await iconToBase64Png(FaClipboardList, "#" + C.primary, 256);
  const iconStar = await iconToBase64Png(FaStar, "#" + C.accent, 256);
  const iconShield = await iconToBase64Png(FaShieldAlt, "#" + C.primary, 256);
  const iconDatabase = await iconToBase64Png(FaDatabase, "#" + C.primary, 256);
  const iconChart = await iconToBase64Png(FaChartBar, "#" + C.primary, 256);
  const iconBroom = await iconToBase64Png(FaBroom, "#" + C.primary, 256);
  const iconCheck = await iconToBase64Png(FaCheckCircle, "#" + C.green, 256);
  const iconCog = await iconToBase64Png(FaCog, "#" + C.primary, 256);
  const iconUserCog = await iconToBase64Png(FaUserCog, "#" + C.primary, 256);
  const iconClock = await iconToBase64Png(FaClock, "#" + C.primary, 256);
  const iconMoon = await iconToBase64Png(FaMoon, "#" + C.muted, 256);
  const iconSun = await iconToBase64Png(FaSun, "#" + C.accent, 256);
  const iconWhiteCheck = await iconToBase64Png(FaCheckCircle, "#FFFFFF", 256);

  // ============================================================
  // SLIDE 1: TITLE SLIDE
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.primaryDark };

    // Decorative top bar
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06,
      fill: { color: C.accent },
    });

    // Left accent line
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0.8, y: 1.8, w: 0.06, h: 1.8,
      fill: { color: C.accent },
    });

    // Title
    slide.addText("宿舍管理系统", {
      x: 1.2, y: 1.8, w: 8, h: 1.0,
      fontSize: 44, fontFace: "Microsoft YaHei",
      color: C.white, bold: true, margin: 0,
    });

    // Subtitle
    slide.addText("Dormitory Management System", {
      x: 1.2, y: 2.7, w: 8, h: 0.5,
      fontSize: 20, fontFace: "Calibri",
      color: C.accentLight, margin: 0,
    });

    // Description
    slide.addText("高效管理宿舍楼宇、学生信息与日常记录的一站式平台", {
      x: 1.2, y: 3.4, w: 7, h: 0.5,
      fontSize: 14, fontFace: "Microsoft YaHei",
      color: C.muted, margin: 0,
    });

    // Bottom bar
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 5.225, w: 10, h: 0.4,
      fill: { color: C.primary },
    });
  }

  // ============================================================
  // SLIDE 2: PROJECT OVERVIEW
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    // Top accent bar
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06,
      fill: { color: C.primary },
    });

    // Section header
    slide.addText("项目概述", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 32, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });
    slide.addText("PROJECT OVERVIEW", {
      x: 0.6, y: 0.82, w: 5, h: 0.35,
      fontSize: 11, fontFace: "Calibri",
      color: C.muted, charSpacing: 4, margin: 0,
    });

    // Stats row - 4 cards
    const stats = [
      { num: "4", label: "核心功能模块", icon: iconCog },
      { num: "7", label: "RESTful API 接口", icon: iconDatabase },
      { num: "10+", label: "数据库表", icon: iconDatabase },
      { num: "3", label: "用户角色", icon: iconUsers },
    ];

    stats.forEach((stat, i) => {
      const x = 0.5 + i * 2.3;
      const y = 1.4;

      // Card background
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 2.0, h: 1.6,
        fill: { color: C.lightBg },
        shadow: makeCardShadow(),
      });

      // Left accent
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 0.055, h: 1.6,
        fill: { color: C.primary },
      });

      // Icon
      slide.addImage({
        data: stat.icon,
        x: x + 0.15, y: y + 0.2, w: 0.4, h: 0.4,
      });

      // Number
      slide.addText(stat.num, {
        x: x + 0.6, y: y + 0.15, w: 1.2, h: 0.55,
        fontSize: 30, fontFace: "Calibri",
        color: C.primary, bold: true, margin: 0,
      });

      // Label
      slide.addText(stat.label, {
        x: x + 0.6, y: y + 0.68, w: 1.2, h: 0.3,
        fontSize: 11, fontFace: "Microsoft YaHei",
        color: C.muted, margin: 0,
      });
    });

    // Bottom description area
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0.5, y: 3.35, w: 9.0, h: 1.8,
      fill: { color: C.lighterBg },
    });

    slide.addText("系统简介", {
      x: 0.8, y: 3.5, w: 3, h: 0.4,
      fontSize: 18, fontFace: "Microsoft YaHei",
      color: C.primary, bold: true, margin: 0,
    });

    slide.addText([
      { text: "本系统是一套完整的宿舍管理解决方案，覆盖楼宇管理、房间分配、学生信息、保洁记录、", options: { breakLine: true } },
      { text: "起床记录、归宿记录及宿舍评价等全方位功能。采用前后端分离架构，支持多角色权限控制，", options: { breakLine: true } },
      { text: "为高校宿舍管理提供高效、便捷的数字化工具。", options: {} },
    ], {
      x: 0.8, y: 4.0, w: 8.4, h: 1.0,
      fontSize: 13, fontFace: "Microsoft YaHei",
      color: C.darkGray, lineSpacingMultiple: 1.6, margin: 0,
    });
  }

  // ============================================================
  // SLIDE 3: TECH ARCHITECTURE
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("技术架构", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 32, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });
    slide.addText("TECHNICAL ARCHITECTURE", {
      x: 0.6, y: 0.82, w: 5, h: 0.35,
      fontSize: 11, fontFace: "Calibri",
      color: C.muted, charSpacing: 4, margin: 0,
    });

    // Three-column architecture
    const layers = [
      {
        title: "前端层",
        subtitle: "Frontend",
        color: C.primary,
        items: ["Vue 2.6", "Element UI", "ECharts", "Vuex", "Vue Router", "Axios"],
        icon: iconChart,
      },
      {
        title: "后端层",
        subtitle: "Backend",
        color: C.primaryLight,
        items: ["Node.js", "Koa2", "JWT 认证", "Sequelize ORM", "RESTful API", "中间件"],
        icon: iconCog,
      },
      {
        title: "数据层",
        subtitle: "Database",
        color: C.green,
        items: ["MySQL 8.0", "软删除支持", "外键约束", "索引优化", "Sequelize", "迁移脚本"],
        icon: iconDatabase,
      },
    ];

    layers.forEach((layer, i) => {
      const x = 0.4 + i * 3.15;
      const y = 1.4;

      // Card
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 2.95, h: 3.8,
        fill: { color: C.lightBg },
        shadow: makeCardShadow(),
      });

      // Top colored bar
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 2.95, h: 0.06,
        fill: { color: layer.color },
      });

      // Icon in circle
      slide.addShape(pres.shapes.OVAL, {
        x: x + 1.1, y: y + 0.25, w: 0.7, h: 0.7,
        fill: { color: layer.color },
      });
      slide.addImage({
        data: layer.icon,
        x: x + 1.21, y: y + 0.36, w: 0.48, h: 0.48,
      });

      // Title
      slide.addText(layer.title, {
        x: x + 0.15, y: y + 1.1, w: 2.65, h: 0.4,
        fontSize: 17, fontFace: "Microsoft YaHei",
        color: C.dark, bold: true, align: "center", margin: 0,
      });
      slide.addText(layer.subtitle, {
        x: x + 0.15, y: y + 1.45, w: 2.65, h: 0.3,
        fontSize: 10, fontFace: "Calibri",
        color: C.muted, align: "center", charSpacing: 3, margin: 0,
      });

      // Items
      const itemTexts = layer.items.map((item, idx) => ({
        text: item,
        options: { bullet: true, breakLine: idx < layer.items.length - 1 },
      }));

      slide.addText(itemTexts, {
        x: x + 0.3, y: y + 1.9, w: 2.4, h: 1.7,
        fontSize: 12, fontFace: "Microsoft YaHei",
        color: C.darkGray, paraSpaceAfter: 6, margin: 0,
      });
    });
  }

  // ============================================================
  // SLIDE 4: DATABASE DESIGN
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("数据库设计", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 32, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });
    slide.addText("DATABASE DESIGN", {
      x: 0.6, y: 0.82, w: 5, h: 0.35,
      fontSize: 11, fontFace: "Calibri",
      color: C.muted, charSpacing: 4, margin: 0,
    });

    // Database tables in card layout
    const tables = [
      { name: "buildings", cn: "楼宇表", desc: "存储宿舍楼宇信息" },
      { name: "floors", cn: "楼层表", desc: "楼层信息，关联楼宇与保洁员" },
      { name: "rooms", cn: "房间表", desc: "宿舍房间，关联楼层" },
      { name: "users", cn: "用户表", desc: "系统用户基础信息" },
      { name: "roles", cn: "角色表", desc: "用户角色与权限定义" },
      { name: "admins", cn: "管理员表", desc: "楼宇管理员关联" },
      { name: "cleaners", cn: "保洁员表", desc: "保洁人员信息，关联楼宇" },
      { name: "evaluates", cn: "评价表", desc: "宿舍卫生评分与备注" },
      { name: "cleanrecords", cn: "保洁记录表", desc: "房间保洁历史记录" },
      { name: "getuprecords", cn: "起床记录表", desc: "学生起床打卡记录" },
      { name: "backrecords", cn: "归宿记录表", desc: "学生归宿签到记录" },
    ];

    // Grid layout: 2 rows x variable columns
    const cardW = 1.68;
    const cardH = 1.25;
    const startX = 0.4;
    const startY = 1.35;
    const gapX = 0.12;
    const gapY = 0.12;
    const cols = 5;

    tables.forEach((t, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY + 0.25);

      // Card
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: cardW, h: cardH,
        fill: { color: C.lighterBg },
        shadow: makeCardShadow(),
      });

      // Top accent line
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: cardW, h: 0.05,
        fill: { color: i < 5 ? C.primary : C.primaryLight },
      });

      // Table name (English)
      slide.addText(t.name, {
        x: x + 0.1, y: y + 0.15, w: cardW - 0.2, h: 0.3,
        fontSize: 9, fontFace: "Consolas",
        color: C.primary, margin: 0,
      });

      // Chinese name
      slide.addText(t.cn, {
        x: x + 0.1, y: y + 0.45, w: cardW - 0.2, h: 0.3,
        fontSize: 13, fontFace: "Microsoft YaHei",
        color: C.dark, bold: true, margin: 0,
      });

      // Description
      slide.addText(t.desc, {
        x: x + 0.1, y: y + 0.78, w: cardW - 0.2, h: 0.3,
        fontSize: 9, fontFace: "Microsoft YaHei",
        color: C.muted, margin: 0,
      });
    });
  }

  // ============================================================
  // SLIDE 5: BUILDING & FLOOR MANAGEMENT
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("楼宇与楼层管理", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 28, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // Left column - Building Management
    const leftX = 0.5;
    const leftY = 1.2;

    slide.addShape(pres.shapes.RECTANGLE, {
      x: leftX, y: leftY, w: 4.3, h: 3.9,
      fill: { color: C.lightBg },
      shadow: makeCardShadow(),
    });

    slide.addShape(pres.shapes.RECTANGLE, {
      x: leftX, y: leftY, w: 4.3, h: 0.06,
      fill: { color: C.primary },
    });

    slide.addImage({
      data: iconBuilding,
      x: leftX + 0.3, y: leftY + 0.25, w: 0.45, h: 0.45,
    });

    slide.addText("楼宇管理", {
      x: leftX + 0.9, y: leftY + 0.25, w: 3, h: 0.45,
      fontSize: 20, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    slide.addText([
      { text: "宿舍楼宇的增删改查操作", options: { bullet: true, breakLine: true } },
      { text: "支持楼宇名称管理与软删除", options: { bullet: true, breakLine: true } },
      { text: "楼层归属楼宇，支持多楼层配置", options: { bullet: true, breakLine: true } },
      { text: "每层可分配专属保洁员", options: { bullet: true } },
    ], {
      x: leftX + 0.4, y: leftY + 0.95, w: 3.6, h: 1.6,
      fontSize: 13, fontFace: "Microsoft YaHei",
      color: C.darkGray, paraSpaceAfter: 8, margin: 0,
    });

    // Cleaner management section
    slide.addImage({
      data: iconBroom,
      x: leftX + 0.3, y: leftY + 2.65, w: 0.4, h: 0.4,
    });

    slide.addText("保洁员管理", {
      x: leftX + 0.85, y: leftY + 2.65, w: 3, h: 0.4,
      fontSize: 18, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    slide.addText([
      { text: "保洁人员信息（姓名、电话）", options: { bullet: true, breakLine: true } },
      { text: "按楼宇分配保洁责任范围", options: { bullet: true, breakLine: true } },
      { text: "与楼层一对一绑定", options: { bullet: true } },
    ], {
      x: leftX + 0.4, y: leftY + 3.2, w: 3.6, h: 0.8,
      fontSize: 12, fontFace: "Microsoft YaHei",
      color: C.darkGray, paraSpaceAfter: 6, margin: 0,
    });

    // Right column - Floor hierarchy illustration
    const rightX = 5.2;
    const rightY = 1.2;

    slide.addShape(pres.shapes.RECTANGLE, {
      x: rightX, y: rightY, w: 4.3, h: 3.9,
      fill: { color: C.lighterBg },
      shadow: makeCardShadow(),
    });

    slide.addShape(pres.shapes.RECTANGLE, {
      x: rightX, y: rightY, w: 4.3, h: 0.06,
      fill: { color: C.primaryLight },
    });

    slide.addText("层级结构示意", {
      x: rightX + 0.3, y: rightY + 0.25, w: 3.5, h: 0.45,
      fontSize: 18, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // Building box
    slide.addShape(pres.shapes.RECTANGLE, {
      x: rightX + 0.5, y: rightY + 0.95, w: 3.3, h: 0.55,
      fill: { color: C.primary },
    });
    slide.addText("楼宇 (Buildings) — 如: 西三、西四、西五", {
      x: rightX + 0.5, y: rightY + 0.95, w: 3.3, h: 0.55,
      fontSize: 12, fontFace: "Microsoft YaHei",
      color: C.white, align: "center", valign: "middle", margin: 0,
    });

    // Arrow down
    slide.addText("▼", {
      x: rightX + 1.8, y: rightY + 1.5, w: 0.7, h: 0.3,
      fontSize: 14, fontFace: "Arial",
      color: C.muted, align: "center", margin: 0,
    });

    // Floor boxes in a row
    const floorColors = [C.primaryLight, C.green, C.accent, C.primaryLight, C.green];
    for (let f = 0; f < 5; f++) {
      slide.addShape(pres.shapes.RECTANGLE, {
        x: rightX + 0.3 + f * 0.78, y: rightY + 1.85, w: 0.68, h: 0.5,
        fill: { color: floorColors[f], transparency: 30 },
      });
      slide.addText(`${f + 1}F`, {
        x: rightX + 0.3 + f * 0.78, y: rightY + 1.85, w: 0.68, h: 0.5,
        fontSize: 13, fontFace: "Calibri",
        color: C.dark, align: "center", valign: "middle", bold: true, margin: 0,
      });
    }

    // Arrow down
    slide.addText("▼", {
      x: rightX + 1.8, y: rightY + 2.35, w: 0.7, h: 0.3,
      fontSize: 14, fontFace: "Arial",
      color: C.muted, align: "center", margin: 0,
    });

    // Room boxes
    slide.addText("房间 (Rooms) — 每层多个房间，如 101、102...", {
      x: rightX + 0.5, y: rightY + 2.7, w: 3.3, h: 0.45,
      fontSize: 12, fontFace: "Microsoft YaHei",
      color: C.dark, align: "center", valign: "middle", margin: 0,
    });
    slide.addShape(pres.shapes.RECTANGLE, {
      x: rightX + 0.5, y: rightY + 2.7, w: 3.3, h: 0.45,
      fill: { color: C.lightBg },
    });

    slide.addText("每层关联专属保洁员 → 负责该层所有房间", {
      x: rightX + 0.3, y: rightY + 3.35, w: 3.7, h: 0.4,
      fontSize: 12, fontFace: "Microsoft YaHei",
      color: C.accent, align: "center", margin: 0,
    });
  }

  // ============================================================
  // SLIDE 6: ROOM & USER MANAGEMENT
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("房间与用户管理", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 28, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // Room management card
    const leftX = 0.5;
    const leftY = 1.2;

    slide.addShape(pres.shapes.RECTANGLE, {
      x: leftX, y: leftY, w: 4.3, h: 4.0,
      fill: { color: C.lightBg },
      shadow: makeCardShadow(),
    });
    slide.addShape(pres.shapes.RECTANGLE, {
      x: leftX, y: leftY, w: 4.3, h: 0.06,
      fill: { color: C.primary },
    });

    slide.addImage({
      data: iconRoom,
      x: leftX + 0.3, y: leftY + 0.25, w: 0.45, h: 0.45,
    });
    slide.addText("房间管理", {
      x: leftX + 0.9, y: leftY + 0.25, w: 3, h: 0.45,
      fontSize: 20, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    slide.addText([
      { text: "房间归属楼层，按楼宇-楼层组织", options: { bullet: true, breakLine: true } },
      { text: "支持房间信息增删改查", options: { bullet: true, breakLine: true } },
      { text: "软删除机制，数据可恢复", options: { bullet: true, breakLine: true } },
      { text: "房间与学生入住关联", options: { bullet: true } },
    ], {
      x: leftX + 0.3, y: leftY + 0.9, w: 3.7, h: 1.4,
      fontSize: 13, fontFace: "Microsoft YaHei",
      color: C.darkGray, paraSpaceAfter: 8, margin: 0,
    });

    // Separator line
    slide.addShape(pres.shapes.LINE, {
      x: leftX + 0.3, y: leftY + 2.45, w: 3.7, h: 0,
      line: { color: C.cardBorder, width: 0.5 },
    });

    slide.addImage({
      data: iconUserCog,
      x: leftX + 0.3, y: leftY + 2.65, w: 0.4, h: 0.4,
    });
    slide.addText("用户角色体系", {
      x: leftX + 0.85, y: leftY + 2.65, w: 3, h: 0.4,
      fontSize: 18, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // Role badges
    const roles = ["管理员", "学生", "保洁员"];
    const roleColors = [C.primary, C.green, C.accent];
    roles.forEach((r, ri) => {
      slide.addShape(pres.shapes.RECTANGLE, {
        x: leftX + 0.3 + ri * 1.35, y: leftY + 3.2, w: 1.2, h: 0.4,
        fill: { color: roleColors[ri], transparency: 15 },
      });
      slide.addText(r, {
        x: leftX + 0.3 + ri * 1.35, y: leftY + 3.2, w: 1.2, h: 0.4,
        fontSize: 13, fontFace: "Microsoft YaHei",
        color: roleColors[ri], align: "center", valign: "middle", bold: true, margin: 0,
      });
    });

    // Right card - JWT Auth
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 5.2, y: leftY, w: 4.3, h: 4.0,
      fill: { color: C.lighterBg },
      shadow: makeCardShadow(),
    });
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 5.2, y: leftY, w: 4.3, h: 0.06,
      fill: { color: C.accent },
    });

    slide.addImage({
      data: iconShield,
      x: 5.5, y: leftY + 0.25, w: 0.45, h: 0.45,
    });
    slide.addText("JWT 认证与安全", {
      x: 6.1, y: leftY + 0.25, w: 3, h: 0.45,
      fontSize: 20, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    slide.addText([
      { text: "基于 JWT 的用户认证机制", options: { bullet: true, breakLine: true } },
      { text: "Token 有效期 14 天", options: { bullet: true, breakLine: true } },
      { text: "最多 3 台设备同时在线", options: { bullet: true, breakLine: true } },
      { text: "密码加盐哈希存储 (bcrypt)", options: { bullet: true, breakLine: true } },
      { text: "中间件验证 Token 有效性", options: { bullet: true, breakLine: true } },
      { text: "开发模式支持 Token 跳过验证", options: { bullet: true } },
    ], {
      x: 5.5, y: leftY + 0.9, w: 3.7, h: 1.8,
      fontSize: 13, fontFace: "Microsoft YaHei",
      color: C.darkGray, paraSpaceAfter: 8, margin: 0,
    });

    // Separator
    slide.addShape(pres.shapes.LINE, {
      x: 5.5, y: leftY + 2.85, w: 3.7, h: 0,
      line: { color: C.cardBorder, width: 0.5 },
    });

    slide.addImage({
      data: iconUserCog,
      x: 5.5, y: leftY + 3.05, w: 0.4, h: 0.4,
    });
    slide.addText("楼宇管理员机制", {
      x: 6.05, y: leftY + 3.05, w: 3, h: 0.4,
      fontSize: 16, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    slide.addText([
      { text: "一个用户可以管理多个楼宇", options: { bullet: true, breakLine: true } },
      { text: "一个楼宇可以有多个管理员", options: { bullet: true, breakLine: true } },
      { text: "多对多关系，灵活授权", options: { bullet: true } },
    ], {
      x: 5.5, y: leftY + 3.55, w: 3.7, h: 0.7,
      fontSize: 12, fontFace: "Microsoft YaHei",
      color: C.darkGray, paraSpaceAfter: 6, margin: 0,
    });
  }

  // ============================================================
  // SLIDE 7: DAILY RECORDS MANAGEMENT
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("日常记录管理", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 28, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // Three record type cards
    const records = [
      {
        title: "起床记录",
        en: "Get-Up Records",
        icon: iconSun,
        color: C.accent,
        items: ["记录学生每日起床时间", "按房间维度管理", "支持批量记录操作", "时间线可视化展示"],
      },
      {
        title: "归宿记录",
        en: "Return Records",
        icon: iconMoon,
        color: C.primary,
        items: ["记录学生归宿签到", "追踪归宿时间与状态", "按房间维度管理", "保障学生安全"],
      },
      {
        title: "保洁记录",
        en: "Cleaning Records",
        icon: iconBroom,
        color: C.green,
        items: ["记录房间保洁完成情况", "保洁员执行后登记", "按时间追溯保洁历史", "关联评价系统"],
      },
    ];

    records.forEach((rec, i) => {
      const x = 0.4 + i * 3.15;
      const y = 1.2;

      // Card
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 2.95, h: 3.9,
        fill: { color: C.lightBg },
        shadow: makeCardShadow(),
      });
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 2.95, h: 0.06,
        fill: { color: rec.color },
      });

      // Icon circle
      slide.addShape(pres.shapes.OVAL, {
        x: x + 1.1, y: y + 0.25, w: 0.7, h: 0.7,
        fill: { color: rec.color },
      });
      slide.addImage({
        data: rec.icon,
        x: x + 1.21, y: y + 0.36, w: 0.48, h: 0.48,
      });

      // Title
      slide.addText(rec.title, {
        x: x + 0.15, y: y + 1.15, w: 2.65, h: 0.4,
        fontSize: 20, fontFace: "Microsoft YaHei",
        color: C.dark, bold: true, align: "center", margin: 0,
      });
      slide.addText(rec.en, {
        x: x + 0.15, y: y + 1.5, w: 2.65, h: 0.25,
        fontSize: 9, fontFace: "Calibri",
        color: C.muted, align: "center", charSpacing: 2, margin: 0,
      });

      // Items
      const itemTexts = rec.items.map((item, idx) => ({
        text: item,
        options: { bullet: true, breakLine: idx < rec.items.length - 1 },
      }));

      slide.addText(itemTexts, {
        x: x + 0.25, y: y + 1.95, w: 2.5, h: 1.6,
        fontSize: 12, fontFace: "Microsoft YaHei",
        color: C.darkGray, paraSpaceAfter: 8, margin: 0,
      });
    });
  }

  // ============================================================
  // SLIDE 8: ROOM EVALUATION
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("宿舍评价系统", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 28, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // Left - Evaluation system description
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0.5, y: 1.2, w: 5.5, h: 3.9,
      fill: { color: C.lightBg },
    });

    slide.addImage({
      data: iconStar,
      x: 0.8, y: 1.4, w: 0.45, h: 0.45,
    });
    slide.addText("评价功能详解", {
      x: 1.4, y: 1.4, w: 4, h: 0.45,
      fontSize: 20, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // Score examples
    slide.addText("评分范围: 0 - 100 分", {
      x: 0.8, y: 2.1, w: 3, h: 0.35,
      fontSize: 14, fontFace: "Microsoft YaHei",
      color: C.darkGray, margin: 0,
    });

    // Score bar visualization
    const scores = [98, 75, 60, 100, 63];
    const scoreLabels = ["干净整洁", "脏乱差", "一般", "人间极品", "？？？"];
    scores.forEach((s, si) => {
      const sy = 2.55 + si * 0.38;
      slide.addText(scoreLabels[si], {
        x: 0.9, y: sy, w: 1.1, h: 0.28,
        fontSize: 9, fontFace: "Microsoft YaHei",
        color: C.darkGray, align: "right", margin: 0,
      });
      const barColor = s >= 80 ? C.green : s >= 60 ? C.accent : C.red;
      slide.addShape(pres.shapes.RECTANGLE, {
        x: 2.1, y: sy + 0.05, w: s * 0.028, h: 0.18,
        fill: { color: barColor },
      });
      slide.addText(String(s), {
        x: 2.1 + s * 0.028 + 0.08, y: sy, w: 0.4, h: 0.28,
        fontSize: 9, fontFace: "Calibri",
        color: C.darkGray, bold: true, margin: 0,
      });
    });

    slide.addText("评价备注支持自由文本输入，管理员可删除不当评价", {
      x: 0.8, y: 4.55, w: 4.8, h: 0.35,
      fontSize: 11, fontFace: "Microsoft YaHei",
      color: C.muted, margin: 0,
    });

    // Right - Dashboard mockup
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 6.3, y: 1.2, w: 3.3, h: 3.9,
      fill: { color: C.lighterBg },
    });

    slide.addText("数据统计", {
      x: 6.5, y: 1.4, w: 2.8, h: 0.4,
      fontSize: 16, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, align: "center", margin: 0,
    });

    // Pie chart for evaluation distribution
    slide.addChart(pres.charts.DOUGHNUT, [{
      name: "评价分布",
      labels: ["优秀(≥80)", "良好(60-79)", "较差(<60)"],
      values: [35, 45, 20],
    }], {
      x: 6.5, y: 1.9, w: 2.9, h: 2.5,
      showPercent: true,
      showLegend: true,
      legendPos: "b",
      legendFontSize: 8,
      chartColors: [C.green, C.accent, C.red],
      dataLabelColor: C.dark,
      dataLabelFontSize: 9,
    });
  }

  // ============================================================
  // SLIDE 9: DASHBOARD
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("数据可视化仪表盘", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 28, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    slide.addText("基于 ECharts 的实时数据大屏", {
      x: 0.6, y: 0.82, w: 5, h: 0.3,
      fontSize: 12, fontFace: "Microsoft YaHei",
      color: C.muted, margin: 0,
    });

    // Left chart - Bar chart
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0.4, y: 1.3, w: 4.6, h: 3.8,
      fill: { color: C.lighterBg },
      shadow: makeCardShadow(),
    });

    slide.addText("各楼宇房间数量", {
      x: 0.6, y: 1.4, w: 4, h: 0.35,
      fontSize: 14, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    slide.addChart(pres.charts.BAR, [{
      name: "房间数",
      labels: ["西三", "西四", "西五", "西六", "西七"],
      values: [120, 95, 80, 150, 100],
    }], {
      x: 0.5, y: 1.8, w: 4.4, h: 3.1,
      barDir: "col",
      showValue: true,
      dataLabelPosition: "outEnd",
      dataLabelColor: C.dark,
      dataLabelFontSize: 9,
      chartColors: [C.primary],
      chartArea: { fill: { color: C.white } },
      catAxisLabelColor: C.muted,
      valAxisLabelColor: C.muted,
      valGridLine: { color: C.cardBorder, size: 0.5 },
      catGridLine: { style: "none" },
      showLegend: false,
      catAxisLabelFontSize: 10,
    });

    // Right chart - Line chart (trends)
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 5.2, y: 1.3, w: 4.5, h: 3.8,
      fill: { color: C.lighterBg },
      shadow: makeCardShadow(),
    });

    slide.addText("月度记录趋势", {
      x: 5.4, y: 1.4, w: 4, h: 0.35,
      fontSize: 14, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    slide.addChart(pres.charts.LINE, [
      {
        name: "起床记录",
        labels: ["1月", "2月", "3月", "4月", "5月"],
        values: [320, 280, 350, 400, 380],
      },
      {
        name: "保洁记录",
        labels: ["1月", "2月", "3月", "4月", "5月"],
        values: [150, 130, 160, 180, 170],
      },
    ], {
      x: 5.3, y: 1.8, w: 4.3, h: 3.1,
      showValue: false,
      lineSize: 2.5,
      lineSmooth: true,
      chartColors: [C.primary, C.green],
      chartArea: { fill: { color: C.white } },
      catAxisLabelColor: C.muted,
      valAxisLabelColor: C.muted,
      valGridLine: { color: C.cardBorder, size: 0.5 },
      catGridLine: { style: "none" },
      showLegend: true,
      legendPos: "b",
      legendFontSize: 9,
      catAxisLabelFontSize: 10,
    });
  }

  // ============================================================
  // SLIDE 10: API & SYSTEM FEATURES
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("API接口与系统特性", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 28, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // API endpoints table
    const apiHeaders = [
      { text: "模块", options: { fill: { color: C.primary }, color: C.white, bold: true, fontSize: 12, fontFace: "Microsoft YaHei", align: "center" } },
      { text: "路径", options: { fill: { color: C.primary }, color: C.white, bold: true, fontSize: 12, fontFace: "Microsoft YaHei", align: "center" } },
      { text: "说明", options: { fill: { color: C.primary }, color: C.white, bold: true, fontSize: 12, fontFace: "Microsoft YaHei", align: "center" } },
    ];

    const apiRows = [
      ["用户管理", "/api/user/*", "登录、注册、用户CRUD、角色管理"],
      ["楼宇管理", "/api/building/*", "楼宇增删改查"],
      ["楼层管理", "/api/floor/*", "楼层信息管理、保洁员分配"],
      ["房间管理", "/api/room/*", "房间CRUD、按楼层查询"],
      ["保洁管理", "/api/cleaner/*", "保洁员信息管理"],
      ["记录管理", "/api/record/*", "起床/归宿/保洁三类记录"],
      ["评价管理", "/api/evaluate/*", "宿舍评分与评价"],
    ];

    const tableData = [apiHeaders, ...apiRows.map((row, ri) =>
      row.map((cell, ci) => ({
        text: cell,
        options: {
          fill: { color: ri % 2 === 0 ? C.lighterBg : C.white },
          color: C.darkGray,
          fontSize: ci === 1 ? 10 : 11,
          fontFace: ci === 1 ? "Consolas" : "Microsoft YaHei",
          align: ci === 0 ? "center" : "left",
        },
      }))
    )];

    slide.addTable(tableData, {
      x: 0.5, y: 1.15, w: 5.8, h: 3.8,
      colW: [1.2, 1.8, 2.8],
      border: { pt: 0.5, color: C.cardBorder },
      rowH: [0.4, 0.42, 0.42, 0.42, 0.42, 0.42, 0.42, 0.42],
    });

    // Right side - System features
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 6.6, y: 1.15, w: 3.0, h: 3.8,
      fill: { color: C.lightBg },
      shadow: makeCardShadow(),
    });

    slide.addText("系统特性", {
      x: 6.8, y: 1.3, w: 2.5, h: 0.4,
      fontSize: 18, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, align: "center", margin: 0,
    });

    const features = [
      { icon: iconCheck, text: "前后端分离架构" },
      { icon: iconCheck, text: "RESTful API 设计" },
      { icon: iconCheck, text: "JWT Token 认证" },
      { icon: iconCheck, text: "多角色权限控制" },
      { icon: iconCheck, text: "软删除数据保护" },
      { icon: iconCheck, text: "跨域 CORS 支持" },
      { icon: iconCheck, text: "ECharts 可视化" },
      { icon: iconCheck, text: "响应式布局设计" },
    ];

    features.forEach((feat, fi) => {
      const fy = 1.85 + fi * 0.37;
      slide.addImage({
        data: feat.icon,
        x: 6.85, y: fy, w: 0.22, h: 0.22,
      });
      slide.addText(feat.text, {
        x: 7.15, y: fy, w: 2.3, h: 0.28,
        fontSize: 11, fontFace: "Microsoft YaHei",
        color: C.darkGray, margin: 0,
      });
    });
  }

  // ============================================================
  // SLIDE 11: TECHNICAL HIGHLIGHTS
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.white };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.primary },
    });

    slide.addText("技术亮点", {
      x: 0.6, y: 0.3, w: 5, h: 0.6,
      fontSize: 28, fontFace: "Microsoft YaHei",
      color: C.dark, bold: true, margin: 0,
    });

    // 2x3 grid of highlight cards
    const highlights = [
      {
        icon: iconShield, title: "JWT + 多设备管理",
        desc: "Token 14天有效期，最多支持3台设备同时在线，开发模式支持跳过验证",
      },
      {
        icon: iconUsers, title: "多角色权限体系",
        desc: "管理员、学生、保洁员三种角色，楼宇管理员多对多灵活授权",
      },
      {
        icon: iconDatabase, title: "软删除机制",
        desc: "所有表均支持软删除 (deletedAt)，数据可追溯可恢复，防止误删",
      },
      {
        icon: iconCog, title: "中间件架构",
        desc: "错误处理、Token验证、CORS、静态资源、日志记录等中间件统一管理",
      },
      {
        icon: iconClock, title: "RESTful API",
        desc: "7组标准化API路由，统一接口规范，支持分页查询与条件过滤",
      },
      {
        icon: iconBroom, title: "业务闭环设计",
        desc: "保洁员→楼层→房间→保洁记录→评价，形成完整业务数据链",
      },
    ];

    highlights.forEach((h, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 0.5 + col * 3.1;
      const y = 1.2 + row * 2.15;

      // Card
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 2.9, h: 1.9,
        fill: { color: C.lighterBg },
        shadow: makeCardShadow(),
      });

      // Left accent
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 0.06, h: 1.9,
        fill: { color: C.primary },
      });

      // Icon
      slide.addImage({
        data: h.icon,
        x: x + 0.2, y: y + 0.2, w: 0.4, h: 0.4,
      });

      // Title
      slide.addText(h.title, {
        x: x + 0.7, y: y + 0.18, w: 2.0, h: 0.45,
        fontSize: 16, fontFace: "Microsoft YaHei",
        color: C.dark, bold: true, margin: 0,
      });

      // Description
      slide.addText(h.desc, {
        x: x + 0.2, y: y + 0.8, w: 2.5, h: 0.9,
        fontSize: 12, fontFace: "Microsoft YaHei",
        color: C.darkGray, lineSpacingMultiple: 1.4, margin: 0,
      });
    });
  }

  // ============================================================
  // SLIDE 12: SUMMARY
  // ============================================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.primaryDark };

    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 10, h: 0.06,
      fill: { color: C.accent },
    });

    slide.addText("总结与展望", {
      x: 0.8, y: 0.8, w: 8, h: 0.7,
      fontSize: 36, fontFace: "Microsoft YaHei",
      color: C.white, bold: true, align: "center", margin: 0,
    });

    // Three summary cards
    const summaries = [
      {
        title: "已实现功能",
        items: ["楼宇/楼层/房间管理", "用户/角色/权限体系", "三类日常记录追踪", "宿舍评价系统", "数据可视化仪表盘"],
      },
      {
        title: "技术特点",
        items: ["前后端分离架构", "JWT安全认证", "RESTful API设计", "软删除数据保护", "中间件统一管理"],
      },
      {
        title: "未来展望",
        items: ["移动端适配/小程序", "实时消息推送", "人脸识别签到", "智能数据分析", "IoT设备对接"],
      },
    ];

    summaries.forEach((s, i) => {
      const x = 0.5 + i * 3.15;
      const y = 2.0;

      // Card with transparency
      slide.addShape(pres.shapes.RECTANGLE, {
        x, y, w: 2.9, h: 2.8,
        fill: { color: C.white, transparency: 8 },
      });

      // Title
      slide.addText(s.title, {
        x: x + 0.2, y: y + 0.15, w: 2.5, h: 0.45,
        fontSize: 18, fontFace: "Microsoft YaHei",
        color: C.white, bold: true, align: "center", margin: 0,
      });

      // Separator line
      slide.addShape(pres.shapes.LINE, {
        x: x + 0.4, y: y + 0.65, w: 2.1, h: 0,
        line: { color: C.accentLight, width: 0.8 },
      });

      // Items
      const itemTexts = s.items.map((item, idx) => ({
        text: item,
        options: { bullet: true, breakLine: idx < s.items.length - 1 },
      }));

      slide.addText(itemTexts, {
        x: x + 0.3, y: y + 0.8, w: 2.4, h: 1.8,
        fontSize: 12, fontFace: "Microsoft YaHei",
        color: C.white, paraSpaceAfter: 8, margin: 0,
      });
    });

    // Bottom thank you text
    slide.addText("感谢聆听", {
      x: 0, y: 4.9, w: 10, h: 0.5,
      fontSize: 26, fontFace: "Microsoft YaHei",
      color: C.accentLight, align: "center", margin: 0,
    });
  }

  // Write file
  await pres.writeFile({ fileName: "宿舍管理系统.pptx" });
  console.log("PPT created: 宿舍管理系统.pptx");
}

main().catch(console.error);
