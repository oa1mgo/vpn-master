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

## vpn-combine（待构建）

本地 VPN 订阅组合工具：Vue 3 前端 + Node.js/Express 后端，复用 Sub-Store 解析逻辑。

设计文档见 `docs/superpowers/specs/2026-04-03-vpn-combine-design.md`。

### 目标项目结构
```
vpn-master/
├── frontend/          # Vue 3 + Vite（待创建）
│   ├── src/
│   │   ├── components/
│   │   ├── stores/       # Pinia store
│   │   ├── views/
│   │   ├── App.vue
│   │   └── main.js
│   ├── index.html
│   └── vite.config.js
│
├── backend/           # Node.js + Express（待创建）
│   ├── src/
│   │   ├── main.js
│   │   ├── routes/       # fetch, merge, export, share
│   │   ├── core/         # 软链接到 Sub-Store/backend/src/core/proxy-utils
│   │   ├── utils/
│   │   └── constants.js
│   └── package.json
│
├── Sub-Store/         # 参考项目（只读）
└── docs/
    └── superpowers/
        └── specs/
```
