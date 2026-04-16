# 🐱 SmartCat — AI 智能办公助手

SmartCat 是一款集 TTS 语音合成、OCR 文字识别、日程管理、专注计时等功能于一体的 AI 办公助手。

## ✨ 主要功能

- 🗣️ **TTS 语音合成** — 基于 Edge TTS，支持多种语音角色
- 📷 **OCR 文字识别** — 基于 Tesseract.js，支持中英文识别
- 📅 **日历同步** — 支持 CalDAV 协议，可同步 iCloud、Google Calendar
- 💬 **企业微信集成** — 支持日程同步与 Webhook 通知
- ⏱️ **番茄钟专注** — 科学的工作/休息时间管理
- 💰 **记账报销** — 票据 OCR 识别自动录入

## 🚀 快速开始

### 本地运行

```bash
# 安装依赖
npm install

# 启动服务
npm start
```

服务默认运行在 `http://localhost:8080`

### 部署到 Render

1. 将代码推送到 GitHub 仓库
2. 访问 [render.com](https://render.com)，使用 GitHub 登录
3. 点击 **New** → **Web Service**
4. 选择你的 GitHub 仓库
5. Render 会自动读取 `render.yaml` 配置
6. 点击 **Create Web Service** 完成部署

部署完成后，你将获得一个免费域名：`https://smartcat-server.onrender.com`

## 📁 项目结构

```
├── server.js          # Node.js 后端服务
├── index.html         # 主页面 (SPA)
├── style.css          # 样式表
├── app.js             # 前端应用逻辑
├── cat.js             # 猫咪动画系统
├── cat.png            # 猫咪图片资源
├── package.json       # 项目配置
├── render.yaml        # Render 部署配置
└── .gitignore         # Git 忽略规则
```

## ⚙️ 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | 服务端口 | `8080` |
| `NODE_ENV` | 运行环境 | `development` |

## 📝 注意事项

- Render 免费套餐每月 750 小时，无活动 15 分钟后休眠
- 首次访问休眠实例会有约 30 秒启动延迟
- Tesseract.js OCR 首次运行需要下载语言模型
- 免费域名格式为 `*.onrender.com`，自带 HTTPS
