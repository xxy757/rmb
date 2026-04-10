# RMB 记账本 - Phase 1 代码审查报告

> **审查日期**: 2026-04-07
> **审查范围**: miniprogram/ 全部 TS 源码、cloudfunctions/common/、项目配置文件
> **审查人**: Code Review Agent

---

## 一、总体评价

### 整体代码质量评分: 72 / 100

| 维度 | 得分 | 说明 |
|------|------|------|
| 架构设计 | 80 | 分层清晰（DAO -> Service -> Page），职责划分合理 |
| 类型安全 | 70 | 有类型定义但存在 `any` 泛滥、类型重复定义问题 |
| 安全性 | 55 | 加密密钥硬编码、DAO 层缺少鉴权、输入验证不完整 |
| 错误处理 | 65 | 基本覆盖但不够一致，缺少统一错误处理机制 |
| 代码规范 | 75 | 命名规范、结构清晰，但有死代码和重复代码 |
| 可维护性 | 80 | 模块化程度高，依赖注入清晰 |

---

## 二、问题汇总

> 统计: 严重 7 个 / 警告 12 个 / 建议 14 个

---

## 三、严重问题 (CRITICAL)

### C-01. 加密密钥硬编码在源码中

- **文件**: `miniprogram/utils/crypto.ts` (第 1 行)
- **风险等级**: 严重
- **描述**: AES 加密密钥 `RMB_MINIAPP_AES_KEY` 直接硬编码在源代码中。小程序源码可被反编译，攻击者可提取密钥后解密所有敏感数据。
- **影响**: 所有使用该密钥加密的数据（可能包含用户隐私、财务数据）均面临泄露风险。
- **修复建议**:
  1. 密钥应通过云函数动态获取，不存储在小程序端
  2. 或使用微信云开发的安全规则 + 服务端加密，敏感数据不应在小程序端加解密
  3. 如果确实需要端侧加密，密钥应通过安全通道从服务端获取并缓存到内存（不持久化）

```typescript
// 当前（危险）
const CRYPTO_KEY = 'RMB_MINIAPP_AES_KEY'

// 建议：从云函数获取
async function getSecretKey(): Promise<string> {
  const { result } = await wx.cloud.callFunction({ name: 'getCryptoKey' })
  return (result as any).data.key
}
```

---

### C-02. DAO 层缺少统一的用户鉴权机制

- **文件**: `miniprogram/dao/base.ts` (全文)
- **风险等级**: 严重
- **描述**: `BaseDAO` 的 `findById`、`update`、`remove` 方法仅接收 ID 参数，没有任何用户身份校验。任何知道记录 ID 的调用者都可以读取、修改或删除不属于自己的数据。
- **影响**: 存在横向越权访问风险（IDOR），用户 A 可以操作用户 B 的数据。
- **修复建议**:
  1. 在 `BaseDAO` 的 `update`/`remove` 方法中增加 `userId` 参数，查询时强制附加 `userId` 条件
  2. 或者引入云函数安全规则，在服务端统一校验权限
  3. 对于共享账本场景，需额外校验成员关系

```typescript
// base.ts - 建议修改
async update(id: string, data: Partial<T>, userId?: string): Promise<boolean> {
  if (userId) {
    const existing = await this.findById(id)
    if (!existing || (existing as any).userId !== userId) {
      throw new Error('无权操作此数据')
    }
  }
  // ... 原有逻辑
}
```

---

### C-03. 邀请码生成使用 Math.random() 存在碰撞和可预测风险

- **文件**: `miniprogram/services/share.ts` (第 4-11 行)
- **风险等级**: 严重
- **描述**:
  1. `Math.random()` 不是密码学安全的随机数生成器，其输出可被预测
  2. 6 位邀请码仅有约 32^6 ≈ 10 亿种可能，且未检查碰撞，在用户量增长后碰撞概率显著增加
- **影响**: 攻击者可预测邀请码加入不属于自己的共享账本，导致数据泄露。
- **修复建议**:
  1. 使用 `crypto.getRandomValues()` 生成密码学安全的随机邀请码
  2. 增加邀请码长度至 8 位以上
  3. 生成后检查数据库是否已存在相同邀请码，若存在则重新生成

