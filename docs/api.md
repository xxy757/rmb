# 云函数 API 接口文档

## 概述

所有云函数通过 `wx.cloud.callFunction()` 调用，统一使用以下响应格式：

```typescript
interface ApiResponse<T = any> {
  code: number       // 0=成功, 非0=错误码
  message: string    // 描述信息
  data: T            // 业务数据
  timestamp: number  // 服务器时间戳
}
```

### 错误码定义

| 错误码 | 常量名 | 含义 |
|--------|--------|------|
| 0 | `SUCCESS` | 成功 |
| 1001 | `PARAM_INVALID` | 参数校验失败 |
| 1002 | `NOT_LOGIN` | 未登录/token 过期 |
| 2001 | `NO_PERMISSION` | 权限不足 |
| 2002 | `NOT_FOUND` | 资源不存在 |
| 2003 | `INVITE_INVALID` | 邀请码无效/已过期 |
| 3001 | `STATUS_CONFLICT` | 记录状态冲突 |
| 3002 | `SETTLEMENT_ERROR` | 结算计算异常 |
| 4001 | `VOICE_PARSE_FAIL` | 语音解析失败 |
| 5001 | `SERVER_ERROR` | 服务器内部错误 |

### 鉴权方式

云函数通过 `cloud.getWXContext().OPENID` 自动获取用户身份，无需前端传递 token。所有写操作均校验 `OPENID` 与记录的 `userId` 是否匹配。

---

## 一、用户模块

### 1.1 user_login — 用户登录/注册

**功能**：根据微信 OPENID 查找用户，不存在则自动注册。支持同步更新用户资料。

**调用方式**：

```javascript
wx.cloud.callFunction({
  name: 'user_login',
  data: {
    userInfo: {
      nickName: '昵称',
      avatarUrl: '头像URL',
      gender: 1
    }
  }
})
```

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| userInfo | Object | 否 | 用户资料信息 |
| userInfo.nickName | string | 否 | 用户昵称 |
| userInfo.avatarUrl | string | 否 | 头像 URL |
| userInfo.gender | number | 否 | 性别 (0=未知, 1=男, 2=女) |

**成功响应 (code: 0)**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "_id": "用户ID",
    "openid": "OPENID",
    "nickname": "微信用户",
    "avatar": "",
    "gender": 0,
    "settings": {
      "theme": "light",
      "currency": "CNY",
      "offlineMode": false,
      "budgetAlertEnabled": true,
      "budgetAlertThreshold": 80
    },
    "createTime": "2026-04-10T00:00:00.000Z",
    "updateTime": "2026-04-10T00:00:00.000Z",
    "isNew": true
  },
  "timestamp": 1712707200000
}
```

| 字段 | 说明 |
|------|------|
| data.isNew | `true` 表示新注册用户，`undefined` 表示已有用户 |
| data.settings | 用户设置（主题、货币、离线模式、预算提醒） |

**错误响应**：

| code | message | 说明 |
|------|---------|------|
| 5001 | 登录失败 | 服务器异常 |

---

## 二、记账记录模块

### 2.1 record_add — 添加记录

**功能**：添加一条收支记录，自动关联当前用户。

**调用方式**：

```javascript
wx.cloud.callFunction({
  name: 'record_add',
  data: {
    type: 'expense',
    amount: 35.5,
    categoryId: 'cat_001',
    categoryName: '餐饮',
    categoryIcon: 'food',
    account: 'wechat',
    date: '2026-04-10',
    note: '午餐',
    tags: ['工作餐']
  }
})
```

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| type | string | ✅ | 记录类型：`income` / `expense` |
| amount | number | ✅ | 金额，必须 > 0 且为有限数 |
| categoryId | string | ✅ | 分类 ID |
| categoryName | string | 否 | 分类名称（冗余存储，用于列表展示） |
| categoryIcon | string | 否 | 分类图标 |
| account | string | 否 | 支付账户：`wechat`/`alipay`/`cash`/`bank_card`/`other`，默认 `cash` |
| date | string | 否 | 日期，格式 `YYYY-MM-DD`，默认当天 |
| note | string | 否 | 备注，最长 500 字符 |
| tags | string[] | 否 | 标签列表 |

**成功响应 (code: 0)**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "_id": "记录ID",
    "userId": "OPENID",
    "type": "expense",
    "amount": 35.5,
    "categoryId": "cat_001",
    "categoryName": "餐饮",
    "categoryIcon": "food",
    "account": "wechat",
    "date": "2026-04-10",
    "note": "午餐",
    "tags": ["工作餐"],
    "createTime": "2026-04-10T08:00:00.000Z",
    "updateTime": "2026-04-10T08:00:00.000Z"
  },
  "timestamp": 1712707200000
}
```

