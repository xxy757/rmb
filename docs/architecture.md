# 架构设计文档

## 一、系统整体架构

### 1.1 架构总览

```
┌──────────────────────────────────────────────────────────────────┐
│                        微信小程序客户端                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐ │
│  │  Pages    │  │Components│  │ Services │  │    Utils         │ │
│  │ (32页面)  │→ │  (6组件)  │→ │ (5服务)   │→ │ (6工具模块)      │ │
│  └──────────┘  └──────────┘  └────┬─────┘  └──────────────────┘ │
│                                    │                             │
│                              ┌─────▼─────┐                      │
│                              │   DAO层    │                      │
│                              │ (7个DAO)   │                      │
│                              └─────┬─────┘                      │
│                                    │ wx.cloud API                │
└────────────────────────────────────┼────────────────────────────┘
                                     │
┌────────────────────────────────────┼────────────────────────────┐
│              微信云开发 (CloudBase) │                            │
│  ┌──────────────┐  ┌───────────────▼────────────┐               │
│  │   云数据库    │  │        云函数 (9个)         │               │
│  │  (9个集合)    │  │  ┌────────┐ ┌──────────┐   │               │
│  │              │  │  │记录CRUD│ │分类管理   │   │               │
│  │ users        │  │  │用户登录│ │统计聚合   │   │               │
│  │ records      │  │  └────────┘ └──────────┘   │               │
│  │ categories   │  │         common/             │               │
│  │ share_*      │  │  (errors/validators/types)  │               │
│  │ project_*    │  └────────────────────────────┘               │
│  │ templates    │                                              │
│  └──────────────┘  ┌────────────────────────────┐               │
│                    │        云存储               │               │
│                    │  (附件/图片/导出文件)        │               │
│                    └────────────────────────────┘               │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 数据流

```
用户操作 → Page → Service → DAO → wx.cloud.callFunction → 云函数 → 云数据库
                                                       ↘ wx.cloud.database → 客户端直连数据库
```

**两种数据访问路径**：

1. **客户端直连**：DAO 层通过 `wx.cloud.database()` 直接读写云数据库，适用于简单的 CRUD 操作。数据安全由数据库安全规则保障。
2. **云函数中转**：通过 `wx.cloud.callFunction()` 调用云函数处理复杂逻辑（统计聚合、批量操作、权限校验），云函数拥有管理员权限。

---

## 二、分层架构详解

### 2.1 页面层 (Pages)

32 个页面分为 9 个功能模块：

| 模块 | 页面数 | 路径前缀 | 功能 |
|------|--------|----------|------|
| 首页 | 1 | `pages/index/` | 记账概览、本月收支 |
| 登录 | 1 | `pages/login/` | 微信授权登录 |
| 记账 | 4 | `pages/record/` | 添加/编辑/列表/详情 |
| 统计 | 3 | `pages/stats/` | 总览/趋势/分类统计 |
| 预算 | 2 | `pages/budget/` | 预算列表/设置 |
| 分类 | 2 | `pages/category/` | 分类列表/编辑 |
| 共享账本 | 6 | `pages/share/` | 列表/详情/记账/待确认/结算/成员 |
| 项目账本 | 6 | `pages/project/` | 列表/仪表盘/记账/对账单/设置/归档 |
| 语音记账 | 2 | `pages/voice/` | 主页/模板管理 |
| 设置 | 4 | `pages/settings/` | 首页/导出/备份/隐私 |
| 个人中心 | 1 | `pages/profile/` | 个人信息管理 |

**页面职责**：
- 处理用户交互事件
- 管理页面级状态（`data`）
- 调用 Service 层获取/提交数据
- 处理加载态、空态、错误态

### 2.2 组件层 (Components)

6 个自定义公共组件：

| 组件 | 路径 | 功能 |
|------|------|------|
| `amount-input` | `components/amount-input/` | 金额输入，支持数字键盘 |
| `category-picker` | `components/category-picker/` | 分类选择器，收入/支出切换 |
| `confirm-dialog` | `components/confirm-dialog/` | 通用确认对话框 |
| `empty-state` | `components/empty-state/` | 空数据占位提示 |
| `loading` | `components/loading/` | 加载状态指示器 |
| `record-card` | `components/record-card/` | 记账记录卡片展示 |

### 2.3 服务层 (Services)

5 个业务服务，采用单例模式导出：

```
authService     → 认证（登录/注册/会话管理）
recordService   → 记账（增删改查/统计）
categoryService → 分类（CRUD/排序/默认分类初始化）
shareService    → 共享账本（创建/加入/记账/结算）
voiceService    → 语音（NLP解析/模板管理）
```

**服务层职责**：
- 封装业务规则（输入校验、数据转换、权限检查）
- 协调多个 DAO 完成复杂操作
- 处理错误并向上层抛出业务异常
- 缓存管理（如用户信息本地缓存）

**单例模式**：

```typescript
class RecordService {
  private recordDAO = new RecordDAO()
  async addRecord(params: IRecordAddParams): Promise<string> {
    // 业务校验
    // 调用 DAO
    // 返回结果
  }
}
export const recordService = new RecordService()
```

### 2.4 数据访问层 (DAO)

7 个 DAO 类，基于 `BaseDAO<T>` 泛型基类：

```
BaseDAO<T>          → 泛型基类 (CRUD/分页/事务)
  ├─ RecordDAO      → 个人记录 (复杂查询/统计聚合)
  ├─ CategoryDAO    → 分类 (用户+系统分类联合查询)
  ├─ UserDAO        → 用户信息
  ├─ TemplateDAO    → 语音模板
  ├─ ShareBookDAO   → 共享账本
  ├─ ShareRecordDAO → 共享记录
  └─ SettlementDAO  → 结算记录