```typescript
function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const array = new Uint8Array(8)
  crypto.getRandomValues(array)
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars[array[i] % chars.length]
  }
  return code
}
```

---

### C-04. keyword 搜索存在正则注入风险

- **文件**: `miniprogram/dao/record-dao.ts` (第 35-38 行)
- **风险等级**: 严重
- **描述**: 用户输入的 `keyword` 直接用于构建 `RegExp` 查询，未做任何转义。恶意用户可构造特殊正则表达式导致 ReDoS（正则表达式拒绝服务）攻击。
- **影响**: 可能导致数据库查询超时，影响服务可用性。
- **修复建议**:

```typescript
// 添加转义函数
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// 使用转义后的 keyword
if (params.keyword) {
  where.note = this.db.command.RegExp({
    regexp: escapeRegExp(params.keyword),
    options: 'i',
  })
}
```

---

### C-05. 云函数安全规则未配置

- **文件**: `project.config.json`、`miniprogram/app.json`
- **风险等级**: 严重
- **描述**: 项目使用了云开发数据库，但未发现任何数据库安全规则配置文件（如 `database/jsondb/security-rules/` 目录）。默认情况下，云开发数据库可能允许所有认证用户读写所有数据。
- **影响**: 数据库中的所有集合可能对所有已登录用户开放读写，存在严重的数据泄露和篡改风险。
- **修复建议**:
  1. 在云开发控制台配置每个集合的安全规则
  2. 用户表 `users` 仅允许用户读写自己的记录
  3. 个人记录 `personal_records` 仅允许记录所有者读写
  4. 共享账本相关集合需校验成员关系

---

### C-06. `getStatsByUser` 和 `getProjectStats` 全量加载存在性能和安全隐患

- **文件**: `miniprogram/dao/record-dao.ts` (第 64 行)、`miniprogram/dao/project-dao.ts` (第 71 行)
- **风险等级**: 严重
- **描述**: 统计方法使用 `.get()` 一次性拉取所有记录进行内存计算。云开发 `.get()` 默认限制 20 条，最多返回 100 条。如果记录超过 100 条，统计结果将不准确（静默截断，不报错）。
- **影响**:
  1. 数据量增长后统计结果错误但无任何提示
  2. 大量数据传输可能导致性能问题
- **修复建议**:
  1. 使用云开发的聚合管道 `aggregate` 进行服务端统计
  2. 或在云函数中执行统计计算
  3. 如果必须客户端计算，使用分页遍历所有数据

```typescript
// 使用聚合管道示例
async getStatsByUser(userId: string, startDate: string, endDate: string) {
  const res = await this.collection
    .where({ userId, date: this.db.command.gte(startDate).and(this.db.command.lte(endDate)) })
    .aggregate()
    .group({ _id: '$type', total: $.sum('$amount') })
    .end()
  // ...
}
```

---

### C-07. `category-dao.ts` 使用 `require()` 同步加载，TypeScript 不安全

- **文件**: `miniprogram/dao/category-dao.ts` (第 44 行)
- **风险等级**: 严重
- **描述**: `initDefaultCategories` 方法中使用 `require('../constants/category')` 动态加载模块，绕过了 TypeScript 的类型检查和模块系统。
- **影响**:
  1. 丧失类型安全，`require` 返回 `any`
  2. 与项目其他地方的 `import` 风格不一致
  3. 可能导致循环依赖问题
- **修复建议**: 改为顶层 `import` 导入。

```typescript
// 顶部添加 import
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } from '../constants/category'

// initDefaultCategories 方法中删除 require 行
async initDefaultCategories(userId: string): Promise<void> {
  const allCategories = [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES]
  // ...
}
```

---

## 四、警告问题 (WARNING)

### W-01. `simpleHash` 函数安全性不足

- **文件**: `miniprogram/utils/crypto.ts` (第 74-82 行)
- **描述**: `simpleHash` 使用 DJB2 变体哈希算法，碰撞率高，不可用于安全场景（如密码存储、数据完整性校验）。
- **修复建议**: 如需哈希，使用 Web Crypto API 的 SHA-256。如仅用于调试/标识，添加注释说明不可用于安全场景。