**注意事项**：
- 金额自动四舍五入到两位小数
- 备注自动去除首尾空格并截断到 500 字符

**错误响应**：

| code | message | 说明 |
|------|---------|------|
| 1001 | type参数无效 | type 不为 income/expense |
| 1001 | amount参数无效 | 金额非正数或非有限数 |
| 1001 | categoryId不能为空 | 未传 categoryId |
| 5001 | 添加记录失败 | 服务器异常 |

### 2.2 record_update — 更新记录

**功能**：更新已有记录，仅允许修改自己的记录。采用白名单机制，只更新传入的字段。

**调用方式**：

```javascript
wx.cloud.callFunction({
  name: 'record_update',
  data: {
    recordId: 'record_001',
    amount: 40,
    note: '午餐（更新）'
  }
})
```

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| recordId | string | ✅ | 记录 ID |
| type | string | 否 | 记录类型：`income` / `expense` |
| amount | number | 否 | 金额 |
| categoryId | string | 否 | 分类 ID |
| categoryName | string | 否 | 分类名称 |
| categoryIcon | string | 否 | 分类图标 |
| account | string | 否 | 支付账户 |
| date | string | 否 | 日期 |
| note | string | 否 | 备注 |
| tags | string[] | 否 | 标签列表 |

**成功响应 (code: 0)**：

```json
{
  "code": 0,
  "message": "success",
  "data": { "recordId": "record_001" },
  "timestamp": 1712707200000
}
```

**错误响应**：

| code | message | 说明 |
|------|---------|------|
| 1001 | recordId不能为空 | 未传 recordId |
| 1001 | type参数无效 | type 值不合法 |
| 1001 | amount参数无效 | 金额值不合法 |
| 2001 | 无权修改此记录 | 记录不属于当前用户 |
| 5001 | 更新记录失败 | 服务器异常 |

### 2.3 record_delete — 删除记录

**功能**：删除一条记录，仅允许删除自己的记录。

**调用方式**：

```javascript
wx.cloud.callFunction({
  name: 'record_delete',
  data: { recordId: 'record_001' }
})
```

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| recordId | string | ✅ | 记录 ID |

**成功响应 (code: 0)**：

```json
{
  "code": 0,
  "message": "success",
  "data": { "recordId": "record_001" },
  "timestamp": 1712707200000
}
```

**错误响应**：

| code | message | 说明 |
|------|---------|------|
| 1001 | recordId不能为空 | 未传 recordId |
| 2001 | 无权删除此记录 | 记录不属于当前用户 |
| 5001 | 删除记录失败 | 服务器异常 |

### 2.4 record_list — 查询记录列表

**功能**：分页查询用户的收支记录，支持多维度筛选。

**调用方式**：

