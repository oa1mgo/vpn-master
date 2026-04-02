# VPN 订阅组合工具 — 设计文档

**日期：** 2026-04-03

---

## 概述

构建一个本地优先的 VPN 订阅组合工具，包含静态网页前端和 Node.js 后端服务。用户通过网页管理多个订阅源（URL 或剪贴板粘贴），配置处理器规则，预览合并结果，并导出为 Clash / Surge / QX 等客户端可用的订阅配置。分享链接通过 Cloudflare Tunnel 暴露后端，使手机客户端可直接访问实时合并后的订阅。

---

## 技术栈

| 层 | 技术 | 说明 |
|----|------|------|
| 前端 | Vue 3 + Vite | 左右分栏布局，跟随系统深/浅色，可手动切换 |
| 后端 | Node.js + Express | 提供订阅抓取、合并、导出 API |
| 订阅解析 | 复用 Sub-Store proxy-utils | 复用现有解析器/处理器/生成器逻辑 |
| 部署 | 本地运行 + Cloudflare Tunnel | 后端暴露为公网 URL |

---

## 前端功能

### 订阅源管理（左侧面板）

每个订阅源条目包含：
- **名称**（可编辑）
- **类型**：URL 订阅 / 剪贴板粘贴
- **URL**（类型为 URL 时填写）
- **本地内容**（类型为粘贴时填写，支持多行代理配置文本）
- **合并策略**：`remoteFirst` | `localFirst` | `onlyRemote` | `onlyLocal`（当同时有 URL 和本地内容时生效）
- **启用/禁用**开关
- **操作**：编辑、删除、上移、下移

底部 "+ 添加订阅源" 按钮，支持选择类型。

### 处理器规则配置（右侧面板）

Sub-Store 支持的处理器类型均支持：
- **过滤**（regex）：按正则表达式保留/丢弃节点
- **国家/地区过滤**：按节点所属地区筛选
- **排序**：按名称、地区、延迟排序
- **删除**：按名称关键字删除
- **重命名**：批量修改节点名称
- **脚本**：执行自定义 JavaScript 脚本
- **属性设置**：修改节点属性（如 `udp=true`）

每条规则可拖拽排序。

### 节点预览

- 展示合并后的完整节点列表
- 显示节点名称、类型、地区、所属订阅源标签
- 支持搜索过滤
- 显示节点总数

### 导出方式

- **本地预览**：在网页内查看合并后的节点列表
- **下载文件**：选择目标客户端格式（Clash / ClashMeta / Surge / QX / Loon / Shadowrocket / sing-box），触发浏览器下载
- **分享链接**：生成一个后端 URL，格式为 `https://xxx.vpntunnel.dev/sub/{token}`，客户端可直接访问并获取合并后的订阅内容

### 主题

- 默认跟随系统深/浅色偏好
- 页面右上角提供手动切换按钮（太阳/月亮图标）

---

## 后端 API

### 抓取订阅
```
POST /api/fetch
Body: { url: string }
Response: { raw: string }
```

### 解析代理列表
```
POST /api/parse
Body: { raw: string }
Response: { proxies: Proxy[] }
```

### 合并处理
```
POST /api/merge
Body: {
  subscriptions: Subscription[],
  processors: Processor[],
  platform: string
}
Response: {
  proxies: Proxy[],
  raw: string  // 合并后的原始文本
}
```

### 导出订阅
```
POST /api/export
Body: {
  subscriptions: Subscription[],
  processors: Processor[],
  platform: string,
  filename?: string
}
Response: 文件流（Content-Disposition: attachment）
```

### 生成分享链接
```
POST /api/share
Body: {
  subscriptions: Subscription[],
  processors: Processor[],
  platform: string,
  name?: string
}
Response: { token: string, url: string }
```

### 分享链接访问（客户端调用）
```
GET /sub/:token
Response: 合并后的订阅内容（Content-Type 根据 platform 而定）
```

### 分享链接刷新
```
POST /api/share/refresh
Body: { token: string }
Response: { url: string }
```

---

## 数据模型

### Subscription（订阅源）
```typescript
interface Subscription {
  id: string;
  name: string;
  enabled: boolean;
  type: 'url' | 'clipboard';
  url?: string;
  localContent?: string;
  mergeSources?: 'remoteFirst' | 'localFirst' | 'onlyRemote' | 'onlyLocal';
  process?: Processor[];
}
```

### Processor（处理器规则）
```typescript
interface Processor {
  type: string;
  enabled: boolean;
  params: Record<string, any>;
}
```

### ShareConfig（分享链接配置）
```typescript
interface ShareConfig {
  id: string;
  token: string;
  name?: string;
  subscriptions: Subscription[];
  processors: Processor[];
  platform: string;
  createdAt: number;
}
```

---

## 项目结构

```
vpn-master/
├── frontend/                    # Vue 3 前端
│   ├── src/
│   │   ├── components/
│   │   │   ├── SubscriptionList.vue
│   │   │   ├── SubscriptionItem.vue
│   │   │   ├── ProcessorPanel.vue
│   │   │   ├── ProcessorItem.vue
│   │   │   ├── PreviewPanel.vue
│   │   │   └── ExportPanel.vue
│   │   ├── stores/
│   │   │   └── subscriptions.js   # Pinia store
│   │   ├── views/
│   │   │   └── MainView.vue
│   │   ├── App.vue
│   │   └── main.js
│   ├── index.html
│   └── vite.config.js
│
├── backend/                     # Node.js + Express 后端
│   ├── src/
│   │   ├── main.js              # 入口
│   │   ├── routes/
│   │   │   ├── fetch.js
│   │   │   ├── merge.js
│   │   │   ├── export.js
│   │   │   └── share.js
│   │   ├── core/                # 软链接到 Sub-Store/backend/src/core/proxy-utils
│   │   ├── utils/
│   │   │   └── shareStore.js   # 分享配置持久化（文件）
│   │   └── constants.js
│   └── package.json
│
└── docs/
    └── superpowers/
        └── specs/
            └── 2026-04-03-vpn-combine-design.md
```

---

## 复用 Sub-Store 逻辑

后端 `core/proxy-utils` 目录通过软链接指向 `Sub-Store/backend/src/core/proxy-utils`，直接复用：
- **Parsers** — 解析 URL 返回的原始文本
- **Processors** — 应用过滤、排序、删除等规则
- **Producers** — 生成 Clash / Surge / QX 等目标格式

无需重新实现订阅解析逻辑。

---

## 部署流程

1. `cd backend && pnpm install && node src/main.js` — 启动后端服务（默认端口 3000）
2. `cd frontend && pnpm install && pnpm dev` — 启动前端开发服务器（默认端口 5173）
3. Cloudflare Tunnel 将后端暴露为公网 URL：
   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```
4. 前端配置后端的公网 URL 后，分享链接即可被手机客户端访问

---

## 范围边界

**包含：**
- 多订阅源添加、编辑、删除、排序
- URL 抓取 + 剪贴板粘贴两种输入方式
- Sub-Store 所有处理器规则类型
- 多格式导出（Clash / ClashMeta / Surge / QX / Loon / Shadowrocket / sing-box）
- 分享链接（Cloudflare Tunnel 暴露）
- 深/浅色主题跟随系统 + 手动切换

**不包含：**
- Sub-Store 的产品（product）功能
- 前端/后端用户认证
- 数据持久化（订阅配置存储在浏览器 localStorage）
- GeoIP 数据库更新（复用 Sub-Store 的 MMDB）