---

### W-02. `ErrorCode` 在 `constants/enum.ts` 和 `cloudfunctions/common/errors.ts` 中重复定义

- **文件**: `miniprogram/constants/enum.ts` (第 1-12 行)、`cloudfunctions/common/errors.ts` (第 11-22 行)
- **描述**: 同一套错误码以 `enum` 和 `const object` 两种形式分别定义在前端和云函数中，维护时容易不同步。
- **修复建议**: 提取到共享模块（如 `common/constants.ts`），前后端和云函数共同引用。

---

### W-03. `IApiResponse` 在 `types/index.ts` 和 `cloudfunctions/common/types.ts` 中重复定义

- **文件**: `miniprogram/types/index.ts` (第 54-59 行)、`cloudfunctions/common/types.ts` (第 1-6 行)
- **描述**: 接口定义重复，后续修改可能遗漏一处。
- **修复建议**: 统一到共享类型包。

---

### W-04. `RecordType`/`AccountType`/`ShareMode` 等类型重复定义

- **文件**: `miniprogram/types/record.ts` (type alias)、`miniprogram/constants/enum.ts` (enum)
- **描述**: `RecordType`、`AccountType`、`ShareMode`、`ProjectStatus`、`RecordStatus`、`SettlementStatus` 同时以 TypeScript `type` 别名和 `enum` 形式定义。TypeScript 枚举在编译后产生额外代码，且两套定义容易不一致。
- **修复建议**: 选择一种方式统一。推荐使用 `const enum` 或纯 `type` 联合类型 + 常量对象，删除另一套。

---

### W-05. `voiceService.parseText` 使用 `require()` 而非 `import`

- **文件**: `miniprogram/services/voice.ts` (第 6 行)
- **描述**: `const { parseInput } = require('../utils/nlp-parser')` 绕过了 TypeScript 类型系统。
- **修复建议**: 改为顶层 `import { parseInput } from '../utils/nlp-parser'`。

---

### W-06. `extractAmountFromText` 和 NLP 解析器中 `extractAmount` 功能重复

- **文件**: `miniprogram/utils/number.ts` (第 115-134 行)、`miniprogram/utils/nlp-parser.ts` (第 20-37 行)
- **描述**: 两个文件各自实现了金额提取逻辑，规则不完全一致，可能导致同一文本在不同场景下提取出不同金额。
- **修复建议**: 统一到 `number.ts` 中的 `extractAmountFromText`，`nlp-parser.ts` 调用统一函数。

---

### W-07. `keyword-map.ts` 中 `TYPE_KEYWORD_MAP` 存在重复关键词

- **文件**: `miniprogram/constants/keyword-map.ts` (第 28 行)
- **描述**: `expenseKeywords` 数组中 `'买了'` 出现了两次。
- **修复建议**: 去重。

```typescript
expenseKeywords: ['花', '付', '支出', '买了', '消费', '花费', '给了', '块', '元', '买', '充', '充值', '交', '刷'],
```

---

### W-08. `category-dao.ts` 的 `updateSortOrder` 方法未校验分类归属

- **文件**: `miniprogram/dao/category-dao.ts` (第 60-64 行)
- **描述**: `updateSortOrder` 方法接收 `userId` 参数但未使用，不校验传入的 `categoryIds` 是否属于该用户。恶意用户可修改其他用户的分类排序。
- **修复建议**: 在更新前校验每个 categoryId 对应的记录属于当前用户。

---

### W-09. `share-dao.ts` 的 `ShareRecordDAO.listByBook` 未校验用户是否为账本成员

- **文件**: `miniprogram/dao/share-dao.ts` (第 47-69 行)
- **描述**: `listByBook` 方法仅接收 `bookId`，不校验调用者是否为该账本成员。任何人只要知道 `bookId` 就可以查看共享账本的所有记录。
- **修复建议**: 在 Service 层调用前增加成员关系校验（当前 `ShareService.addRecord` 已有校验，但 `listByBook` 没有对应的 Service 方法暴露列表查询的鉴权）。

---

### W-10. `AuthService.login` 未验证云函数返回数据的完整性

