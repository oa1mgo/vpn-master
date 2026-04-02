# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Sub-Store（参考项目）

`Sub-Store/` 目录是 Sub-Store 原版项目，作为订阅解析逻辑的参考实现。

```bash
cd Sub-Store/backend

pnpm install          # 安装依赖（必须使用 pnpm）
pnpm test             # 运行测试
pnpm start            # 开发服务器
pnpm bundle:esbuild   # 生产构建
```

**订阅解析复用：** vpn-combine 的后端通过软链接复用 `Sub-Store/backend/src/core/proxy-utils/` 下的解析器/处理器/生成器，无需重新实现。

---

## vpn-combine（本地 VPN 订阅组合工具）

本地 VPN 订阅组合工具：Vue 3 前端 + Node.js/Express 后端，复用 Sub-Store 解析逻辑。

设计文档见 `docs/superpowers/specs/2026-04-03-vpn-combine-design.md`。

### 开发启动

```bash
# 前端（Vue 3 + Vite，端口 5173）
cd frontend
pnpm install
pnpm dev          # http://localhost:5173

# 后端（Node.js + Express，端口 3000）
cd backend
pnpm install
node src/main.js  # http://localhost:3000
```

**Cloudflare Tunnel（公网访问后端）：**
```bash
cloudflared tunnel --url http://localhost:3000
```

### 目录结构

```
vpn-master/
├── frontend/          # Vue 3 + Vite
│   ├── src/
│   │   ├── components/
│   │   │   ├── ExportPanel.vue      # 导出面板（下载/分享链接）
│   │   │   ├── PreviewPanel.vue     # 节点预览（调用 /api/merge）
│   │   │   ├── ProcessorItem.vue    # 单个处理器配置
│   │   │   ├── ProcessorPanel.vue    # 处理器管理面板
│   │   │   ├── SubscriptionItem.vue # 单个订阅源
│   │   │   └── SubscriptionList.vue # 订阅源列表
│   │   ├── stores/
│   │   │   └── subscriptions.js      # Pinia store（subscriptions + processors）
│   │   ├── App.vue
│   │   └── main.js
│   ├── index.html
│   └── vite.config.js               # 配置 /api 代理到 localhost:3000
│
├── backend/           # Node.js + Express
│   ├── src/
│   │   ├── main.js
│   │   ├── constants.js
│   │   ├── routes/
│   │   │   ├── fetch.js   # POST /api/fetch  — 获取远程订阅原始内容
│   │   │   ├── parse.js    # POST /api/parse  — 解析订阅内容
│   │   │   ├── merge.js    # POST /api/merge  — 合并订阅 + 应用处理器 → 节点列表
│   │   │   ├── export.js  # POST /api/export — 生成目标平台文件
│   │   │   └── share.js   # POST /api/share  — 保存配置并生成分享 token
│   │   ├── core/          # 软链接到 Sub-Store/backend/src/core/proxy-utils
│   │   └── utils/
│   │       └── shareStore.js # 分享配置持久化存储
│   └── package.json
│
├── Sub-Store/         # 参考项目（只读，不纳入版本控制）
└── docs/
    └── superpowers/
        └── specs/
```

### API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/fetch` | 获取远程订阅 URL 的原始文本 |
| POST | `/api/parse` | 解析原始订阅文本，返回节点列表 |
| POST | `/api/merge` | 合并所有订阅 + 应用处理器，返回节点列表 |
| POST | `/api/export` | 导出为目标平台格式（Clash Meta / Sing-Box / URI 等） |
| POST | `/api/share` | 保存配置到 store，返回 token |
| GET | `/sub/:token` | 通过分享 token 访问生成的订阅内容 |

### 前端 → 后端数据流

1. **SubscriptionList** 添加订阅（URL 或剪贴板） → store.subscriptions
2. **ProcessorPanel** 配置处理器 → store.processors
3. **PreviewPanel** 监听 store，自动 debounce 500ms → POST /api/merge → 显示节点列表
4. **ExportPanel** 选择平台 → POST /api/export（下载文件）或 POST /api/share（生成分享链接）