```

**BaseDAO 提供的能力**：

| 方法 | 功能 |
|------|------|
| `findById(id)` | 按 ID 查找，不存在返回 null |
| `add(data)` | 添加记录，自动注入 createTime/updateTime |
| `update(id, data)` | 更新记录，自动更新 updateTime |
| `remove(id)` | 删除记录 |
| `list({where, page, pageSize, orderBy, order})` | 分页查询 |
| `count(where)` | 计数 |
| `exists(where)` | 判断是否存在 |
| `batchAdd(records)` | 批量添加 |
| `runTransaction(fn)` | 事务执行 |
| `assertOwnership(record, userId)` | 归属权断言 |

**RecordDAO 的复杂查询**：

`listByUser` 方法构建动态 where 条件，支持：
- 日期范围筛选（`startDate` + `endDate`）
- 月份筛选（`month`）
- 分类筛选（`categoryId`）
- 类型筛选（`type`）
- 关键词搜索（`keyword`，正则匹配 note 字段）

`getStatsByUser` 方法采用分批查询策略：
- 云数据库单次查询上限 100 条
- 通过 while 循环分批获取所有记录
- 在内存中计算收入/支出总额、分类汇总、日汇总

### 2.5 工具层 (Utils)

6 个工具模块：

| 模块 | 功能 | 关键函数 |
|------|------|---------|
| `date.ts` | 日期处理 | `formatDate`, `parseRelativeDate`, `getRelativeTimeLabel`, `getMonthRange` |
| `number.ts` | 数字处理 | `chineseToNumber`, `formatAmount`, `formatAmountChinese`, `extractAmountFromText` |
| `nlp-parser.ts` | NLP 解析 | 语音/文字输入的结构化解析 |
| `validator.ts` | 数据校验 | `isValidAmount`, `isValidRecordType`, `isValidDate`, `sanitizeString` |
| `storage.ts` | 本地存储 | `wx.setStorageSync` 的封装 |
| `crypto.ts` | 加密 | AES 加密/解密 |

**中文数字转换** (`number.ts`)：

支持以下转换：
- 基础数字：`三` → 3, `五` → 5
- 复合数字：`三十五` → 35, `一百二` → 120
- 大数字：`一万两千三百` → 12300
- 混合格式：`12.5元` → 12.5
- 财务大写：35 → `叁拾伍元整`

**相对日期解析** (`date.ts`)：

支持以下格式：
- 相对日期：`今天`、`昨天`、`前天`
- 完整日期：`2026年6月10号`、`2026年6月10日`
- 月日：`6月10号`（默认当年）

**NLP 解析器** (`nlp-parser.ts`)：

解析流程：
1. 提取金额（支持中文数字和阿拉伯数字）
2. 判断收支类型（关键词匹配）
3. 匹配分类（遍历关键词映射表）
4. 提取日期（相对日期 + 绝对日期）
5. 提取账户（微信/支付宝/现金/银行卡）
6. 剩余文字作为备注
7. 计算置信度

---

## 三、云函数架构

### 3.1 云函数清单

| 云函数 | 文件 | 功能 |
|--------|------|------|
| `user_login` | `cloudfunctions/user_login/index.js` | 登录/注册，自动创建用户 |
| `record_add` | `cloudfunctions/record_add/index.js` | 添加记录，参数校验 |
| `record_update` | `cloudfunctions/record_update/index.js` | 更新记录，白名单更新 |
| `record_delete` | `cloudfunctions/record_delete/index.js` | 删除记录，归属校验 |
| `record_list` | `cloudfunctions/record_list/index.js` | 分页查询，多维度筛选 |
| `record_getById` | `cloudfunctions/record_getById/index.js` | 获取详情，权限校验 |
| `record_getStats` | `cloudfunctions/record_getStats/index.js` | 统计聚合，分批查询 |
| `category_manage` | `cloudfunctions/category_manage/index.js` | 分类多操作（list/add/update/delete/sort） |
| `category_getById` | `cloudfunctions/category_getById/index.js` | 分类详情 |

### 3.2 公共模块

```
cloudfunctions/common/
├── errors.ts       # AppError 类、ErrorCode 常量、响应构造函数
├── validators.ts   # 通用校验函数（必填/金额/枚举/日期/分页/字符串）
└── types.ts        # 公共类型（IApiResponse/ICloudContext/IPageParams/IPageResult）
```

### 3.3 云函数统一结构

每个云函数遵循统一模式：

```javascript
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  // 参数校验
  if (!requiredParam) {
    return { code: 1001, message: '参数不能为空', data: null, timestamp: Date.now() }
  }

  try {
    // 业务逻辑 + 权限校验
    const result = await doSomething(event, OPENID)
    return { code: 0, message: 'success', data: result, timestamp: Date.now() }
  } catch (e) {
    return { code: 5001, message: '操作失败', data: null, timestamp: Date.now() }
  }
}
```

**关键设计决策**：
- **环境自动识别**：`cloud.DYNAMIC_CURRENT_ENV` 自动匹配当前云环境
- **OPENID 鉴权**：通过 `cloud.getWXContext()` 获取用户身份，无需前端传参
- **白名单更新**：`record_update` 和 `category_manage(update)` 只允许更新预定义的字段
- **归属校验**：所有修改/删除操作先查询记录并比对 userId

---

## 四、数据库设计

### 4.1 集合关系图

```
users (用户)
  │
  ├── 1:N ──→ personal_records (个人记录)
  ├── 1:N ──→ categories (分类)
  │                └── userId: 'system' → 系统默认分类
  ├── 1:N ──→ voice_templates (语音模板)
  │
  ├── N:M ──→ share_books (共享账本)
  │              └── members: [{userId, role, joinTime}]
  │                    │
  │                    ├── 1:N ──→ share_records (共享记录)
  │                    │              └── status: pending → confirmed → disputed
  │                    └── 1:N ──→ settlements (结算)
  │
  └── N:M ──→ project_books (项目账本)
                 └── members: [{userId, role}]
                       └── 1:N ──→ project_records (项目记录)