- **文件**: `miniprogram/services/auth.ts` (第 10-32 行)
- **描述**: 云函数返回 `result.data` 直接解构使用，未校验 `userId`、`token`、`isNew` 等字段是否存在和类型是否正确。
- **修复建议**: 添加返回值校验，使用类型断言前先检查字段存在性。

---

### W-11. `app.ts` 中 `globalData.store` 使用 `any` 类型

- **文件**: `miniprogram/app.ts` (第 9 行)
- **描述**: `store: {} as Record<string, any>` 使用了完全无类型的对象，丧失了类型安全。
- **修复建议**: 定义具体的 store 接口类型。

---

### W-12. `index.ts` 页面大量使用 `as any` 类型断言

- **文件**: `miniprogram/pages/index/index.ts` (第 48、73 行)、`miniprogram/pages/login/login.ts` (第 25 行)
- **描述**: 云函数返回值全部使用 `as any` 断言，绕过了类型检查。
- **修复建议**: 为云函数返回值定义具体类型接口。

---

## 五、建议问题 (SUGGESTION)

### S-01. `BaseDAO.list` 方法的 `pageSize` 未设置上限

- **文件**: `miniprogram/dao/base.ts` (第 59-87 行)
- **描述**: 虽然默认值为 20，但调用者可以传入任意大的 `pageSize`。建议设置上限（如 100），与 `RecordDAO.listByUser` 中的做法保持一致。

---

### S-02. `BaseDAO.batchAdd` 使用串行循环而非批量操作

- **文件**: `miniprogram/dao/base.ts` (第 99-106 行)
- **描述**: 逐条 `add` 性能较差。建议使用 `Promise.all` 并发或云开发批量 API。

---

### S-03. `BaseDAO` 中 `IBaseDaoConstructor` 接口未使用

- **文件**: `miniprogram/dao/base.ts` (第 5-7 行)
- **描述**: `IBaseDaoConstructor` 接口定义后从未被使用，属于死代码。
- **修复建议**: 删除未使用的接口定义。

---

### S-04. `formatDate` 函数的替换方式不够健壮

- **文件**: `miniprogram/utils/date.ts` (第 10-16 行)
- **描述**: 使用 `replace('YYYY', ...)` 等简单替换，如果 format 字符串中包含非标准标记或替换顺序导致冲突（如先替换 `MM` 可能影响 `YYYY` 中的 `YY`），可能产生错误结果。
- **修复建议**: 使用正则表达式或 Map 进行一次性替换，确保替换互不干扰。

---

### S-05. `parseRelativeDate` 缺少闰年和非法日期校验

- **文件**: `miniprogram/utils/date.ts` (第 49-53 行)
- **描述**: 解析 "2月30日" 等非法日期时，`new Date()` 会自动调整到 3 月 2 日，不会报错。
- **修复建议**: 对解析结果进行合理性校验，或在注释中说明此行为。

---

### S-06. `chineseToNumber` 函数对复杂中文数字的支持不完整

- **文件**: `miniprogram/utils/number.ts` (第 10-47 行)
- **描述**: 对于 "一千零一"（1001）、"一万零五百"（10500）等情况的处理可能不正确。函数注释和单元测试需要补充。
- **修复建议**: 补充边界测试用例，确保常见中文数字格式都能正确解析。

---

### S-07. `number.ts` 中 `formatAmount` 对 `amount` 的检查可简化

- **文件**: `miniprogram/utils/number.ts` (第 49-50 行)
- **描述**: `typeof amount !== 'number' || isNaN(amount)` 检查与 `isValidAmount` 工具函数功能重叠。
- **修复建议**: 复用 `isValidAmount` 或提取公共判断逻辑。

---

### S-08. `storage.ts` 的 `getStorage` 返回值包含 `undefined`

- **文件**: `miniprogram/utils/storage.ts` (第 11 行)
- **描述**: 函数签名 `T | undefined`，但 `defaultValue` 参数为可选。当无默认值且存储为空时返回 `undefined`，使用方需额外判空。
- **修复建议**: 明确 `defaultValue` 的使用场景，或改为必填参数。

---

### S-09. `nlp-parser.ts` 中 `calculateConfidence` 的评分模型过于简单

