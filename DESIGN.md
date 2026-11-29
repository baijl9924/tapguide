# DESIGN.md · 手把手卡片 TapGuide 方案设计文档

## 1. 项目定位与参赛信息

- **赛事**：2026 Qoder 高校创造力大赛（阿里云天池 `532536`）
- **赛道**：Hack4Good（技术向善 · 弥合老年人数字鸿沟）
- **一句话定位**：30 秒给爸妈做一份能**「亲手点着练」**的离线交互式手机教程，点错了也不会扣费。

## 2. 开工前两项核查结论

### 2.1 存储与分享架构选型（混合双模式 + 离线三件套）

针对「子女上传的手机截图与方言语音如何顺利交到爸妈手里练习」这一核心链路，综合纯静态部署（Qoder Sites 零运维访问）与微信内真实长辈使用环境，采用 **本地离线优先 + 多端直达导出** 架构：

1. **内置 10 套高频模板（4 类）**：直接支持**极短在线链接与二维码**（如 `?play=tpl-wechat-autopay`），评委与长辈点开即进入全屏演练首屏，无需注册、零后端依赖。
2. **子女自制教程（IndexedDB 本地持久化 + 零知识端到端加密云端短链）**：
   - 截图上传自动压缩至长边 1280px（WebP/JPEG），音频使用 `MediaRecorder` 录制最长 15 秒并存入本机 `IndexedDB`，断网复练零丢失；
   - **全栈端到端加密云端存储（`server/` + `src/core/crypto.ts` + `src/services/cloudShare.ts`）**：
     - 浏览器端使用 Web Crypto `AES-256-GCM` 生成 256-bit 随机密钥与 96-bit 随机 IV，绑定 AAD (`tapguide-e2ee-v1`)，将教程 JSON（含截图和方言语音）在本机加密为密文后再 `POST /api/shares` 上传；
     - 零依赖 Node 后端（`server/store.mjs` + `server/app.mjs`）仅持久化密文与到期时间（支持 `1 天 / 7 天 / 30 天` 自动过期），防路径穿越、防超大包（12 MB 上限）、IP 滑窗限流，并仅以 `SHA-256` 保存撤回口令（`timingSafeEqual` 校验支持子女一键销毁）；
     - 生成分享短链 `?s=<shortId>#k=<key>` 与微信可扫二维码；密钥仅存在于 `#` 片段中、按浏览器与 HTTP 规范绝不发送给服务器，实现真正的零知识隐私保护；
     - 若站点以纯静态方式托管，前端自动探测 `/api/health` 并无缝回退到离线三件套，不报错；
   - **同时保留离线交付三件套**：
     - **当面直练 / 演练页**：子女做好一键切入全屏长辈演练端；
     - **一键导出单文件离线 HTML**：将截图、方言录音（Base64）、红圈坐标和完整零依赖交互演练引擎内嵌为单一 `.html` 文件，彻底摆脱网络限制（并提示微信内通过右上角“在默认浏览器中打开”获得完整声音与离线体验）；
     - **一键生成可打印 A4 折页**：专为不习惯切换应用或想留存纸质备忘的长辈生成大字高对比度 A4 图解折页（带裁剪/折叠虚线、序号红圈与大白话说明），支持直接打印或另存 PDF。

### 2.2 竞品 / 论坛同类作品查重与核心差异

论坛已有类似老人手机指南方向作品（如《一步一图：给爸妈的专属手机说明书》），其核心形态是**被动阅览式图文说明书**（把操作步骤排版成长图或分页文档供老人查看）。

**TapGuide 与纯图文说明书的本质区别**：
| 维度 | 传统图文说明书（如一步一图） | 手把手卡片 TapGuide |
|---|---|---|
| 学习方式 | 被动“看图读字”，回到真手机还是不敢点 | **主动“伸手点中红圈”模拟演练**，形成肌肉记忆 |
| 容错心理 | 真机演练怕点错扣费/发错人 | **零风险沙盒演练**，点错温和提醒、连错 3 次指路小手兜底 |
| 声音陪伴 | 静态文字，识字慢/老花眼阅读吃力 | **子女原声方言录音 + 慢速中文语音合成双通道**，解锁微信/iOS 播放限制 |
| 线下触达 | 仅限在线浏览 | **在线交互演练 + 单文件离线 HTML + 可打印 A4 折页** 三端闭环 |

## 3. 核心架构设计

### 3.1 技术栈
- **前端框架**：React 18 + Vite 6 + TypeScript (Strict) + Tailwind CSS v4
- **图标库**：`lucide-react`
- **单元测试**：Vitest（针对 `src/core/` 纯函数模块编写 100 项自动化测试）
- **零外部 API Key 依赖**：全程基于浏览器原生能力（Canvas 2D、IndexedDB、MediaRecorder、Web Audio API、Web Speech API、Web Share / Clipboard、Print CSS）。

### 3.2 模块划分