```javascript
wx.cloud.callFunction({
  name: 'record_list',
  data: {
    page: 1,
    pageSize: 20,
    month: '2026-04',
    type: 'expense',
    categoryId: 'cat_001',
    keyword: '午餐'
  }
})
```

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1，最小 1 |
| pageSize | number | 否 | 每页条数，默认 20，范围 1-100 |
| month | string | 否 | 月份筛选，格式 `YYYY-MM`（与 startDate/endDate 互斥） |
| startDate | string | 否 | 起始日期，格式 `YYYY-MM-DD`（需配合 endDate） |
| endDate | string | 否 | 结束日期，格式 `YYYY-MM-DD`（需配合 startDate） |
| categoryId | string | 否 | 按分类筛选 |
| type | string | 否 | 按类型筛选：`income` / `expense` |
| keyword | string | 否 | 搜索关键词（模糊匹配备注字段） |

**成功响应 (code: 0)**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "_id": "record_001",
        "userId": "OPENID",
        "type": "expense",
        "amount": 35.5,
        "categoryId": "cat_001",
        "categoryName": "餐饮",
        "date": "2026-04-10",
        "note": "午餐",
        "createTime": "2026-04-10T08:00:00.000Z"
      }
    ],
    "total": 100,
    "page": 1,
    "pageSize": 20
  },
  "timestamp": 1712707200000
}
```

**排序规则**：按 `date` 降序，同日按 `createTime` 降序。

**错误响应**：

| code | message | 说明 |
|------|---------|------|
| 5001 | 查询失败 | 服务器异常 |

### 2.5 record_getById — 获取记录详情

**功能**：根据 ID 获取单条记录详情，需验证归属权限。

**调用方式**：

```javascript
wx.cloud.callFunction({
  name: 'record_getById',
  data: { recordId: 'record_001' }
})
```

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| recordId | string | ✅ | 记录 ID |

**成功响应 (code: 0)**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "_id": "record_001",
    "userId": "OPENID",
    "type": "expense",
    "amount": 35.5,
    "categoryId": "cat_001",
    "categoryName": "餐饮",
    "categoryIcon": "food",
    "account": "wechat",
    "date": "2026-04-10",
    "note": "午餐",
    "tags": [],
    "createTime": "2026-04-10T08:00:00.000Z",
    "updateTime": "2026-04-10T08:00:00.000Z"
  },
  "timestamp": 1712707200000
}
```

**错误响应**：

| code | message | 说明 |
|------|---------|------|
| 1001 | recordId不能为空 | 未传 recordId |
| 2001 | 无权访问此记录 | 记录不属于当前用户 |
| 2002 | 记录不存在 | 找不到该 ID 的记录 |
| 5001 | 查询失败 | 服务器异常 |

### 2.6 record_getStats — 统计数据

**功能**：获取指定时间范围内的收支统计，包括分类维度和日维度的汇总数据。采用分批查询策略突破云数据库单次 100 条限制。

**调用方式**：

```javascript
wx.cloud.callFunction({
  name: 'record_getStats',
  data: {
    startDate: '2026-04-01',
    endDate: '2026-04-30',
    groupBy: 'month'
  }
})
```

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| startDate | string | 否 | 起始日期，默认本月 1 日 |
| endDate | string | 否 | 结束日期，默认本月最后一天 |
| groupBy | string | 否 | 分组维度（预留），默认 `month` |

**成功响应 (code: 0)**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "totalIncome": 15000,
    "totalExpense": 3200.5,
    "balance": 11799.5,
    "categoryBreakdown": [
      {
        "categoryId": "cat_001",
        "categoryName": "餐饮",
        "categoryIcon": "food",
        "amount": 1200,
        "count": 15,
        "percentage": 37.5
      }
    ],
    "dailyBreakdown": [
      {
        "date": "2026-04-01",
        "income": 0,
        "expense": 150.5
      }
    ]
  },
  "timestamp": 1712707200000
}
```

**响应字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| totalIncome | number | 总收入 |
| totalExpense | number | 总支出 |
| balance | number | 结余 = 收入 - 支出 |
| categoryBreakdown | array | 分类维度汇总，按金额降序 |
| categoryBreakdown[].percentage | number | 占比百分比（精确到 0.01%） |
| dailyBreakdown | array | 日维度汇总，按日期升序 |

**错误响应**：

| code | message | 说明 |
|------|---------|------|
| 5001 | 统计失败 | 服务器异常 |

---

## 三、分类管理模块

### 3.1 category_manage — 分类管理（多操作）

**功能**：统一的分类管理入口，通过 `action` 参数区分不同操作。

#### action: list — 获取分类列表

```javascript
wx.cloud.callFunction({
  name: 'category_manage',
  data: { action: 'list', type: 'expense', scope: 'personal' }
})
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | ✅ | `"list"` |
| type | string | 否 | 筛选类型：`income` / `expense` |
| scope | string | 否 | 筛选范围：`personal` / `share` / `project` |

