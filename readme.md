# 微信小程序记账本（RMB）

基于微信云开发的智能记账小程序，支持个人记账、共享账本、项目账本和语音记账。

## 项目简介

本项目在满足基础记账、统计、预算管理等通用功能之上，聚焦**真实多人协作场景**与**极简输入体验**，推出三大差异化功能：

- **家庭/情侣共享账本**：多人共同开支记账，支持审批流与自动结算
- **项目账本**：为自由职业者和小团队提供独立收支管理，生成专业对账单
- **对话式语音记账**：通过自然语音或文字输入，一句话完成记账

详细的产品需求说明请参考 [需求文档 V2.0](docs/requirements.md)。

## 技术栈

| 层次 | 技术 |
|------|------|
| **前端** | 微信小程序原生框架 (WXML + WXSS + TypeScript) |
| **UI组件** | Vant Weapp |
| **图表** | Canvas 2D API (趋势分析、分类统计) |
| **样式** | WXSS + SCSS (gulp 编译) + CSS Custom Properties |
| **后端** | 微信云开发 (云函数 + 云数据库 + 云存储) |
| **语音识别** | 微信同声传译插件 (WechatSI) |
| **测试** | Jest + ts-jest |
| **代码规范** | ESLint + TypeScript |

## 项目结构

```
rmb/
├── miniprogram/                    # 小程序前端
│   ├── app.ts / app.json           # 应用入口与全局配置
│   ├── pages/                      # 页面 (32个页面, 9个模块)
│   │   ├── index/                  # 首页 (记账概览)
│   │   ├── login/                  # 登录页
│   │   ├── record/                 # 记账模块 (add/edit/list/detail)
│   │   ├── stats/                  # 统计模块 (overview/trend/category)
│   │   ├── budget/                 # 预算模块 (list/setting)
│   │   ├── category/               # 分类管理 (list/edit)
│   │   ├── share/                  # 共享账本 (list/detail/add-record/pending/settlement/members)
│   │   ├── project/                # 项目账本 (list/dashboard/add-record/invoice/settings/archive)
│   │   ├── voice/                  # 语音记账 (index/templates)
│   │   ├── settings/               # 系统设置 (index/export/backup/privacy)
│   │   └── profile/                # 个人中心
│   ├── components/                 # 公共组件 (6个)
│   │   ├── amount-input/           # 金额输入组件
│   │   ├── category-picker/        # 分类选择器
│   │   ├── confirm-dialog/         # 确认对话框
│   │   ├── empty-state/            # 空状态组件
│   │   ├── loading/                # 加载状态组件
│   │   └── record-card/            # 记账卡片组件
│   ├── services/                   # 业务服务层 (5个)
│   │   ├── auth.ts                 # 认证服务 (登录/注册/会话管理)
│   │   ├── category.ts             # 分类服务 (CRUD/默认分类初始化)
│   │   ├── record.ts               # 记账服务 (增删改查/统计)
│   │   ├── share.ts                # 共享账本服务 (创建/加入/结算)
│   │   └── voice.ts                # 语音服务 (解析/模板管理)
│   ├── dao/                        # 数据访问层 (7个)
│   │   ├── base.ts                 # BaseDAO 泛型基类 (CRUD/分页/事务)
│   │   ├── record-dao.ts           # 记录数据访问 (复杂查询/统计聚合)
│   │   ├── category-dao.ts         # 分类数据访问 (用户+系统分类)
│   │   ├── user-dao.ts             # 用户数据访问
│   │   ├── share-dao.ts            # 共享账本数据访问 (3个DAO类)
│   │   ├── template-dao.ts         # 语音模板数据访问
│   │   └── project-dao.ts          # 项目账本数据访问
│   ├── utils/                      # 工具函数 (6个)
│   │   ├── date.ts                 # 日期工具 (格式化/相对日期解析)
│   │   ├── number.ts               # 数字工具 (中文数字转换/财务大写/金额格式化)
│   │   ├── nlp-parser.ts           # NLP解析器 (正则+关键词匹配)
│   │   ├── validator.ts            # 数据校验
│   │   ├── storage.ts              # 本地存储封装
│   │   └── crypto.ts               # 加密工具
│   ├── types/                      # TypeScript 类型定义
│   │   ├── record.ts               # 记录相关类型
│   │   ├── user.ts                 # 用户类型
│   │   ├── share.ts                # 共享账本类型
│   │   ├── project.ts              # 项目账本类型
│   │   └── voice.ts                # 语音模板类型
│   ├── constants/                  # 常量定义
│   │   ├── category.ts             # 默认分类配置
│   │   ├── keyword-map.ts          # 关键词映射表
│   │   └── enum.ts                 # 枚举常量 (集合名/分页大小)
│   └── styles/                     # 全局样式
│       ├── variables.scss          # SCSS 变量
│       ├── mixins.scss             # 样式混入
│       └── theme.scss              # 主题配置
│
├── cloudfunctions/                 # 云函数 (9个)
│   ├── user_login/                 # 用户登录/注册
│   ├── record_add/                 # 添加记录
│   ├── record_update/              # 更新记录
│   ├── record_delete/              # 删除记录
│   ├── record_list/                # 记录列表 (分页/筛选)
│   ├── record_getById/             # 获取记录详情
│   ├── record_getStats/            # 统计数据 (分类/日维度)
│   ├── category_manage/            # 分类管理 (多action)
│   ├── category_getById/           # 获取分类详情
│   ├── common/                     # 共享模块
│   │   ├── errors.ts               # 错误码定义与响应构造
│   │   ├── validators.ts           # 参数校验工具
│   │   └── types.ts                # 公共类型定义
│   └── database_security_rules.json # 数据库安全规则
│
├── reports/                        # 报告文档
│   └── code-review-phase1.md       # Phase 1 代码审查报告
│
├── docs/                           # 项目文档
│   ├── requirements.md             # 产品需求文档 V2.0
│   ├── api.md                      # API 接口文档
│   └── architecture.md             # 架构设计文档
│
├── package.json                    # 项目配置 (含 Jest 配置)
├── tsconfig.json                   # TypeScript 配置 (含路径别名)
├── project.config.json             # 微信小程序项目配置
├── jest.setup.js                   # Jest 测试环境配置
└── gulpfile.js                     # SCSS 编译配置
```

