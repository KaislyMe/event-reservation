# 在线活动预约系统 — 生产环境迭代计划 v3

> 确认条件：独立部署 · 政务云 · 订阅号(已认证) · 不收费 · 独立用户体系 · MVP=活动管理+预约 · 无短信通知

---

## 一、约束条件分析

### 1.1 订阅号能力边界

| 能力 | 订阅号 | 使用方式 |
|------|--------|----------|
| 网页 OAuth 授权 | 支持 | 获取 openid，实现静默登录 |
| JSSDK | 支持 | 分享卡片可自定义标题/缩略图 |
| 模板消息 | **不支持** | — |
| 客服消息 | 支持（48h 窗口） | 用户点击菜单后 48h 内可推送提醒 |
| 自定义菜单 | 支持 | 配置"浏览活动""我的预约"入口 |

**应对方案**：预约即时反馈走页面提示，提醒类通知通过客服消息（48h 内有效）。不做短信。

### 1.2 政务云注意点

- 需确认是否支持 Docker（部分政务云仅支持裸机）
- 是否需要等保测评
- 域名备案是否已完成
- 外网访问策略（npm 源是否可达）
- **准备两种部署方案**：Docker Compose（优先）和裸机 PM2（备选）

### 1.3 与官网的集成方式

官网技术栈未知，采用 **API 优先** 策略：
- 后端提供完整 RESTful API + CORS 白名单
- 前端作为独立子域名部署（如 `event.客户域名.com`）
- 官网通过链接跳转或 iframe 嵌入
- 后续如需深度集成，提供 API 文档即可

---

## 二、MVP 范围

| 模块 | 功能 | 状态 |
|------|------|------|
| **活动管理** | 创建/编辑/删除活动、时间段管理、封面图上传、活动状态 | 已有基础，需增强 |
| **用户端浏览** | 活动列表、搜索、详情、时间段选择 | 已有 |
| **用户预约** | 选时间段→预约→查看/取消预约 | 已有 |
| **用户认证** | 邮箱注册登录 + 微信 OAuth 登录 | 需新增微信登录 |
| **后台管理** | 活动 CRUD、预约管理、用户管理、数据统计 | 已有基础 |
| **通知** | 预约结果页面反馈 + 客服消息（48h 内） | 已有页面反馈，客服消息待接入 |

### 不纳入 MVP

- 短信通知
- 支付
- 活动分类/标签
- 批量导入
- SSR

---

## 三、技术方案

### 3.1 部署架构

```
                    ┌─────────────────────────────┐
                    │      政务云服务器 (Linux)       │
                    │                              │
  HTTPS (443) ───  │  Nginx                       │
                    │  ├── /api/*  →  Node:3001    │
                    │  ├── /uploads/* → 静态文件    │
                    │  └── /*  →  React 静态页面    │
                    │                              │
                    │  Node.js (PM2 cluster x2)     │
                    │  ├── Express API              │
                    │  └── Drizzle ORM              │
                    │                              │
                    │  PostgreSQL 15                │
                    │  Redis（缓存热门活动）          │
                    └─────────────────────────────┘
```

### 3.2 技术栈

| 组件 | 选型 | 原因 |
|------|------|------|
| 数据库 | PostgreSQL 15 | 政务云通常支持安装 |
| ORM | Drizzle ORM | 轻量、类型安全 |
| 后端 | Express + tsx | 保持现有代码结构 |
| 前端 | React SPA (Vite) | 构建为静态文件，Nginx serve |
| 缓存 | Redis（可选） | 缓存热门活动 |
| 文件存储 | 本地磁盘 | 先本地，量大了迁 COS |
| 部署 | PM2 + Nginx | 最简，政务云兼容性好 |

---

## 四、数据库设计（升级）