- **文件**: `miniprogram/utils/nlp-parser.ts` (第 127-143 行)
- **描述**: 置信度计算仅基于字段是否存在（二值评分），不考虑金额合理性、分类匹配度等因素。
- **修复建议**: 引入加权评分，如金额合理性权重更高。

---

### S-10. `share.ts` 中 `calculateSettlement` 结算算法未考虑舍入误差

- **文件**: `miniprogram/services/share.ts` (第 144-218 行)
- **描述**: 多次浮点数运算后，债权人/债务人的总额可能不完全相等，存在 0.01 元以内的舍入误差。
- **修复建议**: 使用分（整数）作为内部计算单位，仅在展示时转换为元。

---

### S-11. `app.ts` 中 `loadUserSettings` 未使用统一的 `storage` 工具

- **文件**: `miniprogram/app.ts` (第 25 行)
- **描述**: 直接使用 `wx.getStorageSync('app_settings')` 而非封装好的 `getStorage` 工具函数。
- **修复建议**: 统一使用 `miniprogram/utils/storage.ts` 中的方法。

---

### S-12. 缺少统一的日志工具

- **文件**: 全局
- **描述**: 各文件直接使用 `console.error`/`console.log`，在生产环境中无法控制日志级别、无法上报错误。
- **修复建议**: 封装统一的日志工具，支持日志级别（debug/info/warn/error），生产环境自动降级。

---

### S-13. `tsconfig.json` 中 `outDir` 设置为 `./dist` 但项目为小程序项目

- **文件**: `tsconfig.json` (第 12 行)
- **描述**: 微信小程序项目使用微信开发者工具编译，通常不需要 `outDir`。`declaration: true` 和 `declarationMap: true` 对于小程序项目也不必要。
- **修复建议**: 检查是否需要这些编译选项，避免混淆。

---

### S-14. `sitemap.json` 允许所有页面被索引

- **文件**: `miniprogram/sitemap.json`
- **描述**: `"action": "allow", "page": "*"` 允许微信搜索索引所有页面。对于包含用户隐私数据的应用，应限制索引范围。
- **修复建议**: 仅允许首页等公开页面被索引，限制包含用户数据的页面。

---

## 六、各模块审查详情

### 6.1 types/ - 类型定义

| 文件 | 评价 | 说明 |
|------|------|------|
| `index.ts` | 良好 | 统一导出，结构清晰 |
| `user.ts` | 良好 | 字段完整，gender 使用联合字面量 |
| `record.ts` | 良好 | 接口划分合理，Add/Update/List 参数分离 |
| `share.ts` | 良好 | 类型丰富，业务建模完整 |
| `project.ts` | 良好 | Dashboard 嵌套类型定义清晰 |
| `voice.ts` | 良好 | NLP 相关类型完整 |

**主要问题**: 与 `constants/enum.ts` 中的枚举定义重复。

### 6.2 constants/ - 常量定义

| 文件 | 评价 | 说明 |
|------|------|------|
| `category.ts` | 良好 | 默认分类数据完整，含项目模板 |
| `enum.ts` | 一般 | 枚举与 types 重复定义 |
| `keyword-map.ts` | 一般 | 关键词有重复，TYPE_KEYWORD_MAP 中 '买了' 出现两次 |

### 6.3 utils/ - 工具函数

| 文件 | 评价 | 说明 |
|------|------|------|
| `crypto.ts` | **差** | 密钥硬编码、simpleHash 不安全 |
| `date.ts` | 良好 | 功能完善，parseRelativeDate 覆盖常见场景 |
| `number.ts` | 良好 | 中文数字转换、金额格式化实用 |
| `storage.ts` | 良好 | 封装合理，错误处理到位 |
| `validator.ts` | 良好 | 通用验证器设计规范 |
| `nlp-parser.ts` | 一般 | 功能重复、置信度模型简单 |

### 6.4 dao/ - 数据访问层

| 文件 | 评价 | 说明 |
|------|------|------|
| `base.ts` | 一般 | 基础 CRUD 完整但缺少鉴权、有死代码 |
| `category-dao.ts` | 一般 | require 引入、updateSortOrder 未校验归属 |
| `record-dao.ts` | 一般 | 正则注入风险、统计方法数据截断 |
| `share-dao.ts` | 一般 | 成员校验不完整 |
| `project-dao.ts` | 一般 | 统计方法数据截断 |
| `template-dao.ts` | 良好 | 功能简洁 |
| `user-dao.ts` | 良好 | createUser 有幂等检查 |

