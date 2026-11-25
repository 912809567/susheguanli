# 广东工业大学学生宿舍管理系统（v2.0 现代全栈版）

一个面向高校宿管场景的前后端分离学生宿舍管理系统。在保留原始版本基础功能的同时，**`v2-modern-fullstack` 分支**完成了现代全栈重构与业务智能升级：前端全面迁移至 **Vue 3 + TypeScript + Vite 6 + Element Plus + ECharts 5 + Pinia**，按角色拆分为 **PC 管理驾驶舱** 与 **Mobile-First 学生端 H5**；后端补齐 **RBAC 权限隔离、跨午夜作息行为画像、余弦相似度智能分宿匹配、楼栋房态三视图热力图、WebSocket 智慧门禁实时推送、Redis/内存双模缓存、OpenAPI 3.0 文档与 Docker Compose 一键部署**。

---

## 核心亮点

- **双端差异化体验**：
  - **管理端（PC 驾驶舱）**：固定广工红侧边栏、一行 4 列齐平概览、单行校园黄历条、等高 ECharts 5 数据大屏、风险预警名单弹窗 + Excel 导出、Tab 化最新动态。
  - **学生端（Mobile-First H5）**：底部 4 Tab 固定导航栏（宿舍 / 打卡 / 画像 / 我的），集新生入住引导、三合一实时打卡中心（支持跨午夜归寝）、室友趋势对比图、个人作息行为画像与改善建议于一体。
- **跨午夜作息行为画像分析**：将凌晨 `00:00–04:59` 归寝识别为跨午夜晚归并做 `+1440` 分钟偏移计算，解决凌晨归寝误判为早归与均值拉偏问题，输出早起/早归指数、覆盖率、波动标准差、可信度与 8 类综合画像。
- **智能分宿与室友作息匹配引擎**：提取近 30 天 4 维作息特征向量（早起倾向 / 早归倾向 / 作息规律度 / 卫生积极度），通过加权余弦相似度 + 特征距离推荐 Top 空闲宿舍，提供 **ECharts 5 双层对比雷达图** 并支持事务化一键调宿。
- **楼栋房态三视图热力图 + WebSocket 智慧门禁推流**：
  - 房态热力图支持一键切换 `作息风险热力 / 入住饱和度 / 今日卫生状态`，点击任意房间滑出室友画像抽屉；
  - 集成原生 WebSocket (`/ws`) 与模拟门禁刷卡控制台（支持单次刷卡与自动人流回放），大屏指标与最新动态自动实时跳动。
- **系统性能与安全加固**：
  - 全面消除 N+1 查库并新增大屏聚合接口与 Redis/内存双模缓存，核心接口响应降至 **2–17ms**；
  - 启用 Gzip 压缩、连接池、联合索引；修复 `/updateInfo` 提权漏洞、密码哈希泄露、管理接口越权及楼栋级数据隔离。
- **工程化基础设施**：内置交互式 **OpenAPI 3.0 文档（`/api/docs`）**、健康检查（`/api/health`）、演示数据种子脚本（`npm run seed`）、自动化回归验收脚本（`npm run verify`）与 **Docker Compose** 多阶段编排。

---

## 项目结构

```text
susheguanli
├── client/                    # 现代前端：Vue 3 + TypeScript + Vite 6 + Element Plus + ECharts 5
├── server/                    # 后端服务：Koa + Sequelize + MySQL + ws + Redis/内存双模缓存
│   ├── scripts/
│   │   ├── seed_demo.js       # 30 天多画像演示数据种子脚本（幂等）
│   │   └── verify_all.js      # 全量安全/性能/匹配/热力图/WebSocket 自动化验收脚本
│   ├── static/                # 前端 Vite 构建输出目录（同源托管）
│   └── .env.example           # 环境变量配置模板
├── dormitory.sql              # MySQL 初始数据库脚本
├── Dockerfile                 # 多阶段构建生产镜像
├── docker-compose.yml         # MySQL 8 + Redis 7 + App 一键编排
├── create_ppt.js              # 答辩 PPT 自动生成脚本
└── 宿舍管理系统.pptx           # 最新项目展示 PPT
```

---

## 快速启动

### 方式一：本地开发运行

建议环境：Node.js 18+（已验证兼容 Node 24）、MySQL 8。

1. **准备数据库**：创建数据库 `dormitory`（utf8mb4）并导入根目录 [dormitory.sql](file:///e:/CODE/susheguanli/dormitory.sql)。
2. **配置后端环境变量**：复制 `server/.env.example` 为 `server/.env`，填写本机 MySQL 密码与 JWT 密钥。
3. **启动后端服务**：

```powershell
cd server
npm install
npm run seed    # 可选：幂等填充 30 天多画像演示数据
npm run dev     # 默认监听 http://localhost:8080（WebSocket: /ws）
```

4. **前端开发或生产打包**：

```powershell
cd client
npm install
npm run dev     # Vite 热更新开发服务 http://localhost:5173（自动代理 /api 与 /ws）
npm run build   # 生产构建至 server/static，直接访问 http://localhost:8080
```

5. **一键运行自动化回归验收**（后端启动后）：

```powershell
cd server
npm run verify
```

### 方式二：Docker Compose 一键部署

```powershell
docker compose up -d --build
```

启动后自动初始化 MySQL 8、Redis 7 与应用服务，直接访问：
- 系统首页：`http://localhost:8080`
- OpenAPI 3.0 文档：`http://localhost:8080/api/docs`
- 服务健康检查：`http://localhost:8080/api/health`

---

## 默认演示账号

- **超级管理员**：`superAdmin` / `123456`（PC 管理驾驶舱全部功能）
- **楼栋管理员**：`admin` / `123456`（按楼栋隔离管理）
- **学生端 H5**：`123456` / `123456`（移动端 H5 首页、三合一打卡与个人作息画像）

---

## 分支说明

- `master`：原始初版（保持不变，未被覆盖）
- `codex/original-version`：原始版本备份分支
- `codex/next-version`：v1 增量版（Vue 2 + 作息画像）
- `v2-modern-fullstack`：本次现代全栈重构与智能化升级完整版本