返回当前用户的分类和系统默认分类，按 `sortOrder` 升序排列。

#### action: add — 添加分类

```javascript
wx.cloud.callFunction({
  name: 'category_manage',
  data: {
    action: 'add',
    categoryData: {
      name: '宠物',
      icon: 'pet',
      type: 'expense',
      scope: 'personal',
      sortOrder: 10
    }
  }
})
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | ✅ | `"add"` |
| categoryData.name | string | ✅ | 分类名称 |
| categoryData.type | string | ✅ | 类型：`income` / `expense` |
| categoryData.icon | string | 否 | 图标标识，默认 `other` |
| categoryData.scope | string | 否 | 范围，默认 `personal` |
| categoryData.sortOrder | number | 否 | 排序值，默认 100 |

#### action: update — 更新分类

```javascript
wx.cloud.callFunction({
  name: 'category_manage',
  data: {
    action: 'update',
    categoryId: 'cat_001',
    categoryData: { name: '宠物用品', icon: 'pet' }
  }
})
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | ✅ | `"update"` |
| categoryId | string | ✅ | 分类 ID |
| categoryData | object | 否 | 允许更新的字段：`name`、`icon`、`type`、`sortOrder` |

**注意**：默认分类（`isDefault: true`）不可修改。

#### action: delete — 删除分类

```javascript
wx.cloud.callFunction({
  name: 'category_manage',
  data: { action: 'delete', categoryId: 'cat_001' }
})
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | ✅ | `"delete"` |
| categoryId | string | ✅ | 分类 ID |

**注意**：默认分类（`isDefault: true`）不可删除。

#### action: sort — 批量排序

```javascript
wx.cloud.callFunction({
  name: 'category_manage',
  data: {
    action: 'sort',
    categoryIds: ['cat_003', 'cat_001', 'cat_002']
  }
})
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | ✅ | `"sort"` |
| categoryIds | string[] | ✅ | 按新顺序排列的分类 ID 数组 |

按数组索引设置 `sortOrder`（从 0 开始）。

**通用错误响应**：

| code | message | 说明 |
|------|---------|------|
| 1001 | 分类数据不完整 | 添加时缺少 name 或 type |
| 1001 | categoryId不能为空 | update/delete 时未传 categoryId |
| 1001 | 默认分类不可修改/删除 | 尝试修改系统默认分类 |
| 1001 | categoryIds参数无效 | sort 时参数格式错误 |
| 1001 | 未知操作 | action 值不合法 |
| 2001 | 无权修改/删除/排序此分类 | 分类不属于当前用户 |
| 5001 | 操作失败 | 服务器异常 |

### 3.2 category_getById — 获取分类详情

**功能**：根据 ID 获取分类信息，允许访问自己的分类和系统默认分类。

**调用方式**：

```javascript
wx.cloud.callFunction({
  name: 'category_getById',
  data: { categoryId: 'cat_001' }
})
```

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| categoryId | string | ✅ | 分类 ID |

**错误响应**：

| code | message | 说明 |
|------|---------|------|
| 1001 | categoryId不能为空 | 未传 categoryId |
| 2001 | 无权访问此分类 | 分类不属于当前用户也不是系统分类 |
| 2002 | 分类不存在 | 找不到该 ID 的分类 |
| 5001 | 查询失败 | 服务器异常 |

