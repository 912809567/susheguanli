# 学生宿舍管理系统

这是一个用于毕业设计的学生宿舍管理系统，采用前后端分离架构，实现了宿舍楼、楼层、房间、学生、管理员、保洁员以及学生日常记录的管理功能。

当前分支 `codex/next-version` 在原版基础上增加了学生作息行为画像分析，用于根据早起记录和归寝记录判断学生的作息类型。

## 项目结构

```text
susheguanli
├── clinet/              # 前端项目，基于 Vue 2 和 Element UI
├── server/              # 后端项目，基于 Koa 和 Sequelize
├── dormitory.sql        # MySQL 数据库脚本
├── create_ppt.js        # PPT 生成脚本
└── 宿舍管理系统.pptx     # 项目展示 PPT
```

说明：`clinet` 是前端目录名，实际含义是 `client`。

## 技术栈

前端：

- Vue 2
- Vue Router
- Vuex
- Element UI
- Axios
- ECharts / v-charts

后端：

- Node.js
- Koa
- koa-router
- koa-jwt
- Sequelize
- MySQL
- bcryptjs
- jsonwebtoken

## 功能模块

- 用户登录与学生注册
- JWT 登录鉴权
- 学生、管理员、超级管理员角色区分
- 宿舍楼管理
- 楼层管理
- 宿舍房间管理
- 学生信息查询
- 管理员分配宿舍楼
- 保洁员管理与楼层分配
- 学生早起记录
- 学生归寝记录
- 学生打扫记录
- 宿舍评价与评分
- 管理端仪表盘
- 学生端仪表盘
- 学生作息行为画像分析

## 作息行为画像

本分支新增了一个学生作息分析能力，用来替代原来只根据简单概率判断“早起/晚起、早归/晚归”的方式。

分析接口会根据指定时间窗口内的早起记录和归寝记录计算：

- 早起指数
- 早归指数
- 记录覆盖率
- 平均起床时间
- 平均归寝时间
- 作息波动程度
- 分类可信度
- 综合作息类型

综合类型包括：

- 自律稳定型
- 早起早归型
- 学习忙碌型
- 休息规律型
- 作息风险型
- 普通稳定型
- 普通波动型
- 数据不足

新增接口：

```text
GET /api/record/getUserBehaviorProfile?userId=6&days=30
```

学生详情接口也会返回 `behaviorProfile` 字段，前端学生详情页会展示对应的作息画像卡片。

## 运行环境

建议环境：

- Node.js 16 或以上
- MySQL 8
- npm

由于前端项目依赖较旧，如果安装依赖时报 peer dependency 相关错误，可以使用：

```powershell
npm install --legacy-peer-deps
```

## 数据库准备

1. 在 MySQL 中创建数据库：

```sql
CREATE DATABASE dormitory DEFAULT CHARACTER SET utf8;
```

2. 导入项目根目录下的数据库脚本：

```text
dormitory.sql
```

3. 修改后端数据库配置：

```text
server/src/config.js
```

示例：

```js
const databaseConfig = {
  host: "localhost",
  user: "root",
  password: "你的数据库密码",
  name: "dormitory",
  rebuild: false,
  logging: false
}
```

注意：不要把本机真实数据库密码提交到公开仓库。

## 启动后端

```powershell
cd server
npm install
npm run dev
```

默认地址：

```text
http://localhost:8080
```

后端会托管 `server/static` 目录中的前端打包文件，因此如果已经存在打包文件，也可以直接访问 `http://localhost:8080`。

## 启动前端开发环境

```powershell
cd clinet
npm install --legacy-peer-deps
npm run dev
```

默认地址：

```text
http://localhost:9527
```

前端接口地址在：

```text
clinet/src/utils/request.js
```

当前默认请求：

```js
baseURL: "http://localhost:8080/api"
```

## 前端打包

```powershell
cd clinet
npm run build:prod
```

打包结果会输出到：

```text
server/static
```

## 默认账号

如果使用 `dormitory.sql` 中的数据，可以尝试以下账号：

```text
超级管理员：superAdmin / 123456
管理员：admin / 123456
学生：123456 / 123456
```

## 分支说明

- `master`：原始版本
- `codex/original-version`：原始版本备份分支
- `v1-original`：原始版本标签
- `codex/next-version`：增量开发版本，包含作息画像分析功能

本分支不会覆盖原来的 `master`。如果需要合并到主分支，可以在 GitHub 上通过 Pull Request 查看差异后再决定是否合并。