```

### 4.2 集合详情

**users** — 用户信息

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 系统生成 |
| openid | string | 微信 OPENID（唯一标识） |
| nickname | string | 昵称 |
| avatar | string | 头像 URL |
| gender | number | 性别 |
| settings | object | 用户设置（主题/货币/离线模式/预算提醒） |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**personal_records** — 个人记录

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 系统生成 |
| userId | string | 所属用户 OPENID |
| type | string | `income` / `expense` |
| amount | number | 金额（两位小数） |
| categoryId | string | 分类 ID |
| categoryName | string | 分类名称（冗余） |
| categoryIcon | string | 分类图标（冗余） |
| account | string | 支付账户 |
| date | string | 日期 `YYYY-MM-DD` |
| note | string | 备注 |
| tags | string[] | 标签 |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**categories** — 分类

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 系统生成 |
| userId | string | 用户 OPENID 或 `'system'` |
| name | string | 分类名称 |
| icon | string | 图标标识 |
| type | string | `income` / `expense` |
| scope | string | `personal` / `share` / `project` |
| isDefault | boolean | 是否系统默认分类 |
| sortOrder | number | 排序值（升序） |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**share_books** — 共享账本

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 系统生成 |
| name | string | 账本名称 |
| cover | string | 封面 URL |
| createBy | string | 创建者 OPENID |
| members | array | `[{userId, role, joinTime}]` |
| inviteCode | string | 6 位邀请码 |
| settleCycle | string | 结算周期 |
| createTime | date | 创建时间 |

**share_records** — 共享记录

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 系统生成 |
| bookId | string | 所属账本 ID |
| userId | string | 记账人 |
| type | string | `income` / `expense` |
| amount | number | 金额 |
| categoryId | string | 分类 ID |
| isCommon | boolean | 是否共同支出 |
| shareMode | string | `average` / `ratio` / `fixed` |
| shareDetails | array | `[{userId, amount}]` |
| status | string | `pending` / `confirmed` / `disputed` |
| confirmations | array | `[{userId, status, time}]` |
| date | string | 日期 |
| note | string | 备注 |
| createTime | date | 创建时间 |

**settlements** — 结算记录

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 系统生成 |
| bookId | string | 所属账本 ID |
| period | string | 结算周期 `YYYY-MM` |
| items | array | `[{fromUserId, toUserId, amount}]` |
| status | string | `pending` / `partially_paid` / `paid` |
| createTime | date | 创建时间 |

**voice_templates** — 语音模板

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 系统生成 |
| userId | string | 所属用户 |
| phrase | string | 原始短语 |
| parsed | object | 解析结果 |
| useCount | number | 使用次数 |
| updateTime | date | 更新时间 |

### 4.3 数据冗余策略

`personal_records` 中的 `categoryName` 和 `categoryIcon` 是冗余字段。这是为了：
- 减少列表展示时的关联查询
- 防止分类修改后历史记录展示异常
- 提升列表加载性能

---

## 五、安全设计

### 5.1 认证与鉴权

```
前端                        云端
  │                           │
  │  wx.cloud.callFunction   │
  │ ───────────────────────→ │
  │                           │  cloud.getWXContext().OPENID
  │                           │  自动获取用户身份
  │                           │
  │  wx.cloud.database()     │
  │ ───────────────────────→ │
  │                           │  数据库安全规则校验
  │                           │  auth.openid == doc.userId