---

## 四、前端服务层 API

前端通过 Service 层和 DAO 层访问数据。以下为 Service 层公开方法概览。

### 4.1 AuthService

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `login(userInfo?)` | `userInfo?: Partial<IUserInfo>` | `Promise<IUser>` | 登录/注册 |
| `checkSession()` | — | `Promise<boolean>` | 检查会话有效性 |
| `getUser()` | — | `Promise<IUser \| null>` | 获取缓存用户 |
| `logout()` | — | `void` | 退出登录 |

### 4.2 RecordService

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `addRecord(params)` | `IRecordAddParams` | `Promise<string>` | 添加记录，返回 ID |
| `updateRecord(params)` | `IRecordUpdateParams` | `Promise<boolean>` | 更新记录 |
| `deleteRecord(recordId)` | `string` | `Promise<boolean>` | 删除记录 |
| `getRecordList(params)` | `IRecordListParams` | `Promise<IRecordListResult>` | 分页查询 |
| `getRecordById(recordId)` | `string` | `Promise<IRecord \| null>` | 获取详情 |
| `getStats(params)` | `IStatsParams` | `Promise<IRecordStats>` | 获取统计 |

### 4.3 CategoryService

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `getCategories(type?, scope?)` | `string?, string?` | `Promise<ICategory[]>` | 获取分类列表 |
| `addCategory(data)` | `Partial<ICategory>` | `Promise<string>` | 添加分类 |
| `updateCategory(id, data)` | `string, Partial<ICategory>` | `Promise<boolean>` | 更新分类 |
| `deleteCategory(id)` | `string` | `Promise<boolean>` | 删除分类 |
| `updateSortOrder(ids)` | `string[]` | `Promise<boolean>` | 批量排序 |
| `initDefaultCategories()` | — | `Promise<void>` | 初始化默认分类 |

### 4.4 ShareService

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `createBook(name, cover?)` | `string, string?` | `Promise<{bookId, inviteCode}>` | 创建共享账本 |
| `joinBook(inviteCode)` | `string` | `Promise<string>` | 通过邀请码加入 |
| `addRecord(params)` | `IShareRecordAddParams` | `Promise<string>` | 添加共享记录 |
| `confirmRecord(recordId, action)` | `string, string` | `Promise<boolean>` | 确认/争议记录 |
| `calculateSettlement(bookId, period)` | `string, string` | `Promise<ISettlement>` | 计算结算单 |

### 4.5 VoiceService

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `parseText(text)` | `string` | `Promise<IParseResult>` | 解析语音/文字输入 |
| `saveTemplate(phrase, parsed)` | `string, object` | `Promise<string>` | 保存为快捷模板 |
| `getTemplates()` | — | `Promise<IVoiceTemplate[]>` | 获取用户模板列表 |
| `deleteTemplate(id)` | `string` | `Promise<boolean>` | 删除模板 |

---

## 五、数据库安全规则

安全规则定义在 `cloudfunctions/database_security_rules.json`，核心原则：

| 集合 | 读权限 | 写权限 |
|------|--------|--------|
| `personal_records` | 仅记录所有者 | 仅记录所有者 |
| `categories` | 系统分类 + 用户自己的分类 | 仅分类所有者 |
| `users` | 仅本人 | 仅本人 |
| `share_books` | 账本成员 | 创建者或管理员 |
| `share_records` | 通过 bookId 关联的账本成员 | 仅记录所有者 |
| `settlements` | 通过 bookId 关联的账本成员 | 禁止直接写（由云函数管理） |
| `project_books` | 项目成员 | 仅项目所有者 |
| `project_records` | 通过 projectId 关联的项目成员 | 仅记录所有者 |
| `voice_templates` | 仅模板所有者 | 仅模板所有者 |