## 环境要求

- **微信开发者工具**：稳定版（推荐最新版）
- **Node.js**：>= 16.x
- **npm**：>= 8.x
- **微信小程序 AppID**：需要在 [微信公众平台](https://mp.weixin.qq.com/) 注册获取

## 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd rmb
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置 AppID

编辑 `project.config.json`，填入你的微信小程序 AppID：

```json
{
  "appid": "你的AppID"
}
```

### 4. 开通云开发环境

1. 打开微信开发者工具，加载项目
2. 点击工具栏「云开发」按钮
3. 创建云开发环境（建议命名为 `rmb-dev`）
4. 记录环境 ID，后续部署需要使用

### 5. 初始化数据库

在云开发控制台中创建以下集合（9个）：

| 集合名 | 说明 |
|--------|------|
| `users` | 用户信息 |
| `personal_records` | 个人记账记录 |
| `categories` | 分类（含系统默认分类） |
| `share_books` | 共享账本 |
| `share_records` | 共享记账记录 |
| `settlements` | 结算记录 |
| `project_books` | 项目账本 |
| `project_records` | 项目记账记录 |
| `voice_templates` | 语音记账模板 |

数据库安全规则请参考 [cloudfunctions/database_security_rules.json](cloudfunctions/database_security_rules.json)。

### 6. 部署云函数

在微信开发者工具中，右键点击 `cloudfunctions` 目录下的每个云函数文件夹，选择「上传并部署：云端安装依赖」。

按以下顺序部署：

```
user_login → record_add → record_update → record_delete →
record_list → record_getById → record_getStats →
category_manage → category_getById
```

### 7. 配置语音识别插件

在 `app.json` 中已配置微信同声传译插件。如需使用语音记账功能，需要在微信公众平台「设置 → 第三方设置 → 插件管理」中添加插件：

- **插件 AppID**：`wx069ba97219f66d99`
- **插件版本**：0.3.5

### 8. 编译运行

使用微信开发者工具打开项目，点击「编译」即可在模拟器中预览。

## 开发指南

### 路径别名

项目配置了以下 TypeScript 路径别名，方便模块引用：

| 别名 | 实际路径 |
|------|---------|
| `@/*` | `miniprogram/*` |
| `@services/*` | `miniprogram/services/*` |
| `@utils/*` | `miniprogram/utils/*` |
| `@dao/*` | `miniprogram/dao/*` |
| `@types/*` | `miniprogram/types/*` |
| `@constants/*` | `miniprogram/constants/*` |

### 代码架构

项目采用**分层架构**设计：

```
页面 (Pages) → 服务层 (Services) → 数据访问层 (DAO) → 云数据库
                                                    ↘ 云函数
```

- **Pages**：页面逻辑，处理 UI 交互，调用 Service 层
- **Services**：业务逻辑层，封装核心业务规则，协调 DAO 层
- **DAO**：数据访问层，继承 `BaseDAO<T>` 泛型基类，提供 CRUD、分页、事务等操作
- **Utils**：工具函数，提供日期处理、数字转换、NLP 解析等基础能力
- **Cloud Functions**：云函数，处理敏感操作和复杂查询，通过 OPENID 自动鉴权

### SCSS 编译

项目使用 SCSS 编写样式，通过 gulp 编译为 WXSS：

```bash
# 单次编译
npm run scss

# 监听文件变化自动编译
npm run scss:watch
```

## 测试

### 运行测试

```bash
# 运行全部测试（含覆盖率）
npm test

# 监听模式
npm run test:watch
```

### 测试覆盖

项目配置了 80% 的全局覆盖率阈值，测试范围包括：

- `miniprogram/utils/**/*.ts` — 工具函数
- `miniprogram/dao/**/*.ts` — 数据访问层
- `miniprogram/services/**/*.ts` — 业务服务层
- `cloudfunctions/common/**/*.ts` — 云函数公共模块

当前测试状态：**13 个测试套件，329 个测试用例，全部通过**。

### 代码质量检查

```bash
# TypeScript 类型检查
npm run typecheck

# ESLint 代码规范检查
npm run lint
```

## 开发进度

| 阶段 | 状态 | 说明 |
|------|------|------|
| Phase 1：基础搭建 | ✅ 已完成 | 项目框架、BaseDAO、用户认证、类型定义 |
| Phase 2：个人记账核心 | ✅ 已完成 | 增删改查、统计图表、分类管理、语音解析 |
| Phase 3：共享账本 | 🔄 开发中 | DAO/Service 层已完成，页面待完善 |
| Phase 4：项目账本 | 📋 待开发 | 数据模型已设计 |
| Phase 5：集成增强 | 📋 待开发 | 预算管理、数据导出、云备份 |
| Phase 6：测试上线 | 📋 待开发 | 全面测试、性能优化、提交审核 |

详细的开发计划请参考 [开发计划.md](开发计划.md)。

## API 文档

云函数接口的详细说明请参考 [docs/api.md](docs/api.md)。

架构设计详情请参考 [docs/architecture.md](docs/architecture.md)。

## 版本管理

采用 Git Flow 工作流：

| 分支 | 用途 |
|------|------|
| `main` | 稳定发布分支 |
| `develop` | 开发集成分支 |
| `feature/*` | 功能开发分支 |
| `hotfix/*` | 紧急修复分支 |

## 许可证

私有项目，未授权禁止使用。
