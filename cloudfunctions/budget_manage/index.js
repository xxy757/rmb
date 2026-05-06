const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { action, data } = event

  if (!OPENID) {
    return { code: 401, message: '未登录', data: null }
  }

  try {
    switch (action) {
      case 'list':
        return await listBudgets(OPENID)
      case 'save':
        return await saveBudget(OPENID, data)
      case 'delete':
        return await deleteBudget(OPENID, data.categoryId)
      default:
        return { code: 400, message: '未知操作', data: null }
    }
  } catch (e) {
    console.error('预算操作失败', e)
    return { code: 500, message: '操作失败: ' + e.message, data: null }
  }
}

async function listBudgets(userId) {
  const now = new Date()
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const MAX_LIMIT = 100
  let allBudgets = []
  let offset = 0

  while (true) {
    const { data } = await db.collection('budgets')
      .where({ userId })
      .skip(offset)
      .limit(MAX_LIMIT)
      .get()
    allBudgets = allBudgets.concat(data)
    if (data.length < MAX_LIMIT) break
    offset += MAX_LIMIT
  }

  // 获取本月实际支出（按分类汇总）
  const startDate = `${yearMonth}-01`
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const endDate = `${yearMonth}-${lastDay}`

  const allRecords = []
  let batch = 0
  let hasMore = true
  const RECORD_LIMIT = 100

  while (hasMore) {
    const { data } = await db.collection('personal_records')
      .where({
        userId,
        type: 'expense',
        date: _.gte(startDate).and(_.lte(endDate)),
      })
      .skip(batch * MAX_LIMIT)
      .limit(MAX_LIMIT)
      .get()
    allRecords.push(...data)
    hasMore = data.length === MAX_LIMIT
    batch++
  }

  // 按分类汇总实际支出
  const spentMap = {}
  for (const record of allRecords) {
    const catId = record.categoryId
    if (!spentMap[catId]) spentMap[catId] = 0
    spentMap[catId] += record.amount || 0
  }

  // 合并预算和实际支出
  const result = allBudgets.map(b => ({
    categoryId: b.categoryId,
    categoryName: b.categoryName,
    categoryIcon: b.categoryIcon,
    budget: b.amount || 0,
    spent: spentMap[b.categoryId] || 0,
    yearMonth,
  }))

  // 添加有支出但无预算的分类（批量查询避免 N+1）
  const missingCatIds = Object.keys(spentMap).filter(catId => !allBudgets.find(b => b.categoryId === catId))
  if (missingCatIds.length > 0) {
    const { data: catData } = await db.collection('categories')
      .where({ _id: _.in(missingCatIds) })
      .limit(100)
      .get()
    const catMap = {}
    catData.forEach(c => { catMap[c._id] = c })
    for (const catId of missingCatIds) {
      const cat = catMap[catId] || {}
      result.push({
        categoryId: catId,
        categoryName: cat.name || cat.categoryName || '未知分类',
        categoryIcon: cat.icon || '',
        budget: 0,
        spent: spentMap[catId] || 0,
        yearMonth,
      })
    }
  }

  return {
    code: 0,
    message: 'success',
    data: result,
  }
}

async function saveBudget(userId, data) {
  const { categoryId, amount, categoryName, categoryIcon } = data

  if (!categoryId || amount === undefined) {
    return { code: 400, message: '参数错误', data: null }
  }

  // 查找是否已存在
  const { data: existing } = await db.collection('budgets')
    .where({ userId, categoryId })
    .limit(1)
    .get()

  const now = new Date()

  if (existing.length > 0) {
    // 更新
    await db.collection('budgets').doc(existing[0]._id).update({
      data: {
        amount: parseFloat(amount),
        categoryName: categoryName || existing[0].categoryName,
        categoryIcon: categoryIcon || existing[0].categoryIcon,
        updateTime: now,
      },
    })
  } else {
    // 新增
    await db.collection('budgets').add({
      data: {
        userId,
        categoryId,
        amount: parseFloat(amount),
        categoryName: categoryName || '',
        categoryIcon: categoryIcon || '',
        createTime: now,
        updateTime: now,
      },
    })
  }

  return { code: 0, message: '保存成功', data: null }
}

async function deleteBudget(userId, categoryId) {
  if (!categoryId) {
    return { code: 400, message: '参数错误', data: null }
  }

  const { data: existing } = await db.collection('budgets')
    .where({ userId, categoryId })
    .limit(1)
    .get()

  if (existing.length > 0) {
    await db.collection('budgets').doc(existing[0]._id).remove()
  }

  return { code: 0, message: '删除成功', data: null }
}