```text
src/
├── core/                      # 纯函数核心引擎（100% 单元测试覆盖）
│   ├── types.ts               # 数据模型（Tutorial v1, Step, TargetCircle, Rect）
│   ├── geometry.ts            # 图片相对坐标 (0~1) ↔ 容器屏幕像素坐标精确换算
│   ├── hitTest.ts             # 点击命中判定（含 20% 长辈防抖容错圈与边界保护）
│   ├── stateMachine.ts        # 演练状态机（步骤推进、连错 3 次指路、单步求助演示、盲练、统计、重练）
│   ├── serialization.ts       # Schema v1 校验、序列化、反序列化、迁移兼容
│   ├── masteryMessage.ts      # 「告诉孩子：我学会了」回报文案
│   └── offlineHtml.ts         # 单文件离线交互式 HTML 生成器（零外部依赖）
├── services/
│   ├── storage.ts             # IndexedDB 教程与媒体持久化 + 本地导入导出
│   ├── media.ts               # 图片 1280px 压缩、马赛克打码合成、MediaRecorder 录音、离线 Base64 水合
│   ├── audio.ts               # 微信/iOS 音频解锁、子女原声播放、SpeechSynthesis 降级、Web Audio 正向音效
│   ├── share.ts               # 系统分享 / 剪贴板复制（微信内置浏览器降级 execCommand）
│   └── posterExport.ts        # 1080px 大字长图 PNG 渲染
├── data/
│   ├── generatedScreensMeta.ts # 原 21 张模拟手机屏的 DOM 实测红圈坐标（脚本生成）
│   ├── generatedScreensMetaMore.ts # 新增 21 张屏的坐标（render-more-screens.mjs 生成）
│   └── templates.ts           # 10 套内置教程 + 4 类分组（防扣费防诈骗 / 和孩子联系 / 看病买菜 / 手机设置）
└── components/
    ├── HomeView.tsx           # 首页（评委 1 键直达示例 + 4 大模板 + 自制库）
    ├── ElderPracticeView.tsx  # 长辈演练端（首屏解锁声效 + 全屏单步演练 + 自动演示 + 通关页 + 告诉孩子）
    ├── CreatorStudioView.tsx  # 子女制作端（批量上传 + 红圈定位 + 马赛克打码 + 录音 + 导出弹窗）
    ├── PrintableA4View.tsx    # 可打印 A4 折页（双列口袋折页 / 单列特大字）
    └── ShareExportModal.tsx   # 一键交付中心（在线演练/二维码/离线 HTML/A4 折页/备份包）
```

### 3.3 演练状态机（长辈端）

```mermaid
stateDiagram-v2
  [*] --> intro
  intro --> practicing: 开始学习（带声音）/ 盲练考核
  intro --> demo: 先看演示（全部步骤）
  demo --> intro: 演示完全部步骤
  practicing --> step_success: 点中红圈
  practicing --> practicing: 点错（红圈闪动 + 重播语音，3 次出箭头）
  practicing --> demo: 看不懂？只演示当前这一步
  demo --> practicing: 单步演示结束 / 我自己来点（回到原步骤）
  step_success --> practicing: 下一步
  step_success --> completed: 最后一步
  completed --> practicing: 盲练一遍 / 再练一遍
```

## 4. 关键技术细节

### 4.1 跨设备 0~1 相对坐标与 `object-fit: contain` 精确对齐
长辈使用不同尺寸的手机（如 iPhone SE 375×667、全面屏 390×844、平板或电脑横屏），若红圈坐标直接绑定窗口像素必然偏移。本系统：
1. 存储时，红圈中心 `(x, y)` 与半径 `r` 均基于**原图宽高归一化到 `[0, 1]`**（其中 `r` 相对图片短边 `min(imgW, imgH)` 存储，确保圆在任何缩放下保持正圆）；
2. 渲染时，`computeContainRect(containerW, containerH, imgW, imgH)` 精确算出截图在画布内的实际显示矩形 `(offsetX, offsetY, renderW, renderH)`，并将交互红圈叠层严格定位在该矩形内；
3. 点击判定时，将点击点映射回图片归一化空间，采用 `tolerance = 1.2`（外扩 20% 长辈防抖容错半径）判定是否命中。

### 4.2 微信内置浏览器与 iOS 音频解锁策略
微信 X5 内核和 iOS Safari 禁止页面加载后无手势自动发声。因此长辈演练端设计了清晰的**「开始练习（带声音）」首屏大按钮**：
- 用户点击该按钮的同步事件栈内，同时触发 `AudioContext.resume()`、短静音缓冲解锁和 `speechSynthesis.cancel()`，彻底激活音频权限；
- 随后每步优先播放子女录制的方言语音 DataURL；无录音时调用中文 `speechSynthesis` 慢速朗读（默认 `0.8x`）；若浏览器不支持语音合成则优雅降级为大字纯文字+视觉动效，控制台零报错。

### 4.3 隐私保护设计
- 上传截图前提供明确隐私提示：「注意遮住手机号、余额等个人信息」；
- 制作端内置**马赛克打码画笔**，子女直接在浏览器本地 Canvas 上涂抹手机号、账户余额或身份证号，涂抹直接像素化烘焙到压缩图中，绝不上传原图到任何服务器。