```sql
-- 用户表（增加微信字段）
CREATE TABLE users (
  id             SERIAL PRIMARY KEY,
  username       VARCHAR(20)  NOT NULL UNIQUE,
  email          VARCHAR(100) UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  wechat_openid  VARCHAR(100) UNIQUE,   -- 微信 openid
  wechat_unionid VARCHAR(100),          -- unionid（跨应用）
  role           VARCHAR(10)  NOT NULL DEFAULT 'user',
  created_at     TIMESTAMP    NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 活动表（增加状态字段）
CREATE TABLE events (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  location    VARCHAR(200) NOT NULL,
  date        DATE         NOT NULL,
  image_url   VARCHAR(500),
  status      VARCHAR(20)  NOT NULL DEFAULT 'published',  -- draft/published/cancelled
  created_by  INTEGER      NOT NULL REFERENCES users(id),
  created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 时间段表
CREATE TABLE time_slots (
  id         SERIAL PRIMARY KEY,
  event_id   INTEGER   NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  start_time TIME      NOT NULL,
  end_time   TIME      NOT NULL,
  capacity   INTEGER   NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 预约表
CREATE TABLE bookings (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER     NOT NULL REFERENCES users(id),
  time_slot_id INTEGER     NOT NULL REFERENCES time_slots(id),
  status       VARCHAR(20) NOT NULL DEFAULT 'confirmed',
  created_at   TIMESTAMP   NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, time_slot_id)
);
```

**变更说明**：相比 demo 版本增加了 `wechat_openid`、`wechat_unionid`、`status` 字段。去掉了短信相关字段。phone 字段暂不强制（无短信需求）。

---

## 五、接口变更

### 5.1 新增接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/auth/wechat/url` | 获取微信 OAuth 跳转链接 |
| GET | `/api/auth/wechat/callback` | 微信 OAuth 回调，处理 code → 返回 token |
| POST | `/api/auth/bind-email` | 微信登录后绑定邮箱 |
| GET | `/api/events?page=&pageSize=&status=` | 活动列表加分页 + 状态过滤 |
| GET | `/api/admin/export-bookings` | 导出预约 CSV |

### 5.2 接口变更

| 原接口 | 变更 |
|--------|------|
| `GET /api/events` | 增加 `page`、`pageSize`、`status` 参数 |
| `POST /api/events` | body 增加 `status` 字段 |
| `GET /api/admin/stats` | 返回增加预约趋势（按日统计） |

---

## 六、迭代步骤（MVP）

### 第一周：基础设施

```
□ 1. 政务云服务器初始化（Node 20+, PostgreSQL 15, Nginx, PM2）
□ 2. 数据库迁移：sql.js → PostgreSQL + Drizzle ORM
□ 3. Nginx 配置（HTTPS + 反向代理 + 静态文件）
□ 4. CI/CD：GitHub Actions 构建 → 部署
□ 5. 活动增加 status 字段、分页接口
```

### 第二周：微信集成 + 联调

```
□ 6. 微信 OAuth 登录（静默授权获取 openid）
□ 7. 微信 JSSDK 基础配置（分享卡片）
□ 8. 公众号菜单配置
□ 9. 移动端适配（微信内置浏览器测试）
□ 10. 客服消息接入（预约成功推送）
```

### 第三周：部署 & 交付

```
□ 11. 域名 + DNS + HTTPS 证书
□ 12. 微信公众平台配置（回调域名 + IP 白名单）
□ 13. 全流程测试：微信授权 → 浏览 → 预约 → 客服消息
□ 14. 导出预约功能
□ 15. 文档交付（部署文档 + API 文档 + 运维手册）
```

---

## 七、待确认事项

1. **政务云具体环境**：操作系统版本？是否支持外网 npm 源？是否需要等保？
2. **域名**：是否已有？备案完成了吗？
3. **微信公众号**：AppID 和 AppSecret 拿到了吗？回调域名是否已配？
4. **是否需要后台操作日志？**
5. **Redis 是否需要？**（缓存不是必须的，可以先不加，降低复杂度）

---

## 八、预估工作量

| 阶段 | 内容 | 人天 |
|------|------|------|
| 数据库迁移 | sql.js → PostgreSQL + Drizzle | 2 |
| 后端增强 | status 字段、分页、导出 CSV | 1.5 |
| 微信集成 | OAuth + JSSDK + 客服消息 + 菜单 | 2 |
| 前端适配 | 微信登录 UI、移动端优化 | 1.5 |
| 部署运维 | Nginx、PM2、CI/CD、域名证书 | 1.5 |
| 测试文档 | 联调测试、文档 | 1.5 |
| **合计** | | **10 人天** |