### 6.5 services/ - 服务层

| 文件 | 评价 | 说明 |
|------|------|------|
| `auth.ts` | 良好 | 登录流程完整，缓存策略合理 |
| `category.ts` | 良好 | 增删改有权限校验 |
| `record.ts` | 良好 | 输入验证完善，权限校验到位 |
| `share.ts` | 一般 | 邀请码不安全、结算算法有浮点误差 |
| `voice.ts` | 一般 | require 引入 |

### 6.6 pages/ - 页面

| 文件 | 评价 | 说明 |
|------|------|------|
| `index/index.ts` | 一般 | 大量 `as any`，缺少类型定义 |
| `login/login.ts` | 一般 | 同上 |

### 6.7 cloudfunctions/common/ - 云函数公共模块

| 文件 | 评价 | 说明 |
|------|------|------|
| `errors.ts` | 良好 | 统一错误码和响应格式 |
| `types.ts` | 良好 | 接口定义清晰 |
| `validators.ts` | 良好 | 参数校验完善 |

---

## 七、优先修复建议

### 第一优先级（安全风险，建议立即修复）

1. **C-01**: 移除硬编码加密密钥，改用服务端密钥管理
2. **C-02**: DAO 层增加用户鉴权，防止越权访问
3. **C-03**: 使用密码学安全随机数生成邀请码，增加碰撞检查
4. **C-04**: 对 keyword 参数进行正则转义
5. **C-05**: 配置云开发数据库安全规则

### 第二优先级（功能正确性，建议本周修复）

6. **C-06**: 统计方法使用聚合管道，避免数据截断
7. **C-07**: 将 `require()` 替换为 `import`
8. **W-08**: `updateSortOrder` 增加归属校验

### 第三优先级（代码质量，建议迭代中修复）

9. **W-01 ~ W-12**: 类型重复、代码重复、`any` 类型等问题
10. **S-01 ~ S-14**: 代码规范、性能优化建议

---

## 八、架构改进建议

### 8.1 引入共享类型包

将 `types/`、`constants/`、`cloudfunctions/common/` 中的重复定义提取到 `common/` 共享目录，前端和云函数共同引用。

### 8.2 统一错误处理

建议建立全局错误处理机制：
- 定义统一的 `AppError` 类（已有雏形在 `cloudfunctions/common/errors.ts`）
- 在 Service 层统一抛出 `AppError`
- 在 Page 层统一 catch 并展示用户友好提示
- 引入错误上报机制（如微信小程序 `wx.reportMonitor`）

### 8.3 DAO 层鉴权增强

建议在 `BaseDAO` 中引入鉴权钩子：

```typescript
abstract class BaseDAO<T> {
  protected abstract getOwnerFilter(userId: string): Record<string, any>

  async findByIdSecure(id: string, userId: string): Promise<T | null> {
    const record = await this.findById(id)
    if (!record) return null
    const filter = this.getOwnerFilter(userId)
    // 校验 record 是否匹配 filter
    return record
  }
}
```

### 8.4 日志与监控

建议引入结构化日志工具：

```typescript
// utils/logger.ts
enum LogLevel { DEBUG, INFO, WARN, ERROR }
class Logger {
  private context: string
  constructor(context: string) { this.context = context }
  error(msg: string, data?: any) { /* 上报 + 本地存储 */ }
  // ...
}
```

---

## 九、总结

本项目整体架构设计合理，分层清晰，代码风格较为一致。主要的改进方向集中在：

1. **安全性**: 加密密钥管理、DAO 层鉴权、输入校验是当前最需要加强的方面
2. **类型安全**: 消除 `any` 和 `require()`，统一枚举和类型定义
3. **代码复用**: 消除重复的工具函数和类型定义，提取共享模块
4. **性能**: 统计计算应使用聚合管道，避免客户端全量计算

建议按照优先级列表逐步修复，优先解决安全问题，再优化代码质量。