```

- **云函数鉴权**：每个云函数通过 `OPENID` 识别用户身份
- **数据库安全规则**：在 JSON 规则文件中声明式定义读写权限
- **前端无 token**：微信云开发自动处理鉴权，无需手动管理 token

### 5.2 数据隔离

| 维度 | 策略 |
|------|------|
| 个人记录 | `userId` 字段匹配 OPENID |
| 分类 | `userId` 匹配 OPENID 或 `system` |
| 共享账本 | `members` 数组包含当前用户 |
| 项目账本 | `members` 数组包含当前用户 |
| 语音模板 | `userId` 字段匹配 OPENID |

### 5.3 输入校验

**云函数层面**：
- 必填参数检查
- 类型校验（`typeof amount === 'number'`）
- 值域校验（`amount > 0 && isFinite(amount)`）
- 字符串截断（`note.trim().substring(0, 500)`）
- 正则转义（`keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`）

**前端 Service 层面**：
- `validator.ts` 提供通用校验函数
- 业务规则前置校验（如默认分类不可修改）

---

## 六、测试架构

### 6.1 测试配置

```json
{
  "preset": "ts-jest",
  "testEnvironment": "node",
  "setupFiles": ["<rootDir>/jest.setup.js"],
  "coverageThreshold": {
    "global": {
      "branches": 80,
      "functions": 80,
      "lines": 80,
      "statements": 80
    }
  }
}
```

### 6.2 Mock 策略

**全局 Mock** (`jest.setup.js`)：

模拟微信小程序环境：
- `wx.cloud.database()` → 返回 Mock 数据库对象
- `wx.cloud.callFunction()` → 返回 Mock 云函数结果
- `wx.setStorageSync()` / `wx.getStorageSync()` → 内存存储
- `db.command` → 提供 `gte`、`lte`、`and`、`in`、`RegExp` 等链式调用

**模块级 Mock** (`jest.mock()`)：

DAO 层测试通过 `jest.mock()` 替换 `wx.cloud.database()` 的返回值：
- 在 factory 函数内创建 Map 作为数据存储
- 导出 `__store` 引用供测试用例访问
- 使用 `require()` 模式解决 jest.mock 提升问题

### 6.3 测试覆盖

13 个测试套件，329 个测试用例：

| 测试套件 | 测试对象 | 重点关注 |
|---------|---------|---------|
| `date.test.ts` | 日期工具 | 相对日期解析、日期格式化、时间标签 |
| `number.test.ts` | 数字工具 | 中文数字转换（含边界情况如"一百二"→120） |
| `validator.test.ts` | 数据校验 | 参数校验边界值 |
| `nlp-parser.test.ts` | NLP 解析器 | 金额提取、分类匹配、日期提取 |
| `base.test.ts` | BaseDAO | CRUD、分页、事务、存在性检查 |
| `record-dao.test.ts` | RecordDAO | 复杂查询条件构建 |
| `category-dao.test.ts` | CategoryDAO | 用户+系统分类联合查询 |
| `share-dao.test.ts` | ShareDAO | 成员权限查询 |
| `template-dao.test.ts` | TemplateDAO | 使用计数递增 |
| `record.test.ts` | RecordService | 业务逻辑校验 |
| `category.test.ts` | CategoryService | 默认分类保护 |
| `share.test.ts` | ShareService | 结算算法 |
| `voice.test.ts` | VoiceService | 模板管理 |

---

## 七、设计决策记录

### 7.1 为什么选择 DAO 模式？

- **抽象数据访问**：未来如需从云数据库迁移到 MySQL，只需替换 DAO 实现
- **统一错误处理**：`BaseDAO.assertOwnership()` 提供统一的权限校验
- **自动时间戳**：`add()` 和 `update()` 自动注入 createTime/updateTime

### 7.2 为什么使用冗余字段？

`personal_records` 中冗余存储 `categoryName` 和 `categoryIcon`：
- 云数据库不支持 JOIN 查询
- 列表展示需要分类信息，避免 N+1 查询
- 分类改名后历史记录保持原始信息

### 7.3 为什么 record_getStats 使用分批查询？

- 云数据库单次查询最多返回 100 条记录
- 统计需要获取时间范围内所有记录
- 通过 while 循环分批获取后在内存中聚合计算

### 7.4 为什么 category_manage 使用多 action 模式？

- 减少云函数数量，降低管理复杂度
- 分类操作逻辑相似（都需要权限校验）
- 通过 `action` 参数区分操作类型，共用鉴权和错误处理逻辑

---

## 八、待完善事项

| 事项 | 说明 | 优先级 |
|------|------|--------|
| 项目账本云函数 | 尚未实现 project_* 系列云函数 | 高 |
| 共享账本云函数 | 尚未实现 share_* 系列云函数 | 高 |
| 24小时自动确认 | 需配置云函数定时触发器 | 中 |
| 离线模式 | 本地优先存储 + 联网同步 | 中 |
| 数据导出 | CSV/Excel 导出功能 | 中 |
| 对账单生成 | PDF/Excel 对账单 | 低 |
